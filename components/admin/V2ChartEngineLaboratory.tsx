import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Database,
  Download,
  FlaskConical,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import CustomSelect from '../app/CustomSelect';
import CanonicalStrengthDiagnosticsPanel, {
  type CanonicalStrengthLabDiagnosticsPayload,
} from './CanonicalStrengthDiagnosticsPanel';

interface V2DiagnosticProfileSummary {
  id: string;
  user_id: string;
  name: string;
  birth_date: string | null;
  birth_time: string | null;
  birth_city: string | null;
  birth_state: string | null;
  birth_country: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone_offset: number | null;
  is_activated: boolean;
  updated_at: string;
}

interface SecretStatusInfo {
  envVarName: string;
  configured: boolean;
  legacyKeyAffected: boolean;
  configuredViaMechanismHint: string;
}

interface AmbiguousCandidate {
  occurrence: 'earlier_occurrence' | 'later_occurrence';
  utcIso: string;
  offsetHours: number;
  isDst: boolean;
}

interface EpistemicItem {
  key: string;
  label: string;
  category: string;
  status: 'verified' | 'partial' | 'unresolved' | 'unavailable';
  detail: string;
}

type V2DiagnosticProvider = 'freeastroapi' | 'astroway';

type EndpointAcquisitionClassification =
  | 'successfully_acquired'
  | 'rate_limited'
  | 'runtime_execution_blocked'
  | 'tier_restricted'
  | 'not_offered_by_provider'
  | 'not_yet_tested'
  | 'mathematical_verification_failed';

interface V2DiagnosticBatchState {
  sessionId: string;
  status:
    | 'completed'
    | 'in_progress'
    | 'waiting_rate_limit'
    | 'paused_partial'
    | 'completed_with_restrictions';
  batchIndex: number;
  batchSize: number;
  totalPlannedCount: number;
  executedThisBatch: number;
  remainingEligibleCount: number;
  retryAfterMs: number;
  nextAvailableAtUtc: string | null;
  rateLimitResetSource: string | null;
  rateLimitLimitObserved: number | null;
  rateLimitRemainingObserved: number | null;
  totalRateLimitWindowWaitMs: number;
  classificationCounts: Record<EndpointAcquisitionClassification, number>;
  haltedReason: string | null;
  resumedFromSession: boolean;
}

interface ShadbalaMethodologicalInvestigation {
  referenceBasisSummary: string;
  sthanaDeltaDrivers: Array<{
    planet: string;
    wholeSignHouse: number;
    sripatiHouse: number;
    placidusHouse: number | null;
    kendradiWholeSign: number;
    kendradiSripatiBhava: number;
    kendradiDeltaSripatiMinusWholeSign: number;
    saptavargajaNatural: number;
    saptavargajaPanchadha: number;
    saptavargajaDeltaPanchadhaMinusNatural: number;
    explanation: string;
  }>;
  cheshtaBalaZeroLuminaries: {
    detectedOnProvider: boolean;
    sunProviderCheshta: number | null;
    moonProviderCheshta: number | null;
    sunLegacyLocalCheshta: number | null;
    moonLegacyLocalCheshta: number | null;
    conventionExplanation: string;
    ishtaKashtaImpactNote: string;
  };
  kalaBalaRollupAudit: {
    abdaMasaVaraHoraCombined: boolean;
    rawKalaItemsPresent: boolean;
    fieldsObserved: string[];
    openApiKnownCaveats: string[];
  };
  thresholdReversals: Array<{
    planet: string;
    bphsRequiredRupas: number;
    providerRupas: number | null;
    providerRatioAtBphs: number | null;
    providerPassesBphs: boolean | null;
    legacyLocalRupas: number | null;
    legacyLocalRequiredRupas: number;
    legacyLocalPasses: boolean | null;
    providerVsLocalPassMismatch: boolean;
    notes: string;
  }>;
}

interface V2DiagnosticRunResult {
  bundleMetadata: {
    laboratory: string;
    provider?: V2DiagnosticProvider;
    generatedAtUtc: string;
    runtimeEnvironment: string;
    readOnlyProfileSource: boolean;
    profileMutated: boolean;
    productionEngineModified: boolean;
    ianaInferenceNote: string | null;
  };
  runtimeTelemetry: {
    executionDurationMs: number;
    analyticalKernelStageDurationsMs?: {
      k01Ms: number | null;
      k02Ms: number | null;
      k03Pass1Ms: number | null;
      k04Ms: number | null;
      k03Pass2Ms: number | null;
      k05Ms: number | null;
      k06Ms: number | null;
      k07Ms: number | null;
      q01Ms?: number | null;
      q02Ms?: number | null;
      q03Q04Ms?: number | null;
      q05Q06Ms?: number | null;
      q07Q08Ms?: number | null;
      k08K09Ms?: number | null;
      totalPipelineMs: number;
      totalWithQ01Ms?: number | null;
      totalWithQ02Ms?: number | null;
      totalWithQ03Q04Ms?: number | null;
      totalWithQ05Q06Ms?: number | null;
      totalWithQ07Q08Ms?: number | null;
      totalWithK08K09Ms?: number | null;
    };
    heapMemoryStatus?: 'measured' | 'unavailable_in_worker_isolate';
    heapMeasurementNote?: string;
    heapBeforeBytes: number | null;
    heapAfterBytes: number | null;
    heapDeltaBytes: number | null;
    artifactSizesBytes: {
      layerABytes: number;
      layerBBytes: number;
      layerCBytes: number;
      compiledFoundationalChartBytes?: number;
      analyticalEvidenceRepositoryBytes?: number;
      k02PlanetaryStateIntelligenceBytes?: number;
      k03ContextualAuthorityBytes?: number;
      k04NatalIntelligenceGraphBytes?: number;
      k04DispositorAndDependencyBytes?: number;
      k01ToK04AnalyticalBundleBytes?: number;
      k05InteractionSummaryBytes?: number;
      k06StructuralSummaryBytes?: number;
      k07ConflictSummaryBytes?: number;
      k05ToK07FocusedSummaryBytes?: number;
      k05ToK07RepresentationEfficiencyBytes?: number;
      q01QuantitativeIntelligenceBytes?: number;
      q01FocusedSummaryBytes?: number;
      q01NormalizedCanonicalBytes?: number;
      q01DemosAndRegistryBytes?: number;
      q02PlanetaryHealthBytes?: number;
      q02FocusedSummaryBytes?: number;
      q02NormalizedCanonicalBytes?: number;
      q02ExpandedForensicBytes?: number;
      q03FoundationalHealthBytes?: number;
      q03FocusedSummaryBytes?: number;
      q03NormalizedCanonicalBytes?: number;
      q03ExpandedForensicBytes?: number;
      q04PlanetaryAuthorityBytes?: number;
      q04FocusedSummaryBytes?: number;
      q04NormalizedCanonicalBytes?: number;
      q04ExpandedForensicBytes?: number;
      q05YogaStrengthBytes?: number;
      q06DoshaStrengthBytes?: number;
      q05Q06FocusedSummaryBytes?: number;
      q05Q06NormalizedCanonicalBytes?: number;
      q05Q06ExpandedForensicBytes?: number;
      q07ComparativeBytes?: number;
      q08DependabilityBytes?: number;
      q07Q08FocusedSummaryBytes?: number;
      q07Q08NormalizedCanonicalBytes?: number;
      q07Q08ExpandedForensicBytes?: number;
      k08DeliverabilityBytes?: number;
      k09TemporalIntelligenceBytes?: number;
      k08FocusedBytes?: number;
      k08NormalizedBytes?: number;
      k08ExpandedBytes?: number;
      k09FocusedBytes?: number;
      k09NormalizedBytes?: number;
      k09ExpandedBytes?: number;
      analyticalRuleRegistryBytes?: number;
      canonicalStrengthDiagnosticsBytes?: number;
      verificationReportBytes: number;
      legacyVsV2ComparisonBytes: number;
      totalResponseBytes: number;
    };
  };
  profileSummary: {
    id: string;
    name: string;
    birthDate: string;
    birthTime: string;
    birthCity: string | null;
    birthState: string | null;
    birthCountry: string | null;
    latitude: number;
    longitude: number;
    storedTimezoneOffset: number | null;
    isActivated: boolean;
    hasLegacyChart: boolean;
  };
  layerA: {
    schemaVersion: string;
    capturedAtUtc: string;
    providerId: V2DiagnosticProvider | string;
    providerLabel?: string;
    providerBaseUrl: string;
    inputFingerprint: string;
    canonicalUtcIso: string;
    canonicalJulianDayUt: number;
    acquisitionStatus: 'complete' | 'partial' | 'failed';
    missingDatasets: string[];
    validationFailures: string[];
    batchState?: V2DiagnosticBatchState | null;
    calls: Record<
      string,
      {
        id: string;
        endpoint: string;
        method: string;
        timestampUtc: string;
        httpStatus: number;
        ok: boolean;
        attempts: number;
        rateWaitMs: number;
        coordinationMode: string;
        latencyMs: number;
        payloadBytes: number;
        errorMessage?: string | null;
        category?: string;
        declaredQuality?: 'green' | 'yellow' | 'red';
        qualityCaveat?: string | null;
        accessRestricted?: boolean;
        creditsUsed?: number | null;
        acquisitionClassification?: EndpointAcquisitionClassification;
        priorityTier?: number;
        quotaAndMetaHeaders: Record<string, string>;
        sanitizedRequest: Record<string, unknown>;
        rawResponse: unknown;
      }
    >;
    timezoneEquivalenceCheck?: {
      executed: boolean;
      status?: string;
      equivalent: boolean;
      coordinatesEquivalent?: boolean;
      modeAStatus: number;
      modeBStatus: number;
      ascendantDeltaDeg: number | null;
      maxPlanetDeltaDeg: number | null;
      shadbalaComparison?: {
        available: boolean;
        equivalent: boolean | null;
        maxTotalDeltaVirupas: number | null;
        maxComponentDeltaVirupas: number | null;
        perPlanet: Array<{
          planet: string;
          modeATotal: number;
          modeBTotal: number;
          totalDelta: number;
          componentDeltas: {
            sthana_bala: number;
            dig_bala: number;
            kala_bala: number;
            cheshta_bala: number;
            naisargika_bala: number;
            drik_bala: number;
          };
          subcomponentDeltas?: Record<string, number>;
          suspectedKalaBalaDriver: string | null;
        }>;
      };
      notes: string[];
    } | null;
    ephemerisTimestampCheck?: {
      utcTimestampPresent?: boolean;
      julianDayMatch?: boolean;
      exactTimestampMatch: boolean;
      returnedUtcInstant: string | null;
      returnedJulianDay?: number | null;
      expectedUtcIso: string;
      expectedJulianDayUt?: number;
      deltaSecondsFromCanonical: number | null;
      limitationNotes: string[];
    } | null;
    quotaAndPerformanceSummary: {
      plannedRequestsCount: number;
      totalCalls: number;
      actualHttpRequestsSent: number;
      retryCount: number;
      successfulCalls: number;
      failedCalls: number;
      tierRestrictedCalls?: number;
      rateLimitedCalls?: number;
      runtimeBlockedCalls?: number;
      notOfferedCalls?: number;
      unexecutedCalls?: number;
      mathematicalVerificationFailedCalls?: number;
      classificationCounts?: Record<string, number>;
      rateLimitWindowWaitMs?: number;
      totalLatencyMs: number;
      totalRateWaitMs: number;
      totalPayloadBytes: number;
      coordinationModesObserved: string[];
      quotaHeadersObserved: {
        status: 'measured_from_headers' | 'not_provided_by_provider';
        observedHeadersByEndpoint: Record<string, Record<string, string>>;
        remainingQuotaObserved: string | null;
        initialRemainingQuotaObserved?: string | null;
        rateLimitObserved: string | null;
        bodyQuotaMetadataObserved?: Record<string, unknown> | null;
        creditsUsedTotal?: number | null;
        creditsRemainingFinal?: string | null;
        creditsLimitObserved?: string | null;
        creditsResetObserved?: string | null;
        tierRestrictedEndpoints?: string[];
        note: string;
      };
    };
  };
  layerB: {
    schemaVersion: string;
    providerId?: V2DiagnosticProvider;
    canonicalBirthInstant: {
      inputFingerprint: string;
      utc: { iso: string; julianDayUt: number };
      timezone: {
        ianaTimezone: string | null;
        resolutionMethod: string;
        historicalUtcOffsetHours: number;
        isDst: boolean;
        dstFoldDisambiguationUsed?: string | null;
      };
    };
    frames: Record<
      string,
      {
        source: string;
        completeness: string;
        verificationStatus: string;
        limitations: string[];
        data: unknown;
      }
    >;
    shadbalaReconciliation: {
      verificationStatus: string;
      data: {
        authoritativeDesignation: string;
        sunThresholdInvestigation: {
          providerMinRupasForSun: number | null;
          classicalBphsMinRupasForSun: number;
          flipsPassFailStatus: boolean;
        };
        methodologicalInvestigation?: ShadbalaMethodologicalInvestigation;
      } | null;
    };
    providerExtendedDatasets?: Record<string, unknown> | null;
    datasetManifest?: Record<string, unknown>;
    remainingClassicalGaps: Array<{
      capability: string;
      freeAstroApiStatus: string;
      selectedProviderStatus?: string;
      localDerivedStatus: string;
    }>;
  };
  layerC: Record<string, unknown>;
  datasetManifest?: Record<string, unknown>;
  compiledFoundationalChart?: Record<string, unknown>;
  layerCInputContract?: Record<string, unknown>;
  analyticalEvidenceRepository?: Record<string, unknown> | null;
  k02PlanetaryStateIntelligence?: Record<string, unknown> | null;
  k03ContextualAuthority?: Record<string, unknown> | null;
  k04NatalIntelligenceGraph?: Record<string, unknown> | null;
  k04DispositorAndDependency?: Record<string, unknown> | null;
  k01ToK04AnalyticalBundle?: Record<string, unknown> | null;
  k05InteractionSummary?: Record<string, any> | null;
  k06StructuralSummary?: Record<string, any> | null;
  k07ConflictSummary?: Record<string, any> | null;
  k05ToK07FocusedSummary?: Record<string, any> | null;
  k05ToK07RepresentationEfficiency?: Record<string, any> | null;
  q01QuantitativeIntelligence?: Record<string, any> | null;
  q02PlanetaryHealthIntelligence?: Record<string, any> | null;
  q03FoundationalHealth?: Record<string, any> | null;
  q04PlanetaryAuthority?: Record<string, any> | null;
  q03Q04SharedMetadata?: Record<string, any> | null;
  q05YogaStrength?: Record<string, any> | null;
  q06DoshaStrength?: Record<string, any> | null;
  q05Q06SharedMetadata?: Record<string, any> | null;
  q07ComparativeAndComposite?: Record<string, any> | null;
  q08DependabilityAndScenarios?: Record<string, any> | null;
  q07Q08SharedMetadata?: Record<string, any> | null;
  k08Deliverability?: Record<string, any> | null;
  k09TemporalIntelligence?: Record<string, any> | null;
  k08K09SharedMetadata?: Record<string, any> | null;
  analyticalRuleRegistry?: Record<string, unknown> | null;
  canonicalStrengthDiagnostics?: CanonicalStrengthLabDiagnosticsPayload | null;
  verificationReport: {
    profileName: string;
    mode: string;
    passedCount: number;
    failedCount: number;
    analyticalKernelVerification?: Record<string, any>;
    epistemicClassification: {
      providerDataAcquired: EpistemicItem[];
      internalMathConsistencyVerified: EpistemicItem[];
      independentlyValidatedAgainstExternalReference: EpistemicItem[];
      methodologyUnresolved: EpistemicItem[];
      datasetUnavailable: EpistemicItem[];
    };
    checks: Array<{
      id: string;
      domain: string;
      passed: boolean;
      severity: string;
      epistemicCategory: string;
      expected: string;
      observed: string;
    }>;
  };
  legacyVsV2Comparison: {
    hasLegacyChart: boolean;
    legacyMeta: {
      providerRecorded: string | null;
      providerLabelRecorded: string | null;
      generatedAt: string | null;
    };
    legacyDefectAudit: {
      affected: boolean;
      severity: string;
      defects: string[];
    } | null;
    primaryCoordinatesComparison: {
      ascendant: {
        legacyDeg: number | null;
        v2ProviderDeg: number | null;
        independentRefDeg: number;
        legacyMinusRefDeg: number | null;
        v2MinusRefDeg: number | null;
      };
      sun: {
        legacyDeg: number | null;
        v2ProviderDeg: number | null;
        independentRefDeg: number;
        legacyMinusRefDeg: number | null;
        v2MinusRefDeg: number | null;
      };
      moon: {
        legacyDeg: number | null;
        v2ProviderDeg: number | null;
        independentRefDeg: number;
        legacyMinusRefDeg: number | null;
        v2MinusRefDeg: number | null;
      };
    };
    kpCuspsComparison: Array<{
      house: number;
      legacyDeg: number | null;
      v2ProviderDeg: number | null;
      independentRefDeg: number;
      signFlipBetweenLegacyAndRef: boolean;
    }>;
    bhavaChalitComparison: {
      legacyShiftedCount: number | null;
      v2ProviderShiftedCount: number | null;
      v2ProviderCompatibleWithSripati: boolean | null;
      independentSripatiShiftedCount: number;
    };
    shadbalaComparison: {
      authoritativeDesignation: string;
      legacyLocalOrder: string[];
      legacyApiSummaryOrder: string[];
      v2ProviderOrder: string[];
      maxVirupaConflictBetweenLegacyLocalAndApi: number | null;
    };
    datasetCompletenessComparison: {
      legacyVargasCount: number;
      legacyHasD5: boolean;
      v2VargasCount: number;
      v2HasD5: boolean;
      legacyHasPrastharaAshtakavarga: boolean;
      v2HasPrastharaAshtakavarga: boolean;
      legacyHasEphemerisTelemetry: boolean;
      v2HasEphemerisTelemetry: boolean;
      legacyHasNativeKp4LevelSignificators: boolean;
      v2HasNativeKp4LevelSignificators: boolean;
    };
  };
}

interface V2ChartEngineLaboratoryProps {
  getAccessToken: () => Promise<string | null>;
}

function formatKb(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function slugifyFilePart(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || 'profile'
  );
}

function triggerJsonDownload(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

interface AstroWaySessionSummary {
  sessionId: string;
  providerId: 'astroway';
  profileId: string | null;
  profileName: string | null;
  inputFingerprint: string;
  includeTimezoneEquivalenceProbe: boolean;
  batchIndex: number;
  status: V2DiagnosticBatchState['status'];
  totalPlannedCount: number;
  successfulCount: number;
  queuedCount: number;
  failedCount: number;
  remainingEligibleCount: number;
  totalRateLimitWindowWaitMs: number;
  createdAtMs: number;
  updatedAtMs: number;
  matchesFingerprint: boolean;
  matchesProfileId: boolean;
}

function getSessionStorageKey(profileId: string): string {
  return `cc_v2_aw_session:${profileId}`;
}

function createClientSessionId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // fallback
  }
  return `aw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const V2ChartEngineLaboratory: React.FC<V2ChartEngineLaboratoryProps> = ({ getAccessToken }) => {
  const [provider, setProvider] = useState<V2DiagnosticProvider>('freeastroapi');
  const [searchQuery, setSearchQuery] = useState('');
  const [profiles, setProfiles] = useState<V2DiagnosticProfileSummary[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [secretStatus, setSecretStatus] = useState<SecretStatusInfo | null>(null);
  const [astroWaySecretStatus, setAstroWaySecretStatus] = useState<SecretStatusInfo | null>(null);

  const [ianaTimezoneOverride, setIanaTimezoneOverride] = useState('');
  const [birthTimePrecision, setBirthTimePrecision] = useState<
    'exact' | 'approximate' | 'sunrise_unknown' | 'unknown'
  >('exact');
  const [nodeConvention, setNodeConvention] = useState<'mean' | 'true'>('mean');
  const [includeTimezoneProbe, setIncludeTimezoneProbe] = useState(true);
  const [dstFoldDisambiguation, setDstFoldDisambiguation] = useState<
    '' | 'earlier_occurrence' | 'later_occurrence'
  >('');
  const [ambiguousCandidates, setAmbiguousCandidates] = useState<AmbiguousCandidate[]>([]);

  const [running, setRunning] = useState(false);
  const [progressStage, setProgressStage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<V2DiagnosticRunResult | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [recoverableSession, setRecoverableSession] = useState<AstroWaySessionSummary | null>(null);
  const [recoveringSession, setRecoveringSession] = useState(false);
  const [cooldownRemainingSec, setCooldownRemainingSec] = useState<number | null>(null);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [expandedKernelSections, setExpandedKernelSections] = useState<Record<string, boolean>>({});
  const toggleKernelSection = useCallback((key: string) => {
    setExpandedKernelSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const [q02ExpAggMethod, setQ02ExpAggMethod] = useState<'A01' | 'A02' | 'A03' | 'A05' | 'A08'>('A01');
  const [q02ExpWeighting, setQ02ExpWeighting] = useState<'W01' | 'W02' | 'none'>('W01');
  const [q02ExpUsageTier, setQ02ExpUsageTier] = useState<'experimental' | 'diagnostic' | 'consumer'>('experimental');
  const [q02ExpStrictMode, setQ02ExpStrictMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q02ExpOrdinalMode, setQ02ExpOrdinalMode] = useState<'exclude_ordinal' | 'unapproved_ordinal'>('exclude_ordinal');
  const [q02ExpRunning, setQ02ExpRunning] = useState(false);
  const [q02ExpError, setQ02ExpError] = useState<string | null>(null);
  const [q02ExpResult, setQ02ExpResult] = useState<Record<string, any> | null>(null);

  const runQ02ExperimentProbe = useCallback(async () => {
    if (!result) return;
    setQ02ExpRunning(true);
    setQ02ExpError(null);
    try {
      const token = await getAccessToken();
      const eligibleDimensions =
        q02ExpAggMethod === 'A08' || q02ExpOrdinalMode === 'unapproved_ordinal'
          ? ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04', 'PH-D05']
          : ['PH-D01', 'PH-D02', 'PH-D03', 'PH-D04'];
      const explicitWeights =
        q02ExpWeighting === 'W02'
          ? eligibleDimensions.includes('PH-D05')
            ? { 'PH-D01': 0.3, 'PH-D02': 0.15, 'PH-D03': 0.25, 'PH-D04': 0.15, 'PH-D05': 0.15 }
            : { 'PH-D01': 0.35, 'PH-D02': 0.2, 'PH-D03': 0.25, 'PH-D04': 0.2 }
          : null;

      const res = await fetch('/api/admin/v2-engine-lab/q02-experiment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: result.profileSummary.id,
          layerA: result.layerA,
          canonicalBirthInstant: result.layerB.canonicalBirthInstant,
          policy: {
            policyId: `lab_${q02ExpAggMethod.toLowerCase()}_${q02ExpWeighting}_${q02ExpUsageTier}`,
            label: `[EXPERIMENTAL LAB] ${q02ExpAggMethod} / ${q02ExpWeighting} / ${q02ExpUsageTier}`,
            usagePolicyTier: q02ExpUsageTier,
            eligibleDimensions,
            aggregationMethodId: q02ExpAggMethod,
            weightingPolicyId: q02ExpWeighting === 'none' ? null : q02ExpWeighting,
            explicitWeights,
            explicitDeclarationRationale:
              'Admin Chart Engine Lab isolated experimental composite sensitivity probe.',
            missingDataPolicy: 'exclude_optional',
            excludeOrdinalDignityIndicators: q02ExpOrdinalMode === 'exclude_ordinal',
            strictNonProvisional: q02ExpStrictMode === 'strict',
          },
          sensitivityScores: [0.9, 0.8, 0.2],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate Q02 experimental policy.');
      }
      setQ02ExpResult(data);
    } catch (err) {
      setQ02ExpError(
        err instanceof Error ? err.message : 'Q02 experimental policy evaluation failed.'
      );
    } finally {
      setQ02ExpRunning(false);
    }
  }, [
    getAccessToken,
    q02ExpAggMethod,
    q02ExpOrdinalMode,
    q02ExpStrictMode,
    q02ExpUsageTier,
    q02ExpWeighting,
    result,
  ]);

  const [q03ViewMode, setQ03ViewMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q03ExpAggMethod, setQ03ExpAggMethod] = useState<'A01' | 'A02' | 'A03' | 'A05' | 'A08'>('A01');
  const [q03ExpUsageTier, setQ03ExpUsageTier] = useState<'experimental' | 'diagnostic' | 'consumer'>('experimental');
  const [q03ExpStrictMode, setQ03ExpStrictMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q03ExpWeightsMode, setQ03ExpWeightsMode] = useState<'uniform' | 'none'>('uniform');
  const [q03ExpEnvelopeDeg, setQ03ExpEnvelopeDeg] = useState<'0.1' | '0.5' | '1.0'>('0.1');
  const [q03ExpRunning, setQ03ExpRunning] = useState(false);
  const [q03ExpError, setQ03ExpError] = useState<string | null>(null);
  const [q03ExpResult, setQ03ExpResult] = useState<Record<string, any> | null>(null);

  const runQ03ExperimentProbe = useCallback(async () => {
    if (!result) return;
    setQ03ExpRunning(true);
    setQ03ExpError(null);
    try {
      const token = await getAccessToken();
      const dims = ['AH-D01', 'AH-D02', 'AH-D03', 'AH-D04', 'AH-D05', 'AH-D06', 'AH-D07', 'AH-D08'];
      const explicitWeights =
        q03ExpWeightsMode === 'uniform'
          ? Object.fromEntries(dims.map((d) => [d, 0.125]))
          : null;

      const res = await fetch('/api/admin/v2-engine-lab/q03-experiment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: result.profileSummary.id,
          layerA: result.layerA,
          canonicalBirthInstant: result.layerB.canonicalBirthInstant,
          options: {
            angularUncertaintyEnvelopeDeg: Number(q03ExpEnvelopeDeg),
            strictViewDefault: q03ExpStrictMode === 'strict',
          },
          experimentalRequest: {
            experimentModelId: `lab_q03_${q03ExpAggMethod.toLowerCase()}_${q03ExpWeightsMode}_${q03ExpUsageTier}`,
            label: `[EXPERIMENTAL SANDBOX] Q03 ${q03ExpAggMethod} / ${q03ExpWeightsMode} / ${q03ExpUsageTier}`,
            usagePolicyTier: q03ExpUsageTier,
            includedDimensionIds: dims,
            aggregationMethodId: q03ExpAggMethod,
            weightingPolicyId: q03ExpWeightsMode === 'uniform' ? 'W01' : null,
            explicitWeights,
            weightsProvenance: 'Admin Chart Engine Lab isolated Q03 AHI probe.',
            completenessPolicy: 'proportional_optional_only',
            strictNonProvisional: q03ExpStrictMode === 'strict',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate Q03 experimental sandbox.');
      }
      setQ03ExpResult(data);
    } catch (err) {
      setQ03ExpError(
        err instanceof Error ? err.message : 'Q03 experimental evaluation failed.'
      );
    } finally {
      setQ03ExpRunning(false);
    }
  }, [
    getAccessToken,
    q03ExpAggMethod,
    q03ExpEnvelopeDeg,
    q03ExpStrictMode,
    q03ExpUsageTier,
    q03ExpWeightsMode,
    result,
  ]);

  const [q04ViewMode, setQ04ViewMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q04ExpAggMethod, setQ04ExpAggMethod] = useState<'A01' | 'A02' | 'A03' | 'A05' | 'A08'>('A01');
  const [q04ExpUsageTier, setQ04ExpUsageTier] = useState<'experimental' | 'diagnostic' | 'consumer'>('experimental');
  const [q04ExpStrictMode, setQ04ExpStrictMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q04ExpWeighting, setQ04ExpWeighting] = useState<'W01' | 'none'>('W01');
  const [q04ExpRunning, setQ04ExpRunning] = useState(false);
  const [q04ExpError, setQ04ExpError] = useState<string | null>(null);
  const [q04ExpResult, setQ04ExpResult] = useState<Record<string, any> | null>(null);

  const runQ04ExperimentProbe = useCallback(async () => {
    if (!result) return;
    setQ04ExpRunning(true);
    setQ04ExpError(null);
    try {
      const token = await getAccessToken();
      const dims = [
        'PA-D01',
        'PA-D02',
        'PA-D03',
        'PA-D04',
        'PA-D05',
        'PA-D06',
        'PA-D07',
        'PA-D08',
        'PA-D09',
        'PA-D10',
      ];
      const explicitWeights =
        q04ExpWeighting === 'W01'
          ? Object.fromEntries(dims.map((d) => [d, 0.1]))
          : null;

      const res = await fetch('/api/admin/v2-engine-lab/q04-experiment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: result.profileSummary.id,
          layerA: result.layerA,
          canonicalBirthInstant: result.layerB.canonicalBirthInstant,
          options: {
            strictViewDefault: q04ExpStrictMode === 'strict',
          },
          experimentalRequest: {
            experimentModelId: `lab_q04_${q04ExpAggMethod.toLowerCase()}_${q04ExpWeighting}_${q04ExpUsageTier}`,
            label: `[EXPERIMENTAL SANDBOX] Q04 ${q04ExpAggMethod} / ${q04ExpWeighting} / ${q04ExpUsageTier}`,
            measurementObjective: 'Admin Chart Engine Lab isolated Q04 PAI probe',
            usagePolicyTier: q04ExpUsageTier,
            graphProjection: 'd1_structural_authority',
            includedDimensionIds: dims,
            aggregationMethodId: q04ExpAggMethod,
            weightingPolicyId: q04ExpWeighting === 'none' ? null : q04ExpWeighting,
            explicitWeights,
            weightsProvenance: 'Admin Chart Engine Lab isolated Q04 PAI probe.',
            completenessPolicy: 'proportional_optional_only',
            strictNonProvisional: q04ExpStrictMode === 'strict',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate Q04 experimental sandbox.');
      }
      setQ04ExpResult(data);
    } catch (err) {
      setQ04ExpError(
        err instanceof Error ? err.message : 'Q04 experimental evaluation failed.'
      );
    } finally {
      setQ04ExpRunning(false);
    }
  }, [
    getAccessToken,
    q04ExpAggMethod,
    q04ExpStrictMode,
    q04ExpUsageTier,
    q04ExpWeighting,
    result,
  ]);

  const [q05ViewMode, setQ05ViewMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q05ExpPolicyId, setQ05ExpPolicyId] = useState<
    'ysi_exp_limiting_factor_a03' | 'ysi_exp_weighted_arithmetic_a01' | 'ysi_exp_non_aggregatable_a08'
  >('ysi_exp_limiting_factor_a03');
  const [q05ExpUsageTier, setQ05ExpUsageTier] = useState<'experimental' | 'diagnostic' | 'consumer'>('experimental');
  const [q05ExpStrictMode, setQ05ExpStrictMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q05ExpWeighting, setQ05ExpWeighting] = useState<'W01' | 'none'>('W01');
  const [q05ExpRunning, setQ05ExpRunning] = useState(false);
  const [q05ExpError, setQ05ExpError] = useState<string | null>(null);
  const [q05ExpResult, setQ05ExpResult] = useState<Record<string, any> | null>(null);

  const runQ05ExperimentProbe = useCallback(async () => {
    if (!result) return;
    setQ05ExpRunning(true);
    setQ05ExpError(null);
    try {
      const token = await getAccessToken();
      const dims = ['YS-D01', 'YS-D02', 'YS-D03', 'YS-D04', 'YS-D05', 'YS-D06', 'YS-D07'];
      const explicitWeights =
        q05ExpWeighting === 'W01'
          ? Object.fromEntries(dims.map((d) => [d, Number((1 / dims.length).toFixed(4))]))
          : null;

      const res = await fetch('/api/admin/v2-engine-lab/q05-experiment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: result.profileSummary.id,
          layerA: result.layerA,
          canonicalBirthInstant: result.layerB.canonicalBirthInstant,
          options: {
            strictNonProvisional: q05ExpStrictMode === 'strict',
          },
          experimentalRequest: {
            experimentRunLabel: `lab_q05_${q05ExpPolicyId}_${q05ExpWeighting}_${q05ExpUsageTier}`,
            indexTarget: 'YSI',
            policyId: q05ExpPolicyId,
            usagePolicyTier: q05ExpUsageTier,
            weightingPolicyId: q05ExpWeighting === 'none' ? null : q05ExpWeighting,
            explicitWeights,
            weightsProvenance: 'Admin Chart Engine Lab isolated Q05 YSI probe.',
            strictNonProvisional: q05ExpStrictMode === 'strict',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate Q05 experimental YSI sandbox.');
      }
      setQ05ExpResult(data);
    } catch (err) {
      setQ05ExpError(
        err instanceof Error ? err.message : 'Q05 experimental evaluation failed.'
      );
    } finally {
      setQ05ExpRunning(false);
    }
  }, [
    getAccessToken,
    q05ExpPolicyId,
    q05ExpStrictMode,
    q05ExpUsageTier,
    q05ExpWeighting,
    result,
  ]);

  const [q06ViewMode, setQ06ViewMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q06ExpPolicyId, setQ06ExpPolicyId] = useState<
    'dsi_exp_proportional_residual_a06' | 'dsi_exp_weighted_arithmetic_a01' | 'dsi_exp_non_aggregatable_a08'
  >('dsi_exp_proportional_residual_a06');
  const [q06ExpUsageTier, setQ06ExpUsageTier] = useState<'experimental' | 'diagnostic' | 'consumer'>('experimental');
  const [q06ExpStrictMode, setQ06ExpStrictMode] = useState<'comprehensive' | 'strict'>('comprehensive');
  const [q06ExpPartialM, setQ06ExpPartialM] = useState<'0.5' | '0.25' | '0.75' | 'none'>('0.5');
  const [q06ExpWeighting, setQ06ExpWeighting] = useState<'W01' | 'none'>('W01');
  const [q06ExpRunning, setQ06ExpRunning] = useState(false);
  const [q06ExpError, setQ06ExpError] = useState<string | null>(null);
  const [q06ExpResult, setQ06ExpResult] = useState<Record<string, any> | null>(null);

  const runQ06ExperimentProbe = useCallback(async () => {
    if (!result) return;
    setQ06ExpRunning(true);
    setQ06ExpError(null);
    try {
      const token = await getAccessToken();
      const dims = ['DS-D01', 'DS-D02', 'DS-D03', 'DS-D04', 'DS-D05', 'DS-D06', 'DS-D07'];
      const explicitWeights =
        q06ExpWeighting === 'W01'
          ? Object.fromEntries(dims.map((d) => [d, Number((1 / dims.length).toFixed(4))]))
          : null;

      const res = await fetch('/api/admin/v2-engine-lab/q06-experiment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: result.profileSummary.id,
          layerA: result.layerA,
          canonicalBirthInstant: result.layerB.canonicalBirthInstant,
          options: {
            strictNonProvisional: q06ExpStrictMode === 'strict',
          },
          experimentalRequest: {
            experimentRunLabel: `lab_q06_${q06ExpPolicyId}_${q06ExpPartialM}_${q06ExpUsageTier}`,
            indexTarget: 'DSI',
            policyId: q06ExpPolicyId,
            usagePolicyTier: q06ExpUsageTier,
            weightingPolicyId: q06ExpWeighting === 'none' ? null : q06ExpWeighting,
            explicitWeights,
            weightsProvenance: 'Admin Chart Engine Lab isolated Q06 DSI probe.',
            partialMitigationM: q06ExpPartialM === 'none' ? null : Number(q06ExpPartialM),
            mitigationMProvenance:
              q06ExpPartialM === 'none'
                ? null
                : `Admin Chart Engine Lab explicit m=${q06ExpPartialM} sensitivity test.`,
            strictNonProvisional: q06ExpStrictMode === 'strict',
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate Q06 experimental DSI sandbox.');
      }
      setQ06ExpResult(data);
    } catch (err) {
      setQ06ExpError(
        err instanceof Error ? err.message : 'Q06 experimental evaluation failed.'
      );
    } finally {
      setQ06ExpRunning(false);
    }
  }, [
    getAccessToken,
    q06ExpPartialM,
    q06ExpPolicyId,
    q06ExpStrictMode,
    q06ExpUsageTier,
    q06ExpWeighting,
    result,
  ]);

  const [q08ViewMode, setQ08ViewMode] = useState<'robust' | 'comprehensive'>('robust');
  const [q08ExpBirthSource, setQ08ExpBirthSource] = useState<
    'hospital_record' | 'birth_certificate' | 'parental_recollection' | 'approximate_estimate' | 'unknown'
  >('approximate_estimate');
  const [q08ExpOffsetsPreset, setQ08ExpOffsetsPreset] = useState<'narrow' | 'medium' | 'wide'>('narrow');
  const [q08ExpUsageTier, setQ08ExpUsageTier] = useState<'analytical' | 'diagnostic' | 'experimental'>(
    'analytical'
  );
  const [q08ExpBudget, setQ08ExpBudget] = useState<'6' | '12' | '20'>('12');
  const [q08ExpRunning, setQ08ExpRunning] = useState(false);
  const [q08ExpError, setQ08ExpError] = useState<string | null>(null);
  const [q08ExpResult, setQ08ExpResult] = useState<Record<string, any> | null>(null);

  const runQ07Q08ExperimentProbe = useCallback(async () => {
    if (!result) return;
    setQ08ExpRunning(true);
    setQ08ExpError(null);
    try {
      const token = await getAccessToken();
      const offsets =
        q08ExpOffsetsPreset === 'wide'
          ? [-30, -15, 0, 15, 30]
          : q08ExpOffsetsPreset === 'medium'
          ? [-10, -5, 0, 5, 10]
          : [-2, -1, 0, 1, 2];
      const maxAbs = Math.max(...offsets.map((n) => Math.abs(n)));
      const res = await fetch('/api/admin/v2-engine-lab/q07q08-experiment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          profileId: result.profileSummary.id,
          layerA: result.layerA,
          canonicalBirthInstant: result.layerB.canonicalBirthInstant,
          birthDataMetadata: {
            birthTimeSource: q08ExpBirthSource,
            userDeclaredUncertainty: {
              lowerMinutes: -maxAbs,
              upperMinutes: maxAbs,
              notes: `Admin Chart Engine Lab Q08 scenario exploration (${q08ExpOffsetsPreset}).`,
            },
          },
          options: {
            usagePolicyTier: q08ExpUsageTier,
            explicitTimeOffsetsMinutes: offsets,
            scenarioBudget: Number(q08ExpBudget),
            includeIntervalBounds: true,
            includeMethodologicalVariants: true,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate Q07–Q08 scenario/uncertainty probe.');
      }
      setQ08ExpResult(data);
    } catch (err) {
      setQ08ExpError(
        err instanceof Error ? err.message : 'Q07–Q08 experimental scenario probe failed.'
      );
    } finally {
      setQ08ExpRunning(false);
    }
  }, [
    getAccessToken,
    q08ExpBirthSource,
    q08ExpBudget,
    q08ExpOffsetsPreset,
    q08ExpUsageTier,
    result,
  ]);

  const inFlightRef = useRef(false);
  const pausedRef = useRef(false);
  const cooldownIntervalRef = useRef<number | null>(null);
  const resumeTimeoutRef = useRef<number | null>(null);
  const autoHydratedSessionRef = useRef<string | null>(null);

  const clearBatchTimers = useCallback(() => {
    if (cooldownIntervalRef.current !== null) {
      window.clearInterval(cooldownIntervalRef.current);
      cooldownIntervalRef.current = null;
    }
    if (resumeTimeoutRef.current !== null) {
      window.clearTimeout(resumeTimeoutRef.current);
      resumeTimeoutRef.current = null;
    }
    setCooldownRemainingSec(null);
  }, []);

  useEffect(() => {
    return () => {
      pausedRef.current = true;
      clearBatchTimers();
    };
  }, [clearBatchTimers]);

  const loadProfiles = useCallback(
    async (q = '') => {
      setLoadingProfiles(true);
      try {
        const token = await getAccessToken();
        const url = q.trim()
          ? `/api/admin/v2-diagnostics/profiles?q=${encodeURIComponent(q.trim())}`
          : '/api/admin/v2-diagnostics/profiles';
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load profiles');

        const list = Array.isArray(data.profiles)
          ? (data.profiles as V2DiagnosticProfileSummary[])
          : [];
        setProfiles(list);
        if (data.secretStatus) setSecretStatus(data.secretStatus);
        if (data.astroWaySecretStatus) setAstroWaySecretStatus(data.astroWaySecretStatus);

        setSelectedProfileId((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          const chris4 = list.find((p) => /chris\s*4/i.test(p.name));
          return chris4?.id || list[0]?.id || '';
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load profiles');
      } finally {
        setLoadingProfiles(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    void loadProfiles('');
  }, [loadProfiles]);

  const activeSecretConfigured =
    provider === 'astroway'
      ? Boolean(astroWaySecretStatus?.configured)
      : Boolean(secretStatus?.configured);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId) || null,
    [profiles, selectedProfileId]
  );

  const profileDropdownOptions = useMemo(
    () =>
      profiles.map((p) => ({
        value: p.id,
        label: `${p.name} — ${p.birth_city || 'Unknown City'}${
          p.birth_country ? `, ${p.birth_country}` : ''
        }`,
        hint: `${p.birth_date || '?'} ${p.birth_time || '?'} · ${
          p.is_activated ? 'Activated chart present' : 'Unactivated'
        }`,
      })),
    [profiles]
  );

  const recoverPersistedSession = useCallback(
    async (sessionId: string, profileId: string) => {
      if (!profileId || !sessionId || inFlightRef.current) return;
      setRecoveringSession(true);
      try {
        const token = await getAccessToken();
        const res = await fetch('/api/admin/v2-diagnostics/recover', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
          body: JSON.stringify({
            profileId,
            sessionId,
            ianaTimezoneOverride: ianaTimezoneOverride.trim() || null,
            dstFoldDisambiguation: dstFoldDisambiguation || null,
            birthTimePrecision,
            nodeConvention,
          }),
        });
        if (!res.ok) return;
        const recovered = (await res.json()) as V2DiagnosticRunResult;
        setResult(recovered);
        const bs = recovered.layerA.batchState;
        if (bs?.sessionId) {
          setActiveSessionId(bs.sessionId);
          try {
            window.localStorage.setItem(getSessionStorageKey(profileId), bs.sessionId);
          } catch {
            // ignore storage failure
          }
        }
        if (bs && bs.remainingEligibleCount > 0) {
          setPausedByUser(true);
          setProgressStage(
            `Recovered persisted session (${recovered.layerA.quotaAndPerformanceSummary.successfulCalls} acquired · ${
              recovered.layerA.quotaAndPerformanceSummary.unexecutedCalls ?? 0
            } queued · ${recovered.layerA.quotaAndPerformanceSummary.failedCalls} failed). Click Resume Acquisition to continue without re-calling settled endpoints.`
          );
        }
      } catch {
        // Non-fatal recovery probe
      } finally {
        setRecoveringSession(false);
      }
    },
    [
      birthTimePrecision,
      dstFoldDisambiguation,
      getAccessToken,
      ianaTimezoneOverride,
      nodeConvention,
    ]
  );

  const checkRecoverableAstroWaySessions = useCallback(
    async (profileId: string) => {
      if (provider !== 'astroway' || !profileId || inFlightRef.current) return;
      try {
        const token = await getAccessToken();
        const qs = new URLSearchParams({
          profileId,
          birthTimePrecision,
          nodeConvention,
        });
        if (ianaTimezoneOverride.trim()) {
          qs.set('ianaTimezoneOverride', ianaTimezoneOverride.trim());
        }
        const res = await fetch(`/api/admin/v2-diagnostics/sessions?${qs.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = (await res.json()) as { sessions?: AstroWaySessionSummary[] };
        const sessions = Array.isArray(data.sessions) ? data.sessions : [];
        let storedId: string | null = null;
        try {
          storedId = window.localStorage.getItem(getSessionStorageKey(profileId));
        } catch {
          storedId = null;
        }
        const matched =
          sessions.find((s) => s.matchesFingerprint || s.matchesProfileId) ||
          (storedId ? sessions.find((s) => s.sessionId === storedId) : undefined) ||
          sessions.find((s) => s.profileId === null) ||
          null;

        setRecoverableSession(matched);
        if (matched) {
          setActiveSessionId((prev) => prev || matched.sessionId);
          const shouldAutoHydrate =
            autoHydratedSessionRef.current !== `${profileId}:${matched.sessionId}` &&
            (!result ||
              result.profileSummary.id !== profileId ||
              result.layerA.providerId !== 'astroway');
          if (shouldAutoHydrate) {
            autoHydratedSessionRef.current = `${profileId}:${matched.sessionId}`;
            void recoverPersistedSession(matched.sessionId, profileId);
          }
        }
      } catch {
        // Non-fatal session check
      }
    },
    [
      birthTimePrecision,
      getAccessToken,
      ianaTimezoneOverride,
      nodeConvention,
      provider,
      recoverPersistedSession,
      result,
    ]
  );

  useEffect(() => {
    if (provider === 'astroway' && selectedProfileId && !running) {
      void checkRecoverableAstroWaySessions(selectedProfileId);
    }
  }, [checkRecoverableAstroWaySessions, provider, running, selectedProfileId]);

  const runSingleBatch = async (opts?: {
    sessionId?: string | null;
    resetSession?: boolean;
    manualResume?: boolean;
  }): Promise<{
    data: V2DiagnosticRunResult | null;
    lockConflict?: { code: string; retryAfterMs: number; message: string };
  }> => {
    if (inFlightRef.current || !selectedProfileId) return { data: null };
    inFlightRef.current = true;
    setRunning(true);
    setError(null);
    setAmbiguousCandidates([]);

    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/v2-diagnostics/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
        body: JSON.stringify({
          provider,
          profileId: selectedProfileId,
          ianaTimezoneOverride: ianaTimezoneOverride.trim() || null,
          dstFoldDisambiguation: dstFoldDisambiguation || null,
          birthTimePrecision,
          nodeConvention,
          includeTimezoneEquivalenceProbe: includeTimezoneProbe,
          ...(provider === 'astroway'
            ? {
                sessionId: opts?.sessionId ?? null,
                resetSession: Boolean(opts?.resetSession),
                manualResume: Boolean(opts?.manualResume),
                batchSize: 8,
              }
            : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (
          res.status === 409 &&
          (data.code === 'DIAGNOSTIC_RUN_IN_PROGRESS' ||
            data.code === 'SAME_SESSION_BATCH_IN_PROGRESS')
        ) {
          return {
            data: null,
            lockConflict: {
              code: String(data.code),
              retryAfterMs: Number(data.retryAfterMs || 3000),
              message: String(data.error || 'Diagnostic lock busy'),
            },
          };
        }
        if (data.code === 'AMBIGUOUS_LOCAL_TIME' && Array.isArray(data.candidates)) {
          setAmbiguousCandidates(data.candidates);
        }
        throw new Error(data.error || `Diagnostic failed (HTTP ${res.status})`);
      }

      const typed = data as V2DiagnosticRunResult;
      setResult(typed);
      setAmbiguousCandidates([]);
      return { data: typed };
    } catch (err) {
      setError(err instanceof Error ? err.message : 'V2 diagnostic execution failed.');
      return { data: null };
    } finally {
      inFlightRef.current = false;
      setRunning(false);
    }
  };

  const executeAstroWayBatchLoop = async (opts?: {
    sessionId?: string | null;
    resetSession?: boolean;
    manualResume?: boolean;
    expectedBatchIndex?: number;
    lockHandoverRetries?: number;
    zeroProgressBatches?: number;
  }) => {
    clearBatchTimers();
    pausedRef.current = false;
    setPausedByUser(false);

    const targetSessionId =
      opts?.resetSession || !opts?.sessionId ? createClientSessionId() : opts.sessionId;
    setActiveSessionId(targetSessionId);
    if (selectedProfileId) {
      try {
        window.localStorage.setItem(getSessionStorageKey(selectedProfileId), targetSessionId);
      } catch {
        // ignore
      }
    }

    const batchNum =
      opts?.expectedBatchIndex ??
      (opts?.resetSession || !opts?.sessionId
        ? 1
        : (result?.layerA.batchState?.batchIndex ?? 0) + 1);
    setProgressStage(
      `Executing AstroWay Priority Batch #${batchNum} (session ${targetSessionId.slice(0, 8)}..., max 8 Worker subrequests)...`
    );

    const { data: resData, lockConflict } = await runSingleBatch({
      sessionId: targetSessionId,
      resetSession: Boolean(opts?.resetSession),
      manualResume: Boolean(opts?.manualResume),
    });

    if (lockConflict) {
      const handoverRetries = opts?.lockHandoverRetries ?? 0;
      const canRetryTransientLock =
        (lockConflict.code === 'SAME_SESSION_BATCH_IN_PROGRESS' || Boolean(opts?.sessionId)) &&
        handoverRetries < 2;
      if (canRetryTransientLock && !pausedRef.current) {
        const retryWaitMs = Math.min(5000, Math.max(1500, lockConflict.retryAfterMs || 2500));
        const targetAtMs = Date.now() + retryWaitMs;
        setCooldownRemainingSec(Math.ceil(retryWaitMs / 1000));
        setProgressStage(
          `Finishing lock handover for Batch #${batchNum} — retrying automatically in ${Math.ceil(
            retryWaitMs / 1000
          )}s...`
        );
        cooldownIntervalRef.current = window.setInterval(() => {
          setCooldownRemainingSec(Math.max(0, Math.ceil((targetAtMs - Date.now()) / 1000)));
        }, 400);
        resumeTimeoutRef.current = window.setTimeout(() => {
          clearBatchTimers();
          if (!pausedRef.current) {
            void executeAstroWayBatchLoop({
              sessionId: targetSessionId,
              resetSession: false,
              manualResume: opts?.manualResume,
              expectedBatchIndex: batchNum,
              lockHandoverRetries: handoverRetries + 1,
              zeroProgressBatches: opts?.zeroProgressBatches ?? 0,
            });
          }
        }, retryWaitMs);
        return;
      }

      setError(lockConflict.message);
      setPausedByUser(true);
      setProgressStage(
        'Automatic continuation paused due to active server lock. Progress is saved — click Resume Acquisition when ready.'
      );
      return;
    }

    if (!resData) {
      setPausedByUser(true);
      setProgressStage(
        'Batch interrupted before completion — settled responses remain saved. Click Resume Acquisition to continue.'
      );
      return;
    }

    const bs = resData.layerA.batchState;
    if (!bs) {
      setProgressStage(null);
      return;
    }
    setActiveSessionId(bs.sessionId);
    if (selectedProfileId) {
      try {
        window.localStorage.setItem(getSessionStorageKey(selectedProfileId), bs.sessionId);
      } catch {
        // ignore
      }
    }

    if (
      bs.status === 'completed' ||
      bs.status === 'completed_with_restrictions' ||
      bs.remainingEligibleCount === 0
    ) {
      setRecoverableSession(null);
      const qSummary = resData.layerA.quotaAndPerformanceSummary;
      setProgressStage(
        `Acquisition finished (${bs.status}): ${qSummary.successfulCalls} acquired · ${qSummary.failedCalls} non-200/restricted · ${
          qSummary.unexecutedCalls ?? 0
        } queued.`
      );
      return;
    }

    setRecoverableSession({
      sessionId: bs.sessionId,
      providerId: 'astroway',
      profileId: selectedProfileId || null,
      profileName: resData.profileSummary.name || null,
      inputFingerprint: resData.layerA.inputFingerprint,
      includeTimezoneEquivalenceProbe: includeTimezoneProbe,
      batchIndex: bs.batchIndex,
      status: bs.status,
      totalPlannedCount: bs.totalPlannedCount,
      successfulCount: resData.layerA.quotaAndPerformanceSummary.successfulCalls,
      queuedCount: resData.layerA.quotaAndPerformanceSummary.unexecutedCalls ?? 0,
      failedCount: resData.layerA.quotaAndPerformanceSummary.failedCalls,
      remainingEligibleCount: bs.remainingEligibleCount,
      totalRateLimitWindowWaitMs: bs.totalRateLimitWindowWaitMs,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
      matchesFingerprint: true,
      matchesProfileId: true,
    });

    if (pausedRef.current) {
      setProgressStage(
        `Paused at Batch #${bs.batchIndex} (${bs.remainingEligibleCount} endpoints remaining — click Resume Acquisition to continue).`
      );
      return;
    }

    if (bs.status === 'waiting_rate_limit' && bs.retryAfterMs > 0) {
      const waitTotalMs = Math.max(1500, bs.retryAfterMs + 600);
      const targetAtMs = Date.now() + waitTotalMs;
      setCooldownRemainingSec(Math.ceil(waitTotalMs / 1000));
      setProgressStage(
        `Rate-limit window active after Batch #${bs.batchIndex}. Waiting Retry-After before resuming Batch #${bs.batchIndex + 1} (${bs.remainingEligibleCount} remaining)...`
      );

      cooldownIntervalRef.current = window.setInterval(() => {
        const rem = Math.max(0, Math.ceil((targetAtMs - Date.now()) / 1000));
        setCooldownRemainingSec(rem);
      }, 500);

      resumeTimeoutRef.current = window.setTimeout(() => {
        clearBatchTimers();
        if (!pausedRef.current) {
          void executeAstroWayBatchLoop({
            sessionId: bs.sessionId,
            resetSession: false,
            expectedBatchIndex: bs.batchIndex + 1,
            lockHandoverRetries: 0,
            zeroProgressBatches: 0,
          });
        }
      }, waitTotalMs);
      return;
    }

    const zeroProgressCount =
      bs.executedThisBatch === 0 ? (opts?.zeroProgressBatches ?? 0) + 1 : 0;
    if (zeroProgressCount >= 3) {
      setPausedByUser(true);
      setProgressStage(
        `Paused after ${zeroProgressCount} zero-progress batches (${bs.remainingEligibleCount} remaining). Click Resume Acquisition to retry.`
      );
      return;
    }

    // Bounded batch completed cleanly without 429; chain next batch cleanly after short pause
    setProgressStage(
      `Batch #${bs.batchIndex} completed (${resData.layerA.quotaAndPerformanceSummary.successfulCalls} OK · ${
        resData.layerA.quotaAndPerformanceSummary.unexecutedCalls ?? 0
      } queued · ${resData.layerA.quotaAndPerformanceSummary.failedCalls} failed). Continuing to Batch #${
        bs.batchIndex + 1
      }...`
    );
    resumeTimeoutRef.current = window.setTimeout(() => {
      clearBatchTimers();
      if (!pausedRef.current) {
        void executeAstroWayBatchLoop({
          sessionId: bs.sessionId,
          resetSession: false,
          expectedBatchIndex: bs.batchIndex + 1,
          lockHandoverRetries: 0,
          zeroProgressBatches: zeroProgressCount,
        });
      }
    }, 350);
  };

  const handlePauseAutoResume = () => {
    pausedRef.current = true;
    setPausedByUser(true);
    clearBatchTimers();
    const rem =
      result?.layerA.batchState?.remainingEligibleCount ??
      recoverableSession?.remainingEligibleCount;
    setProgressStage(
      rem != null
        ? `Paused (${rem} endpoints remaining — existing responses preserved).`
        : 'Paused.'
    );
  };

  const handleResetAstroWaySession = async () => {
    pausedRef.current = true;
    setPausedByUser(false);
    clearBatchTimers();
    const sidToDelete = activeSessionId || recoverableSession?.sessionId || null;
    if (selectedProfileId) {
      try {
        window.localStorage.removeItem(getSessionStorageKey(selectedProfileId));
      } catch {
        // ignore
      }
    }
    if (sidToDelete) {
      try {
        const token = await getAccessToken();
        await fetch(`/api/admin/v2-diagnostics/sessions/${encodeURIComponent(sidToDelete)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Non-fatal
      }
    }
    autoHydratedSessionRef.current = null;
    setActiveSessionId(null);
    setRecoverableSession(null);
    setError(null);
    setProgressStage(null);
  };

  const handleResumeAstroWaySession = async () => {
    if (inFlightRef.current || !selectedProfileId) return;
    const resumeId = activeSessionId || recoverableSession?.sessionId || null;
    if (!resumeId) return;
    await executeAstroWayBatchLoop({
      sessionId: resumeId,
      resetSession: false,
      manualResume: true,
      expectedBatchIndex:
        (result?.layerA.batchState?.batchIndex ?? recoverableSession?.batchIndex ?? 0) + 1,
    });
  };

  const handleRunV2Diagnostic = async () => {
    if (inFlightRef.current || !selectedProfileId) return;
    if (provider === 'astroway') {
      const resumeId = activeSessionId || recoverableSession?.sessionId || null;
      const hasRemaining =
        (result?.layerA.providerId === 'astroway' &&
          (result?.layerA.batchState?.remainingEligibleCount ?? 0) > 0) ||
        Boolean(recoverableSession && recoverableSession.remainingEligibleCount > 0);
      const shouldResume = Boolean(resumeId && hasRemaining);
      await executeAstroWayBatchLoop({
        sessionId: shouldResume ? resumeId : null,
        resetSession: !shouldResume,
        manualResume: shouldResume,
        expectedBatchIndex: shouldResume
          ? (result?.layerA.batchState?.batchIndex ?? recoverableSession?.batchIndex ?? 0) + 1
          : 1,
      });
      return;
    }

    clearBatchTimers();
    setProgressStage(
      includeTimezoneProbe
        ? 'Coordinating rate-limited 4-request acquisition + Mode A/B probe (~8–11s)...'
        : 'Coordinating rate-limited 4-request FreeAstroAPI V2 bundle (~5–7s)...'
    );
    await runSingleBatch();
    setProgressStage(null);
  };

  const downloadPayloads = useMemo(() => {
    if (!result) return null;
    const rawApiResponses = {
      capturedAtUtc: result.layerA.capturedAtUtc,
      providerId: result.layerA.providerId,
      providerBaseUrl: result.layerA.providerBaseUrl,
      acquisitionStatus: result.layerA.acquisitionStatus,
      missingDatasets: result.layerA.missingDatasets,
      validationFailures: result.layerA.validationFailures,
      quotaAndPerformanceSummary: result.layerA.quotaAndPerformanceSummary,
      calls: result.layerA.calls,
    };

    const verificationAndProvenance = {
      capturedAtUtc: result.bundleMetadata.generatedAtUtc,
      bundleMetadata: result.bundleMetadata,
      canonicalBirthInstant: result.layerB.canonicalBirthInstant,
      verificationReport: result.verificationReport,
      ephemerisTimestampCheck: result.layerA.ephemerisTimestampCheck ?? null,
      timezoneEquivalenceCheck: result.layerA.timezoneEquivalenceCheck ?? null,
      shadbalaReconciliation: result.layerB.shadbalaReconciliation,
      legacyDefectAudit: result.legacyVsV2Comparison.legacyDefectAudit,
    };

    const datasetManifest =
      result.datasetManifest ?? result.layerB.datasetManifest ?? null;

    const consolidatedFoundationalChart =
      result.compiledFoundationalChart ?? {
        schemaVersion: 'v2.compiled_foundational_chart.1.0',
        compiledAtUtc: result.bundleMetadata.generatedAtUtc,
        canonicalBirthInstant: result.layerB.canonicalBirthInstant,
        layerBMaster: result.layerB,
        layerCShell: result.layerC,
        manifest: datasetManifest,
        verification: result.verificationReport,
        layerCInputContract: result.layerCInputContract ?? null,
      };

    const analyticalEvidenceRepository = result.analyticalEvidenceRepository ?? null;
    const k02PlanetaryStateIntelligence = result.k02PlanetaryStateIntelligence ?? null;
    const k03ContextualAuthority = result.k03ContextualAuthority ?? null;
    const k04NatalIntelligenceGraph = result.k04NatalIntelligenceGraph ?? null;
    const k04DispositorAndDependency = result.k04DispositorAndDependency ?? null;
    const k05InteractionSummary = result.k05InteractionSummary ?? null;
    const k06StructuralSummary = result.k06StructuralSummary ?? null;
    const k07ConflictSummary = result.k07ConflictSummary ?? null;
    const k05ToK07FocusedSummary = result.k05ToK07FocusedSummary ?? null;
    const k05ToK07RepresentationEfficiency = result.k05ToK07RepresentationEfficiency ?? null;
    const q01QuantitativeIntelligence = result.q01QuantitativeIntelligence ?? null;
    const q01ExpandedDiagnostic = q01QuantitativeIntelligence?.expandedDiagnostic ?? null;
    const q01FocusedSummary = q01QuantitativeIntelligence?.focusedConsumption ?? null;
    const q01NormalizedCanonical = q01QuantitativeIntelligence?.normalizedCanonical ?? null;
    const q01DemosAndRegistry = q01QuantitativeIntelligence
      ? {
          registrySnapshot: q01QuantitativeIntelligence.registrySnapshot ?? null,
          realChartDemonstrations: q01QuantitativeIntelligence.realChartDemonstrations ?? null,
          syntheticImdDemonstrations: q01QuantitativeIntelligence.syntheticImdDemonstrations ?? null,
        }
      : null;
    const q02PlanetaryHealthIntelligence = result.q02PlanetaryHealthIntelligence ?? null;
    const q02ExpandedForensic = q02PlanetaryHealthIntelligence?.expandedForensic ?? null;
    const q02NormalizedCanonical = q02PlanetaryHealthIntelligence?.normalizedCanonical ?? null;
    const q02FocusedSummary = q02PlanetaryHealthIntelligence?.focusedConsumption ?? null;
    const q03FoundationalHealth = result.q03FoundationalHealth ?? null;
    const q03NormalizedCanonical = q03FoundationalHealth?.normalizedCanonical ?? null;
    const q03FocusedSummary = q03FoundationalHealth?.focusedConsumption ?? null;
    const q04PlanetaryAuthority = result.q04PlanetaryAuthority ?? null;
    const q04NormalizedCanonical = q04PlanetaryAuthority?.normalizedCanonical ?? null;
    const q04FocusedSummary = q04PlanetaryAuthority?.focusedConsumption ?? null;
    const q03Q04CombinedExport =
      q03FoundationalHealth || q04PlanetaryAuthority
        ? {
            q03FoundationalHealth,
            q04PlanetaryAuthority,
            sharedMetadata: result.q03Q04SharedMetadata ?? null,
          }
        : null;
    const q05YogaStrength = result.q05YogaStrength ?? null;
    const q06DoshaStrength = result.q06DoshaStrength ?? null;
    const q05Q06CombinedExport =
      q05YogaStrength || q06DoshaStrength
        ? {
            q05YogaStrength,
            q06DoshaStrength,
            sharedMetadata: result.q05Q06SharedMetadata ?? null,
          }
        : null;
    const q07ComparativeAndComposite = result.q07ComparativeAndComposite ?? null;
    const q08DependabilityAndScenarios = result.q08DependabilityAndScenarios ?? null;
    const q07Q08CombinedExport =
      q07ComparativeAndComposite || q08DependabilityAndScenarios
        ? {
            q07ComparativeAndComposite,
            q08DependabilityAndScenarios,
            sharedMetadata: result.q07Q08SharedMetadata ?? null,
          }
        : null;
    const k08Deliverability = result.k08Deliverability ?? null;
    const k09TemporalIntelligence = result.k09TemporalIntelligence ?? null;
    const k08K09CombinedExport =
      k08Deliverability || k09TemporalIntelligence
        ? {
            k08Deliverability,
            k09TemporalIntelligence,
            sharedMetadata: result.k08K09SharedMetadata ?? null,
          }
        : null;
    const analyticalRuleRegistry = result.analyticalRuleRegistry ?? null;
    const canonicalStrengthDiagnostics = result.canonicalStrengthDiagnostics ?? null;
    const combinedK01ToK04Bundle = result.k01ToK04AnalyticalBundle
      ? {
          ...result.k01ToK04AnalyticalBundle,
          analyticalRuleRegistry,
          k01Repository: analyticalEvidenceRepository,
          k02State: k02PlanetaryStateIntelligence,
          k03Authority: k03ContextualAuthority,
          k04Nig: k04NatalIntelligenceGraph,
          k04DispositorAndDependency,
        }
      : null;

    const completeDiagnosticBundle = {
      bundleMetadata: result.bundleMetadata,
      runtimeTelemetry: result.runtimeTelemetry,
      profileSummary: result.profileSummary,
      rawApiResponses,
      layerA: result.layerA,
      layerB: result.layerB,
      layerC: result.layerC,
      datasetManifest,
      compiledFoundationalChart: consolidatedFoundationalChart,
      layerCInputContract: result.layerCInputContract ?? null,
      analyticalEvidenceRepository,
      k02PlanetaryStateIntelligence,
      k03ContextualAuthority,
      k04NatalIntelligenceGraph,
      k04DispositorAndDependency,
      k01ToK04AnalyticalBundle: result.k01ToK04AnalyticalBundle ?? null,
      k05InteractionSummary,
      k06StructuralSummary,
      k07ConflictSummary,
      k05ToK07FocusedSummary,
      k05ToK07RepresentationEfficiency,
      q01QuantitativeIntelligence,
      q02PlanetaryHealthIntelligence,
      q03FoundationalHealth,
      q04PlanetaryAuthority,
      q03Q04SharedMetadata: result.q03Q04SharedMetadata ?? null,
      q05YogaStrength,
      q06DoshaStrength,
      q05Q06SharedMetadata: result.q05Q06SharedMetadata ?? null,
      q07ComparativeAndComposite,
      q08DependabilityAndScenarios,
      q07Q08SharedMetadata: result.q07Q08SharedMetadata ?? null,
      k08Deliverability,
      k09TemporalIntelligence,
      k08K09SharedMetadata: result.k08K09SharedMetadata ?? null,
      analyticalRuleRegistry,
      canonicalStrengthDiagnostics,
      verificationAndProvenance,
      legacyVsV2Comparison: result.legacyVsV2Comparison,
    };

    return {
      completeDiagnosticBundle,
      consolidatedFoundationalChart,
      analyticalEvidenceRepository,
      k02PlanetaryStateIntelligence,
      k03ContextualAuthority,
      k04NatalIntelligenceGraph,
      k04DispositorAndDependency,
      combinedK01ToK04Bundle,
      k05InteractionSummary,
      k06StructuralSummary,
      k07ConflictSummary,
      k05ToK07FocusedSummary,
      k05ToK07RepresentationEfficiency,
      q01QuantitativeIntelligence,
      q01ExpandedDiagnostic,
      q01FocusedSummary,
      q01NormalizedCanonical,
      q01DemosAndRegistry,
      q02PlanetaryHealthIntelligence,
      q02ExpandedForensic,
      q02NormalizedCanonical,
      q02FocusedSummary,
      q03FoundationalHealth,
      q03NormalizedCanonical,
      q03FocusedSummary,
      q04PlanetaryAuthority,
      q04NormalizedCanonical,
      q04FocusedSummary,
      q03Q04CombinedExport,
      q05YogaStrength,
      q06DoshaStrength,
      q05Q06CombinedExport,
      q07ComparativeAndComposite,
      q08DependabilityAndScenarios,
      q07Q08CombinedExport,
      k08Deliverability,
      k09TemporalIntelligence,
      k08K09CombinedExport,
      analyticalRuleRegistry,
      canonicalStrengthDiagnostics,
      rawApiResponses,
      layerA: result.layerA,
      layerB: result.layerB,
      layerC: result.layerC,
      verificationAndProvenance,
      legacyVsV2Comparison: result.legacyVsV2Comparison,
    };
  }, [result]);

  const filePrefix = result
    ? `v2-diag-${slugifyFilePart(String(result.layerA.providerId || 'freeastroapi'))}-${slugifyFilePart(result.profileSummary.name)}-${result.bundleMetadata.generatedAtUtc.slice(0, 10)}`
    : 'v2-diag';

  return (
    <section className="rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-[#B8965A]" />
            <h3 className="font-['Cormorant_Garamond',serif] text-2xl font-medium text-[#3D3830]">
              Chart Engine Laboratory — Foundational Calculation Engine V2
            </h3>
          </div>
          <p className="text-xs text-[#5C5449] mt-1 max-w-3xl">
            Isolated, read-only diagnostic workbench reusing server Worker Secrets (
            <span className="font-mono">FREE_ASTRO_API_KEY</span> &amp;{' '}
            <span className="font-mono">ASTROWAY_API_KEY</span>). Never overwrites existing profiles,
            charts, Council, Companion, or Reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
              secretStatus?.configured
                ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                : 'border-[#7A3E36]/25 bg-[#7A3E36]/8 text-[#7A3E36]'
            }`}
          >
            FREE_ASTRO_API_KEY: {secretStatus?.configured ? 'Configured' : 'Unset in runtime'}
          </span>
          <span
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
              astroWaySecretStatus?.configured
                ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                : 'border-[#7A3E36]/25 bg-[#7A3E36]/8 text-[#7A3E36]'
            }`}
          >
            ASTROWAY_API_KEY: {astroWaySecretStatus?.configured ? 'Configured' : 'Unset in runtime'}
          </span>
        </div>
      </div>

      {/* Profile Selector + Configuration Controls */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3 space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Diagnostic Provider
            </label>
            <CustomSelect
              value={provider}
              onChange={(val) =>
                setProvider(val === 'astroway' ? 'astroway' : 'freeastroapi')
              }
              ariaLabel="Select diagnostic provider"
              surface="canvas"
              className="w-full"
              options={[
                {
                  value: 'freeastroapi',
                  label: 'FreeAstroAPI',
                  hint: '4-request V2/V1 bundle (1 req/s CAS)',
                },
                {
                  value: 'astroway',
                  label: 'AstroWay',
                  hint: 'Maximum 67-endpoint classical V1 suite',
                },
              ]}
            />
          </div>

          <div className="lg:col-span-4 space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Search Existing Profiles
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B8275]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void loadProfiles(searchQuery);
                  }}
                  placeholder="Name, city, or country (e.g. Chris 4)"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] pl-8 pr-3 py-2 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={loadingProfiles}
                onClick={() => void loadProfiles(searchQuery)}
                className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingProfiles ? 'animate-spin' : ''}`} />
                <span>Find</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Target Birth Profile (Read-Only)
            </label>
            <CustomSelect
              value={selectedProfileId}
              onChange={(val) => {
                setSelectedProfileId(val);
                setDstFoldDisambiguation('');
                setAmbiguousCandidates([]);
                setActiveSessionId(null);
                setRecoverableSession(null);
                setProgressStage(null);
                setError(null);
                autoHydratedSessionRef.current = null;
              }}
              ariaLabel="Select target birth profile"
              surface="canvas"
              className="w-full"
              options={
                profileDropdownOptions.length > 0
                  ? profileDropdownOptions
                  : [{ value: '', label: loadingProfiles ? 'Loading profiles...' : 'No profiles found' }]
              }
            />
          </div>
        </div>

        {selectedProfile && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5 py-2.5 font-mono text-[11px] text-[#5C5449] tabular-nums">
            <span>
              <strong className="text-[#3D3830]">Date/Time:</strong> {selectedProfile.birth_date || '—'}{' '}
              {selectedProfile.birth_time || '—'}
            </span>
            <span>
              <strong className="text-[#3D3830]">Coords:</strong>{' '}
              {typeof selectedProfile.latitude === 'number'
                ? selectedProfile.latitude.toFixed(5)
                : '—'}
              ,{' '}
              {typeof selectedProfile.longitude === 'number'
                ? selectedProfile.longitude.toFixed(5)
                : '—'}
            </span>
            <span>
              <strong className="text-[#3D3830]">Stored Offset:</strong>{' '}
              {selectedProfile.timezone_offset ?? 'null'}h
            </span>
            <span>
              <strong className="text-[#3D3830]">Chart State:</strong>{' '}
              {selectedProfile.is_activated ? 'Activated' : 'Unactivated'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              IANA Timezone Override (Optional)
            </label>
            <input
              type="text"
              value={ianaTimezoneOverride}
              onChange={(e) => {
                setIanaTimezoneOverride(e.target.value);
                setDstFoldDisambiguation('');
                setAmbiguousCandidates([]);
              }}
              placeholder="Auto-resolve (e.g. Asia/Kolkata)"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Birth Time Precision
            </label>
            <CustomSelect
              value={birthTimePrecision}
              onChange={(val) =>
                setBirthTimePrecision(
                  val as 'exact' | 'approximate' | 'sunrise_unknown' | 'unknown'
                )
              }
              ariaLabel="Birth time precision"
              surface="canvas"
              className="w-full"
              options={[
                { value: 'exact', label: 'Exact (Minutes/Seconds)' },
                { value: 'approximate', label: 'Approximate' },
                { value: 'sunrise_unknown', label: 'Sunrise Fallback' },
                { value: 'unknown', label: 'Unknown' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#5C5449]">
              Lunar Node Convention
            </label>
            <CustomSelect
              value={nodeConvention}
              onChange={(val) => setNodeConvention(val === 'true' ? 'true' : 'mean')}
              ariaLabel="Lunar node convention"
              surface="canvas"
              className="w-full"
              options={[
                { value: 'mean', label: 'Mean Node (Default)' },
                { value: 'true', label: 'True Node' },
              ]}
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] cursor-pointer">
            <input
              type="checkbox"
              checked={includeTimezoneProbe}
              onChange={(e) => setIncludeTimezoneProbe(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#4A453D]"
            />
            <span>Run Mode A vs B TZ Probe</span>
          </label>
        </div>

        {/* Explicit DST Ambiguous Fold Disambiguation Prompt */}
        {ambiguousCandidates.length > 0 && (
          <div className="rounded-2xl border border-[#B8965A]/45 bg-[#B8965A]/10 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#3D3830]">
              <AlertTriangle className="h-4 w-4 text-[#8B6B2E]" />
              <span>Ambiguous Historical DST Fold Detected — Select Occurrence</span>
            </div>
            <p className="text-xs text-[#5C5449]">
              This local birth clock occurred twice due to a DST fall-back transition. Choose the
              exact intended occurrence before re-running:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ambiguousCandidates.map((cand) => (
                <label
                  key={cand.occurrence}
                  className={`flex items-start gap-2 rounded-xl border p-3 text-xs cursor-pointer ${
                    dstFoldDisambiguation === cand.occurrence
                      ? 'border-[#4A453D] bg-[#FDFBF7]'
                      : 'border-[#3D3830]/15 bg-[#FAF7F2]'
                  }`}
                >
                  <input
                    type="radio"
                    name="v2DstFoldDisambig"
                    checked={dstFoldDisambiguation === cand.occurrence}
                    onChange={() => setDstFoldDisambiguation(cand.occurrence)}
                    className="mt-0.5 accent-[#4A453D]"
                  />
                  <div>
                    <div className="font-medium text-[#3D3830]">
                      {cand.occurrence === 'earlier_occurrence'
                        ? 'Earlier Occurrence (Pre-transition)'
                        : 'Later Occurrence (Post-transition)'}
                    </div>
                    <div className="font-mono text-[11px] text-[#5C5449] mt-0.5">
                      {cand.utcIso} · UTC{cand.offsetHours >= 0 ? `+${cand.offsetHours}` : cand.offsetHours}h ·{' '}
                      {cand.isDst ? 'DST' : 'Standard'}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        {provider === 'astroway' &&
          recoverableSession &&
          recoverableSession.remainingEligibleCount > 0 &&
          !running && (
            <div className="rounded-2xl border border-[#B8965A]/45 bg-[#B8965A]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-medium text-[#3D3830]">
                  Persisted AstroWay Session Ready to Resume ({recoverableSession.successfulCount}/
                  {recoverableSession.totalPlannedCount} acquired ·{' '}
                  {recoverableSession.queuedCount} queued · {recoverableSession.failedCount} failed)
                </div>
                <div className="font-mono text-[11px] text-[#5C5449]">
                  Session {recoverableSession.sessionId.slice(0, 12)} · Batch #
                  {recoverableSession.batchIndex} ·{' '}
                  {recoverableSession.remainingEligibleCount} remaining without repeating settled calls
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(!result ||
                  result.layerA.batchState?.sessionId !== recoverableSession.sessionId) && (
                  <button
                    type="button"
                    disabled={recoveringSession}
                    onClick={() =>
                      void recoverPersistedSession(recoverableSession.sessionId, selectedProfileId)
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                  >
                    <Database className="h-3 w-3" />
                    <span>{recoveringSession ? 'Loading...' : 'Load Saved Bundle'}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={!activeSecretConfigured || cooldownRemainingSec !== null}
                  onClick={() => void handleResumeAstroWaySession()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer disabled:opacity-45"
                >
                  <Play className="h-3 w-3" />
                  <span>Resume Acquisition ({recoverableSession.remainingEligibleCount} left)</span>
                </button>
              </div>
            </div>
          )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-[#8B8275]">
            {progressStage ||
              (provider === 'astroway'
                ? 'Priority-ordered, rate-limit-aware resumable batches (<= 8 endpoints/batch; verifies Chart, Shadbala, Kala & Mode B probes first before the remaining 67-endpoint suite).'
                : 'Executes 4 isolated endpoints (/vedic/calculate, /vedic/kp, /natal/calculate, /ephemeris/calculate).')}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(running || cooldownRemainingSec !== null) && provider === 'astroway' && (
              <button
                type="button"
                onClick={handlePauseAutoResume}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>Pause Auto-Resume</span>
              </button>
            )}

            {provider === 'astroway' &&
              (activeSessionId || recoverableSession) &&
              !running &&
              cooldownRemainingSec === null && (
                <button
                  type="button"
                  onClick={() => void handleResetAstroWaySession()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Session</span>
                </button>
              )}

            <button
              type="button"
              disabled={
                running ||
                cooldownRemainingSec !== null ||
                !selectedProfileId ||
                !activeSecretConfigured
              }
              onClick={() => void handleRunV2Diagnostic()}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 transition-colors cursor-pointer"
            >
              {cooldownRemainingSec !== null ? (
                <Clock className="h-3.5 w-3.5 animate-pulse" />
              ) : (pausedByUser || recoverableSession) &&
                provider === 'astroway' &&
                (activeSessionId || recoverableSession) &&
                ((result?.layerA.batchState?.remainingEligibleCount ??
                  recoverableSession?.remainingEligibleCount ??
                  0) > 0) ? (
                <Play className="h-3.5 w-3.5" />
              ) : (
                <FlaskConical className={`h-3.5 w-3.5 ${running ? 'animate-pulse' : ''}`} />
              )}
              <span>
                {cooldownRemainingSec !== null
                  ? `Retry-After Cooldown (${cooldownRemainingSec}s)...`
                  : running
                  ? `Running Isolated ${provider === 'astroway' ? 'AstroWay Batch' : 'V2'}...`
                  : provider === 'astroway' &&
                    (activeSessionId || recoverableSession) &&
                    ((result?.layerA.providerId === 'astroway' &&
                      (result?.layerA.batchState?.remainingEligibleCount ?? 0) > 0) ||
                      (recoverableSession?.remainingEligibleCount ?? 0) > 0)
                  ? `Resume Acquisition (${
                      result?.layerA.providerId === 'astroway'
                        ? result?.layerA.batchState?.remainingEligibleCount
                        : recoverableSession?.remainingEligibleCount
                    } left)`
                  : `Generate Isolated ${provider === 'astroway' ? 'AstroWay' : 'FreeAstroAPI'} V2 Bundle`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start gap-2">
          <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Display & Downloads */}
      {result && downloadPayloads && (
        <div className="space-y-5 border-t border-[#3D3830]/12 pt-5">
          {/* Partial or Failed Acquisition Alert */}
          {(result.layerA.acquisitionStatus !== 'complete' ||
            result.layerA.validationFailures.length > 0) && (
            <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-4 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#3D3830]">
                <AlertTriangle className="h-4 w-4 text-[#8B6B2E]" />
                <span>
                  Acquisition Status: {result.layerA.acquisitionStatus.toUpperCase()}
                  {result.layerA.batchState ? ` (${result.layerA.batchState.status.toUpperCase()})` : ''} —{' '}
                  {result.layerA.quotaAndPerformanceSummary.successfulCalls} acquired ·{' '}
                  {result.layerA.quotaAndPerformanceSummary.unexecutedCalls ?? 0} queued ·{' '}
                  {result.layerA.quotaAndPerformanceSummary.failedCalls} failed (successful responses preserved)
                </span>
              </div>
              {result.layerA.missingDatasets.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5 text-[#5C5449]">
                  {result.layerA.missingDatasets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {result.layerA.validationFailures.length > 0 && (
                <ul className="list-disc pl-5 space-y-0.5 text-[#7A3E36]">
                  {result.layerA.validationFailures.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Download Suite */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-[#3D3830]">
                  Diagnostic Export Artifacts — {result.profileSummary.name} ({result.layerA.providerLabel || result.layerA.providerId})
                </div>
                <div className="font-mono text-[11px] text-[#8B8275] mt-0.5">
                  Canonical UTC: {result.layerA.canonicalUtcIso} · JD {result.layerA.canonicalJulianDayUt} ·{' '}
                  {result.layerB.canonicalBirthInstant.timezone.ianaTimezone ||
                    `Offset ${result.layerB.canonicalBirthInstant.timezone.historicalUtcOffsetHours}h`}{' '}
                  ({result.layerB.canonicalBirthInstant.timezone.resolutionMethod})
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(
                    `${filePrefix}-complete-bundle.json`,
                    downloadPayloads.completeDiagnosticBundle
                  )
                }
                className="inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  Download Complete Diagnostic Bundle (
                  {formatKb(result.runtimeTelemetry.artifactSizesBytes.totalResponseBytes)})
                </span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(
                    `${filePrefix}-raw-api-responses.json`,
                    downloadPayloads.rawApiResponses
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>Raw API Responses JSON</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(`${filePrefix}-layer-a.json`, downloadPayloads.layerA)
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>
                  Layer A JSON ({formatKb(result.runtimeTelemetry.artifactSizesBytes.layerABytes)})
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(`${filePrefix}-layer-b.json`, downloadPayloads.layerB)
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>
                  Layer B JSON ({formatKb(result.runtimeTelemetry.artifactSizesBytes.layerBBytes)})
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(`${filePrefix}-layer-c-shell.json`, downloadPayloads.layerC)
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>
                  Layer C Shell JSON ({formatKb(result.runtimeTelemetry.artifactSizesBytes.layerCBytes)})
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(
                    `${filePrefix}-verification-provenance.json`,
                    downloadPayloads.verificationAndProvenance
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>
                  Verification &amp; Provenance JSON (
                  {formatKb(result.runtimeTelemetry.artifactSizesBytes.verificationReportBytes)})
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(
                    `${filePrefix}-consolidated-foundational-chart.json`,
                    downloadPayloads.consolidatedFoundationalChart
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>
                  Consolidated Foundational Chart + Manifest JSON
                  {result.runtimeTelemetry.artifactSizesBytes.compiledFoundationalChartBytes
                    ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.compiledFoundationalChartBytes)})`
                    : ''}
                </span>
              </button>

              {downloadPayloads.analyticalEvidenceRepository && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-analytical-evidence-repository-k01.json`,
                      downloadPayloads.analyticalEvidenceRepository
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Analytical Evidence Repository (K01) JSON
                    {result.runtimeTelemetry.artifactSizesBytes.analyticalEvidenceRepositoryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.analyticalEvidenceRepositoryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k02PlanetaryStateIntelligence && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k02-planetary-state-intelligence.json`,
                      downloadPayloads.k02PlanetaryStateIntelligence
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K02 Planetary State JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k02PlanetaryStateIntelligenceBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k02PlanetaryStateIntelligenceBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k03ContextualAuthority && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k03-contextual-authority.json`,
                      downloadPayloads.k03ContextualAuthority
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K03 Contextual Authority JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k03ContextualAuthorityBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k03ContextualAuthorityBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k04NatalIntelligenceGraph && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k04-natal-intelligence-graph.json`,
                      downloadPayloads.k04NatalIntelligenceGraph
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K04 Natal Graph (NIG) JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k04NatalIntelligenceGraphBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k04NatalIntelligenceGraphBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k04DispositorAndDependency && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k04-dispositor-dependency.json`,
                      downloadPayloads.k04DispositorAndDependency
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K04 Dispositor &amp; DCI JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k04DispositorAndDependencyBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k04DispositorAndDependencyBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.combinedK01ToK04Bundle && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k01-k04-analytical-bundle.json`,
                      downloadPayloads.combinedK01ToK04Bundle
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K01–K04 Bundle &amp; Manifest JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k01ToK04AnalyticalBundleBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k01ToK04AnalyticalBundleBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.analyticalRuleRegistry && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-analytical-rule-registry.json`,
                      downloadPayloads.analyticalRuleRegistry
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Rule Registry (K02+R04+R07) JSON
                    {result.runtimeTelemetry.artifactSizesBytes.analyticalRuleRegistryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.analyticalRuleRegistryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  triggerJsonDownload(
                    `${filePrefix}-legacy-vs-v2-comparison.json`,
                    downloadPayloads.legacyVsV2Comparison
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>
                  Legacy vs V2 Comparison JSON (
                  {formatKb(result.runtimeTelemetry.artifactSizesBytes.legacyVsV2ComparisonBytes)})
                </span>
              </button>

              {downloadPayloads.k05InteractionSummary && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k05-interaction-intelligence.json`,
                      downloadPayloads.k05InteractionSummary
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K05 Interaction Intelligence JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k05InteractionSummaryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k05InteractionSummaryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k06StructuralSummary && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k06-structural-intelligence.json`,
                      downloadPayloads.k06StructuralSummary
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K06 Structural Intelligence (NSS) JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k06StructuralSummaryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k06StructuralSummaryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k07ConflictSummary && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k07-conflict-reconciliation.json`,
                      downloadPayloads.k07ConflictSummary
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K07 Conflict &amp; Reconciliation JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k07ConflictSummaryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k07ConflictSummaryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k05ToK07FocusedSummary && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k01-k07-focused-view.json`,
                      downloadPayloads.k05ToK07FocusedSummary
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K01–K07 Focused View JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k05ToK07FocusedSummaryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k05ToK07FocusedSummaryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k05ToK07RepresentationEfficiency && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k01-k07-representation-efficiency.json`,
                      downloadPayloads.k05ToK07RepresentationEfficiency
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K01–K07 Efficiency &amp; Telemetry JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k05ToK07RepresentationEfficiencyBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k05ToK07RepresentationEfficiencyBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q01QuantitativeIntelligence && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q01-expanded-diagnostic.json`,
                      downloadPayloads.q01QuantitativeIntelligence
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q01 Expanded Bundle JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q01QuantitativeIntelligenceBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q01QuantitativeIntelligenceBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q01NormalizedCanonical && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q01-normalized-canonical.json`,
                      downloadPayloads.q01NormalizedCanonical
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q01 Normalized Canonical JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q01NormalizedCanonicalBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q01NormalizedCanonicalBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q01FocusedSummary && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q01-focused-summary.json`,
                      downloadPayloads.q01FocusedSummary
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q01 Focused Summary JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q01FocusedSummaryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q01FocusedSummaryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q01DemosAndRegistry && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q01-demos-and-registry.json`,
                      downloadPayloads.q01DemosAndRegistry
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q01 Demos &amp; Registry JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q01DemosAndRegistryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q01DemosAndRegistryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q02ExpandedForensic && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q02-expanded-forensic.json`,
                      downloadPayloads.q02ExpandedForensic
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q02 Expanded Forensic JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q02ExpandedForensicBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q02ExpandedForensicBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q02NormalizedCanonical && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q02-normalized-canonical.json`,
                      downloadPayloads.q02NormalizedCanonical
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q02 Normalized Canonical JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q02NormalizedCanonicalBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q02NormalizedCanonicalBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q02FocusedSummary && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q02-focused-summary.json`,
                      downloadPayloads.q02FocusedSummary
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q02 Focused Summary JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q02FocusedSummaryBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q02FocusedSummaryBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q03FoundationalHealth && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q03-foundational-health.json`,
                      downloadPayloads.q03FoundationalHealth
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q03 AHI Full JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q03FoundationalHealthBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q03FoundationalHealthBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q04PlanetaryAuthority && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q04-planetary-authority.json`,
                      downloadPayloads.q04PlanetaryAuthority
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q04 PAI Full JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q04PlanetaryAuthorityBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q04PlanetaryAuthorityBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q03Q04CombinedExport && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q03-q04-combined-bundle.json`,
                      downloadPayloads.q03Q04CombinedExport
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>Q03 + Q04 Combined JSON</span>
                </button>
              )}

              {downloadPayloads.q05YogaStrength && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q05-yoga-strength.json`,
                      downloadPayloads.q05YogaStrength
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q05 YSI Yoga JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q05YogaStrengthBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q05YogaStrengthBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q06DoshaStrength && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q06-dosha-strength.json`,
                      downloadPayloads.q06DoshaStrength
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q06 DSI Dosha JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q06DoshaStrengthBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q06DoshaStrengthBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q05Q06CombinedExport && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q05-q06-combined-bundle.json`,
                      downloadPayloads.q05Q06CombinedExport
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>Q05 + Q06 Combined JSON</span>
                </button>
              )}

              {downloadPayloads.q07ComparativeAndComposite && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q07-comparative-composite.json`,
                      downloadPayloads.q07ComparativeAndComposite
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q07 Comparative JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q07ComparativeBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q07ComparativeBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q08DependabilityAndScenarios && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q08-dependability-scenarios.json`,
                      downloadPayloads.q08DependabilityAndScenarios
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Q08 Dependability JSON
                    {result.runtimeTelemetry.artifactSizesBytes.q08DependabilityBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.q08DependabilityBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.q07Q08CombinedExport && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-q07-q08-diagnostic.json`,
                      downloadPayloads.q07Q08CombinedExport
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>Q07 + Q08 Diagnostic JSON</span>
                </button>
              )}

              {downloadPayloads.k08Deliverability && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k08-deliverability.json`,
                      downloadPayloads.k08Deliverability
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K08 Deliverability JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k08DeliverabilityBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k08DeliverabilityBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k09TemporalIntelligence && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-k09-temporal.json`,
                      downloadPayloads.k09TemporalIntelligence
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    K09 Temporal JSON
                    {result.runtimeTelemetry.artifactSizesBytes.k09TemporalIntelligenceBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.k09TemporalIntelligenceBytes)})`
                      : ''}
                  </span>
                </button>
              )}

              {downloadPayloads.k08K09CombinedExport && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-dev07-k08-k09-diagnostic.json`,
                      downloadPayloads.k08K09CombinedExport
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>DEV07 K08+K09 JSON</span>
                </button>
              )}

              {downloadPayloads.canonicalStrengthDiagnostics && (
                <button
                  type="button"
                  onClick={() =>
                    triggerJsonDownload(
                      `${filePrefix}-canonical-strength-diagnostics.json`,
                      downloadPayloads.canonicalStrengthDiagnostics
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Download className="h-3 w-3" />
                  <span>
                    Canonical Strength Summary JSON
                    {result.runtimeTelemetry.artifactSizesBytes.canonicalStrengthDiagnosticsBytes
                      ? ` (${formatKb(result.runtimeTelemetry.artifactSizesBytes.canonicalStrengthDiagnosticsBytes)})`
                      : ''}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Batched Execution & 7-State Classification Summary */}
          {result.layerA.batchState && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-[#3D3830]">
                  Resumable Batched Acquisition Coordinator — Batch #{result.layerA.batchState.batchIndex}
                  {result.layerA.batchState.resumedFromSession ? ' (Resumed Session)' : ''}
                </div>
                <span
                  className={`font-mono text-[11px] px-2 py-0.5 rounded-md border ${
                    result.layerA.batchState.status === 'completed'
                      ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                      : result.layerA.batchState.status === 'completed_with_restrictions'
                      ? 'border-[#B8965A]/40 bg-[#B8965A]/12 text-[#6B5120]'
                      : 'border-[#B8965A]/45 bg-[#B8965A]/12 text-[#7A3E36]'
                  }`}
                >
                  {result.layerA.batchState.status}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#EAE3D7] overflow-hidden">
                <div
                  className="h-full bg-[#4A453D] transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        ((result.layerA.batchState.totalPlannedCount -
                          result.layerA.batchState.remainingEligibleCount) /
                          Math.max(1, result.layerA.batchState.totalPlannedCount)) *
                          100
                      )
                    )}%`,
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] text-[#5C5449] tabular-nums">
                <span>
                  Settled:{' '}
                  <strong className="text-[#3D3830]">
                    {result.layerA.batchState.totalPlannedCount -
                      result.layerA.batchState.remainingEligibleCount}
                    /{result.layerA.batchState.totalPlannedCount}
                  </strong>
                </span>
                <span>
                  Executed This Batch: <strong className="text-[#3D3830]">{result.layerA.batchState.executedThisBatch}</strong>
                </span>
                <span>
                  Cooldown Wait:{' '}
                  <strong className="text-[#3D3830]">
                    {(result.layerA.batchState.totalRateLimitWindowWaitMs / 1000).toFixed(1)}s
                  </strong>
                </span>
                {result.layerA.batchState.rateLimitRemainingObserved !== null && (
                  <span>
                    Window Remaining:{' '}
                    <strong className="text-[#3D3830]">
                      {result.layerA.batchState.rateLimitRemainingObserved}
                      {result.layerA.batchState.rateLimitLimitObserved !== null
                        ? `/${result.layerA.batchState.rateLimitLimitObserved}`
                        : ''}
                    </strong>
                  </span>
                )}
              </div>

              {result.layerA.batchState.haltedReason && (
                <div className="text-[11px] font-mono text-[#5C5449]">
                  {result.layerA.batchState.haltedReason}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 font-mono text-[10px] tabular-nums">
                {(
                  [
                    ['successfully_acquired', 'Acquired', 'text-[#2D6A4F] border-[#2D6A4F]/25 bg-[#2D6A4F]/5'],
                    ['rate_limited', 'Rate Limited', 'text-[#8B6B2E] border-[#B8965A]/35 bg-[#B8965A]/10'],
                    ['runtime_execution_blocked', 'Runtime Blocked', 'text-[#7A3E36] border-[#7A3E36]/25 bg-[#7A3E36]/5'],
                    ['tier_restricted', 'Tier Restricted', 'text-[#7A3E36] border-[#B8965A]/35 bg-[#B8965A]/10'],
                    ['not_offered_by_provider', 'Not Offered', 'text-[#5C5449] border-[#3D3830]/15 bg-[#FDFBF7]'],
                    ['not_yet_tested', 'Not Yet Tested', 'text-[#8B8275] border-[#3D3830]/12 bg-[#FDFBF7]'],
                    ['mathematical_verification_failed', 'Math Failed', 'text-[#7A3E36] border-[#7A3E36]/30 bg-[#7A3E36]/8'],
                  ] as const
                ).map(([key, label, tone]) => (
                  <div key={key} className={`rounded-xl border px-2.5 py-2 ${tone}`}>
                    <div className="font-sans text-[10px] opacity-85">{label}</div>
                    <div className="text-sm font-medium mt-0.5">
                      {result.layerA.batchState?.classificationCounts?.[key] ?? 0}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Measured API & Worker Telemetry */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5">
              <div className="text-[11px] text-[#8B8275]">Measured API Requests</div>
              <div className="font-mono text-sm font-medium text-[#3D3830] mt-0.5 tabular-nums">
                {result.layerA.quotaAndPerformanceSummary.actualHttpRequestsSent} sent /{' '}
                {result.layerA.quotaAndPerformanceSummary.plannedRequestsCount} planned
              </div>
              <div className="font-mono text-[10px] text-[#8B8275] mt-0.5">
                {result.layerA.quotaAndPerformanceSummary.successfulCalls} OK ·{' '}
                {result.layerA.quotaAndPerformanceSummary.failedCalls} failed ·{' '}
                {result.layerA.quotaAndPerformanceSummary.unexecutedCalls ?? 0} queued
              </div>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5">
              <div className="text-[11px] text-[#8B8275]">Measured Timing &amp; Coordination</div>
              <div className="font-mono text-sm font-medium text-[#3D3830] mt-0.5 tabular-nums">
                {(result.runtimeTelemetry.executionDurationMs / 1000).toFixed(2)}s batch
              </div>
              <div className="font-mono text-[10px] text-[#8B8275] mt-0.5">
                HTTP {result.layerA.quotaAndPerformanceSummary.totalLatencyMs}ms · Rate wait{' '}
                {result.layerA.quotaAndPerformanceSummary.rateLimitWindowWaitMs ??
                  result.layerA.quotaAndPerformanceSummary.totalRateWaitMs}
                ms
              </div>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5">
              <div className="text-[11px] text-[#8B8275]">Payload &amp; Runtime Footprint</div>
              <div className="font-mono text-sm font-medium text-[#3D3830] mt-0.5 tabular-nums">
                {formatKb(result.layerA.quotaAndPerformanceSummary.totalPayloadBytes)} raw
              </div>
              <div className="font-mono text-[10px] text-[#8B8275] mt-0.5">
                Bundle {formatKb(result.runtimeTelemetry.artifactSizesBytes.totalResponseBytes)} ·{' '}
                {result.bundleMetadata.runtimeEnvironment}
              </div>
            </div>

            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5">
              <div className="text-[11px] text-[#8B8275]">Provider Quota &amp; Credits</div>
              <div className="font-mono text-xs font-medium text-[#3D3830] mt-0.5">
                {result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.status ===
                'measured_from_headers'
                  ? result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.creditsUsedTotal != null
                    ? `${result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.creditsUsedTotal} credits used`
                    : 'Measured from headers'
                  : 'Not provided by provider'}
              </div>
              <div className="font-mono text-[10px] text-[#8B8275] mt-0.5">
                {result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.creditsRemainingFinal != null
                  ? `Rem: ${result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.creditsRemainingFinal} · Tier restricted: ${result.layerA.quotaAndPerformanceSummary.tierRestrictedCalls ?? 0}`
                  : `Coord: ${result.layerA.quotaAndPerformanceSummary.coordinationModesObserved.join(', ')}`}
              </div>
            </div>
          </div>

          {/* Tier-Restricted Endpoints (Upgrade Evaluation) */}
          {(result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.tierRestrictedEndpoints
            ?.length ?? 0) > 0 && (
            <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/10 p-4 space-y-1.5 text-xs">
              <div className="font-medium text-[#3D3830]">
                Tier-Restricted Endpoints (Upgrade Evaluation Required)
              </div>
              <div className="font-mono text-[11px] text-[#5C5449]">
                {result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.tierRestrictedEndpoints!.join(
                  ' · '
                )}
              </div>
            </div>
          )}

          {/* Per-Endpoint Measured Call Table */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
              <Database className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>Per-Endpoint Measured HTTP Calls &amp; Quota Observation ({Object.keys(result.layerA.calls).length} calls)</span>
            </div>
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-left font-mono text-[11px] tabular-nums">
                <thead>
                  <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                    <th className="py-1.5 pr-3">Endpoint</th>
                    <th className="py-1.5 pr-3">Tier</th>
                    <th className="py-1.5 pr-3">Status &amp; Classification</th>
                    <th className="py-1.5 pr-3">Quality / Note</th>
                    <th className="py-1.5 pr-3">Attempts</th>
                    <th className="py-1.5 pr-3">HTTP Latency</th>
                    <th className="py-1.5 pr-3">Rate Wait</th>
                    <th className="py-1.5 pr-3">Coord Mode</th>
                    <th className="py-1.5">Payload</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                  {Object.values(result.layerA.calls).map((call) => {
                    const cls =
                      call.acquisitionClassification ||
                      (call.attempts === 0
                        ? 'not_yet_tested'
                        : call.ok
                        ? 'successfully_acquired'
                        : call.httpStatus === 429
                        ? 'rate_limited'
                        : call.accessRestricted
                        ? 'tier_restricted'
                        : 'runtime_execution_blocked');
                    const statusTone =
                      cls === 'successfully_acquired'
                        ? 'text-[#2D6A4F]'
                        : cls === 'not_yet_tested' || cls === 'not_offered_by_provider'
                        ? 'text-[#8B8275]'
                        : cls === 'rate_limited' || cls === 'tier_restricted'
                        ? 'text-[#8B6B2E]'
                        : 'text-[#7A3E36]';

                    return (
                      <tr key={call.id}>
                        <td className="py-1.5 pr-3">
                          <span>{call.endpoint}</span>
                          {call.category && (
                            <span className="ml-1.5 text-[10px] text-[#8B8275]">[{call.category}]</span>
                          )}
                        </td>
                        <td className="py-1.5 pr-3 text-[#8B8275]">
                          {call.priorityTier ? `T${call.priorityTier}` : '—'}
                        </td>
                        <td className={`py-1.5 pr-3 ${statusTone}`}>
                          {call.attempts === 0 ? 'QUEUED' : `HTTP ${call.httpStatus}`} · {cls}
                        </td>
                        <td className="py-1.5 pr-3 text-[10px]">
                          {call.declaredQuality ? (
                            <span
                              className={
                                call.declaredQuality === 'yellow'
                                  ? 'text-[#8B6B2E]'
                                  : 'text-[#2D6A4F]'
                              }
                            >
                              {call.declaredQuality}
                            </span>
                          ) : (
                            '—'
                          )}
                          {call.creditsUsed != null ? ` · ${call.creditsUsed}cr` : ''}
                        </td>
                        <td className="py-1.5 pr-3">{call.attempts}</td>
                        <td className="py-1.5 pr-3">{call.latencyMs}ms</td>
                        <td className="py-1.5 pr-3">{call.rateWaitMs}ms</td>
                        <td className="py-1.5 pr-3">{call.coordinationMode}</td>
                        <td className="py-1.5">{formatKb(call.payloadBytes)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-[#8B8275]">
              {result.layerA.quotaAndPerformanceSummary.quotaHeadersObserved.note}
            </p>
          </div>

          {/* Mode A vs Mode B Shadbala & Kala Subcomponents Probe Snapshot */}
          {result.layerA.timezoneEquivalenceCheck && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[#3D3830]">
                  Mode A (IANA) vs Mode B (UTC) Timezone &amp; Shadbala Invariance Probe
                </span>
                <span
                  className={`font-mono text-[11px] ${
                    result.layerA.timezoneEquivalenceCheck.status === 'verified_equivalent' ||
                    (result.layerA.timezoneEquivalenceCheck.executed &&
                      result.layerA.timezoneEquivalenceCheck.equivalent)
                      ? 'text-[#2D6A4F]'
                      : result.layerA.timezoneEquivalenceCheck.status === 'incomplete_due_to_rate_limit' ||
                        result.layerA.timezoneEquivalenceCheck.status === 'not_yet_tested'
                      ? 'text-[#8B6B2E]'
                      : 'text-[#7A3E36]'
                  }`}
                >
                  {result.layerA.timezoneEquivalenceCheck.status
                    ? result.layerA.timezoneEquivalenceCheck.status.toUpperCase()
                    : result.layerA.timezoneEquivalenceCheck.equivalent
                    ? 'INVARIANT'
                    : 'DIVERGED'}
                </span>
              </div>

              {result.layerA.timezoneEquivalenceCheck.shadbalaComparison?.available ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-mono text-[11px] tabular-nums">
                    <thead>
                      <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                        <th className="py-1.5 pr-3">Planet</th>
                        <th className="py-1.5 pr-3">Mode A (IANA)</th>
                        <th className="py-1.5 pr-3">Mode B (UTC)</th>
                        <th className="py-1.5 pr-3">Total Δ</th>
                        <th className="py-1.5 pr-3">Kala Δ</th>
                        <th className="py-1.5">Driver / Subcomponents</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                      {result.layerA.timezoneEquivalenceCheck.shadbalaComparison.perPlanet.map(
                        (row) => (
                          <tr key={row.planet}>
                            <td className="py-1.5 pr-3 font-medium">{row.planet}</td>
                            <td className="py-1.5 pr-3">{row.modeATotal.toFixed(2)}V</td>
                            <td className="py-1.5 pr-3">{row.modeBTotal.toFixed(2)}V</td>
                            <td
                              className={`py-1.5 pr-3 ${
                                Math.abs(row.totalDelta) > 0.02 ? 'text-[#7A3E36]' : 'text-[#2D6A4F]'
                              }`}
                            >
                              {row.totalDelta}V
                            </td>
                            <td className="py-1.5 pr-3">{row.componentDeltas.kala_bala}V</td>
                            <td className="py-1.5 text-[10px] text-[#5C5449]">
                              {row.suspectedKalaBalaDriver ||
                                (row.subcomponentDeltas ? 'All 6 Kala subcomponents 0.00V' : '—')}
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="font-mono text-[11px] text-[#5C5449]">
                  {result.layerA.timezoneEquivalenceCheck.notes.join(' | ')}
                </p>
              )}
            </div>
          )}

          {/* Shadbala Methodological Investigation */}
          {result.layerB.shadbalaReconciliation.data?.methodologicalInvestigation && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-medium text-[#3D3830]">
                  Shadbala Methodological Investigation (Unassigned Pending Reconciliation)
                </div>
                <span className="font-mono text-[11px] text-[#8B6B2E]">
                  {result.layerB.shadbalaReconciliation.data.authoritativeDesignation}
                </span>
              </div>
              <p className="text-[11px] text-[#5C5449]">
                {result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.referenceBasisSummary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-1">
                  <div className="font-medium text-[#3D3830]">
                    Zero Luminary Cheshta Bala Convention
                  </div>
                  <div className="font-mono text-[10px] text-[#5C5449]">
                    Provider Sun={result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.cheshtaBalaZeroLuminaries.sunProviderCheshta ?? '—'}V, Moon={result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.cheshtaBalaZeroLuminaries.moonProviderCheshta ?? '—'}V · Legacy Sun={result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.cheshtaBalaZeroLuminaries.sunLegacyLocalCheshta ?? '—'}V, Moon={result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.cheshtaBalaZeroLuminaries.moonLegacyLocalCheshta ?? '—'}V
                  </div>
                  <p className="text-[#5C5449]">
                    {result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.cheshtaBalaZeroLuminaries.conventionExplanation}
                  </p>
                </div>

                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-1">
                  <div className="font-medium text-[#3D3830]">Kala Bala 6-Field Rollup Audit</div>
                  <div className="font-mono text-[10px] text-[#5C5449]">
                    abdaMasaVaraHora combined:{' '}
                    {String(
                      result.layerB.shadbalaReconciliation.data.methodologicalInvestigation
                        .kalaBalaRollupAudit.abdaMasaVaraHoraCombined
                    )}
                  </div>
                  <ul className="list-disc pl-4 text-[#5C5449] space-y-0.5">
                    {result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.kalaBalaRollupAudit.openApiKnownCaveats.map(
                      (c) => (
                        <li key={c}>{c}</li>
                      )
                    )}
                  </ul>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-[11px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                      <th className="py-1.5 pr-3">Planet</th>
                      <th className="py-1.5 pr-3">WS vs Sripati House</th>
                      <th className="py-1.5 pr-3">Kendradi Δ</th>
                      <th className="py-1.5 pr-3">Saptavargaja Δ</th>
                      <th className="py-1.5 pr-3">BPHS Min</th>
                      <th className="py-1.5">Threshold / Pass-Fail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                    {result.layerB.shadbalaReconciliation.data.methodologicalInvestigation.sthanaDeltaDrivers.map(
                      (drv) => {
                        const rev =
                          result.layerB.shadbalaReconciliation.data?.methodologicalInvestigation?.thresholdReversals.find(
                            (r) => r.planet === drv.planet
                          );
                        return (
                          <tr key={drv.planet}>
                            <td className="py-1.5 pr-3 font-medium">{drv.planet}</td>
                            <td className="py-1.5 pr-3">
                              H{drv.wholeSignHouse} / Bh{drv.sripatiHouse}
                              {drv.placidusHouse ? ` / Pl${drv.placidusHouse}` : ''}
                            </td>
                            <td className="py-1.5 pr-3">
                              {drv.kendradiDeltaSripatiMinusWholeSign > 0 ? '+' : ''}
                              {drv.kendradiDeltaSripatiMinusWholeSign}V
                            </td>
                            <td className="py-1.5 pr-3">
                              {drv.saptavargajaDeltaPanchadhaMinusNatural > 0 ? '+' : ''}
                              {drv.saptavargajaDeltaPanchadhaMinusNatural}V
                            </td>
                            <td className="py-1.5 pr-3">{rev?.bphsRequiredRupas ?? '—'}R</td>
                            <td
                              className={`py-1.5 text-[10px] ${
                                rev?.providerVsLocalPassMismatch ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                              }`}
                            >
                              {rev?.notes || drv.explanation}
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* AstroWay Extended Classical Coverage Snapshot */}
          {result.layerB.providerExtendedDatasets && (
            <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2">
              <div className="text-xs font-medium text-[#3D3830]">
                Extended Classical Datasets Coverage ({result.layerA.providerLabel || result.layerA.providerId})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[11px]">
                {result.layerB.remainingClassicalGaps.map((gap) => (
                  <div
                    key={gap.capability}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2"
                  >
                    <div className="font-sans text-[11px] font-medium text-[#3D3830]">
                      {gap.capability}
                    </div>
                    <div
                      className={`mt-0.5 text-[10px] ${
                        gap.selectedProviderStatus === 'available_green'
                          ? 'text-[#2D6A4F]'
                          : gap.selectedProviderStatus === 'available_yellow'
                          ? 'text-[#8B6B2E]'
                          : 'text-[#7A3E36]'
                      }`}
                    >
                      Status: {gap.selectedProviderStatus || gap.freeAstroApiStatus}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5-Category Epistemic Classification */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                <ShieldCheck className="h-4 w-4 text-[#2D6A4F]" />
                <span>
                  5-Category Epistemic Classification ({result.verificationReport.passedCount} passed ·{' '}
                  {result.verificationReport.failedCount} failed · mode={result.verificationReport.mode})
                </span>
              </div>
              <span className="font-mono text-[11px] text-[#5C5449]">
                Shadbala Designation:{' '}
                <strong className="text-[#3D3830]">
                  {result.layerB.shadbalaReconciliation.data?.authoritativeDesignation ||
                    'unassigned_pending_reconciliation'}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {[
                {
                  title: '1. Provider Data Acquired',
                  tone: 'border-[#3D3830]/15 bg-[#FDFBF7]',
                  items: result.verificationReport.epistemicClassification.providerDataAcquired,
                },
                {
                  title: '2. Internal Math & Internal Solver Verified',
                  tone: 'border-[#2D6A4F]/25 bg-[#2D6A4F]/5',
                  items:
                    result.verificationReport.epistemicClassification
                      .internalMathConsistencyVerified,
                },
                {
                  title: '3. External JHora / PyJHora / SwissEph Validated',
                  tone: 'border-[#2D6A4F]/25 bg-[#2D6A4F]/5',
                  items:
                    result.verificationReport.epistemicClassification
                      .independentlyValidatedAgainstExternalReference,
                },
                {
                  title: '4. Methodology Unresolved',
                  tone: 'border-[#B8965A]/40 bg-[#B8965A]/8',
                  items: result.verificationReport.epistemicClassification.methodologyUnresolved,
                },
                {
                  title: '5. Dataset Unavailable',
                  tone: 'border-[#7A3E36]/25 bg-[#7A3E36]/5 md:col-span-2',
                  items: result.verificationReport.epistemicClassification.datasetUnavailable,
                },
              ].map((bucket) => (
                <div key={bucket.title} className={`rounded-xl border p-3 space-y-2 ${bucket.tone}`}>
                  <div className="flex items-center justify-between gap-2 font-medium text-[#3D3830]">
                    <span>{bucket.title}</span>
                    <span className="font-mono text-[11px] text-[#8B8275]">
                      {bucket.items.length}
                    </span>
                  </div>
                  {bucket.items.length === 0 ? (
                    <div className="text-[11px] text-[#8B8275]">
                      {bucket.title.startsWith('3.')
                        ? 'None (internal solver checks are in Bucket 2; external JHora/PyJHora pending)'
                        : 'None'}
                    </div>
                  ) : (
                    <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {bucket.items.map((item) => (
                        <li key={item.key} className="text-[11px] text-[#5C5449]">
                          <div className="font-medium text-[#3D3830]">{item.label}</div>
                          <div className="font-mono text-[10px] text-[#5C5449]">{item.detail}</div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Legacy vs V2 Comparison Snapshot */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-medium text-[#3D3830]">
                Legacy Profile vs Isolated V2 Comparison
              </div>
              <div className="font-mono text-[11px] text-[#5C5449]">
                {result.legacyVsV2Comparison.hasLegacyChart
                  ? `Stored provider: ${result.legacyVsV2Comparison.legacyMeta.providerLabelRecorded || result.legacyVsV2Comparison.legacyMeta.providerRecorded || 'unknown'}`
                  : 'No stored legacy chart on this profile'}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-[11px] tabular-nums">
                <thead>
                  <tr className="border-b border-[#3D3830]/12 text-[#8B8275]">
                    <th className="py-1.5 pr-3">Coordinate (Lahiri)</th>
                    <th className="py-1.5 pr-3">Legacy Stored</th>
                    <th className="py-1.5 pr-3">V2 Provider</th>
                    <th className="py-1.5 pr-3">Independent Ref</th>
                    <th className="py-1.5 pr-3">Legacy − Ref</th>
                    <th className="py-1.5">V2 − Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                  {(
                    [
                      ['Ascendant', result.legacyVsV2Comparison.primaryCoordinatesComparison.ascendant],
                      ['Sun', result.legacyVsV2Comparison.primaryCoordinatesComparison.sun],
                      ['Moon', result.legacyVsV2Comparison.primaryCoordinatesComparison.moon],
                    ] as const
                  ).map(([label, row]) => (
                    <tr key={label}>
                      <td className="py-1.5 pr-3 font-medium">{label}</td>
                      <td className="py-1.5 pr-3">{row.legacyDeg ?? '—'}°</td>
                      <td className="py-1.5 pr-3">{row.v2ProviderDeg ?? '—'}°</td>
                      <td className="py-1.5 pr-3">{row.independentRefDeg}°</td>
                      <td className="py-1.5 pr-3">{row.legacyMinusRefDeg ?? '—'}°</td>
                      <td className="py-1.5">{row.v2MinusRefDeg ?? '—'}°</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] font-mono text-[#5C5449]">
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                <div className="text-[#8B8275] font-sans">KP Cusps &amp; Bhava Chalit</div>
                <div className="text-[#3D3830] mt-1">
                  Legacy KP sign flips vs ref:{' '}
                  {
                    result.legacyVsV2Comparison.kpCuspsComparison.filter(
                      (c) => c.signFlipBetweenLegacyAndRef
                    ).length
                  }
                  /12
                </div>
                <div className="mt-0.5">
                  Chalit shifts: Legacy={result.legacyVsV2Comparison.bhavaChalitComparison.legacyShiftedCount ?? '—'}{' '}
                  · V2={result.legacyVsV2Comparison.bhavaChalitComparison.v2ProviderShiftedCount ?? '—'}{' '}
                  · Ref Sripati={result.legacyVsV2Comparison.bhavaChalitComparison.independentSripatiShiftedCount}
                </div>
              </div>

              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                <div className="text-[#8B8275] font-sans">Shadbala (Unassigned)</div>
                <div className="text-[#3D3830] mt-1">
                  Legacy Local vs API max Δ:{' '}
                  {result.legacyVsV2Comparison.shadbalaComparison.maxVirupaConflictBetweenLegacyLocalAndApi ??
                    '—'}
                  V
                </div>
                <div className="mt-0.5 truncate">
                  V2 order:{' '}
                  {result.legacyVsV2Comparison.shadbalaComparison.v2ProviderOrder.join(' > ') || '—'}
                </div>
              </div>

              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3">
                <div className="text-[#8B8275] font-sans">Completeness Delta</div>
                <div className="text-[#3D3830] mt-1">
                  Vargas: {result.legacyVsV2Comparison.datasetCompletenessComparison.legacyVargasCount} (D5:
                  {result.legacyVsV2Comparison.datasetCompletenessComparison.legacyHasD5 ? 'Y' : 'N'}) →{' '}
                  {result.legacyVsV2Comparison.datasetCompletenessComparison.v2VargasCount} (D5:
                  {result.legacyVsV2Comparison.datasetCompletenessComparison.v2HasD5 ? 'Y' : 'N'})
                </div>
                <div className="mt-0.5">
                  Prasthara: {result.legacyVsV2Comparison.datasetCompletenessComparison.v2HasPrastharaAshtakavarga ? 'Yes' : 'No'} · Ephemeris:{' '}
                  {result.legacyVsV2Comparison.datasetCompletenessComparison.v2HasEphemerisTelemetry ? 'Yes' : 'No'}
                </div>
              </div>
            </div>

            {result.legacyVsV2Comparison.legacyDefectAudit?.affected && (
              <div className="rounded-xl border border-[#7A3E36]/20 bg-[#7A3E36]/5 p-3 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-[#7A3E36]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    Legacy Defect Audit ({result.legacyVsV2Comparison.legacyDefectAudit.severity}):
                  </span>
                </div>
                <ul className="list-disc pl-5 text-[11px] text-[#5C5449] space-y-0.5">
                  {result.legacyVsV2Comparison.legacyDefectAudit.defects.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Package 05 (K05–K07) Analytical Kernel Diagnostics — Collapsed by Default */}
          {(result.k05InteractionSummary ||
            result.k06StructuralSummary ||
            result.k07ConflictSummary ||
            result.k05ToK07FocusedSummary) && (
            <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#3D3830]">
                    Package 05 (K05–K07) Analytical Intelligence Kernel Inspection
                  </div>
                  <p className="text-[11px] text-[#5C5449] mt-0.5">
                    Internal read-only diagnostic view reusing cached chart artifacts (zero extra API calls; sections collapsed by default).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#5C5449] tabular-nums">
                  <span>
                    K05:{' '}
                    <strong className="text-[#3D3830]">
                      {result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k05Ms ?? '—'}ms
                    </strong>
                  </span>
                  <span>
                    K06:{' '}
                    <strong className="text-[#3D3830]">
                      {result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k06Ms ?? '—'}ms
                    </strong>
                  </span>
                  <span>
                    K07:{' '}
                    <strong className="text-[#3D3830]">
                      {result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k07Ms ?? '—'}ms
                    </strong>
                  </span>
                  <span>
                    Total K01–K07:{' '}
                    <strong className="text-[#3D3830]">
                      {result.runtimeTelemetry.analyticalKernelStageDurationsMs?.totalPipelineMs ?? '—'}ms
                    </strong>
                  </span>
                </div>
              </div>

              {/* Compact Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono text-[11px] tabular-nums">
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                  <div className="font-sans text-[10px] text-[#8B8275]">K05 PML Entries</div>
                  <div className="text-[#3D3830] font-medium mt-0.5">
                    {result.k05InteractionSummary?.pml?.totalEntries ?? '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                  <div className="font-sans text-[10px] text-[#8B8275]">K06 Findings / Patterns</div>
                  <div className="text-[#3D3830] font-medium mt-0.5">
                    {result.k06StructuralSummary?.countsSummary?.totalFindings ?? '—'} /{' '}
                    {result.k06StructuralSummary?.countsSummary?.activeEmergentPatterns ?? '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                  <div className="font-sans text-[10px] text-[#8B8275]">K07 CIRs / RERs</div>
                  <div className="text-[#3D3830] font-medium mt-0.5">
                    {result.k07ConflictSummary?.countsSummary?.totalCirs ?? '—'} /{' '}
                    {result.k07ConflictSummary?.countsSummary?.totalRers ?? '—'}
                  </div>
                </div>
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                  <div className="font-sans text-[10px] text-[#8B8275]">Active NCS / CDG</div>
                  <div className="text-[#3D3830] font-medium mt-0.5">
                    {result.k07ConflictSummary?.natalConflictSignature?.countsSummary?.activeFingerprintsCount ?? '—'}/10 ·{' '}
                    {result.k07ConflictSummary?.countsSummary?.dependencyLinksCount ?? '—'} links
                  </div>
                </div>
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                  <div className="font-sans text-[10px] text-[#8B8275]">Efficiency (F &lt; N &lt; E)</div>
                  <div className="text-[#2D6A4F] font-medium mt-0.5">
                    {formatKb(result.k05ToK07RepresentationEfficiency?.tierSizesBytes?.focusedConsumptionBytes)} &lt;{' '}
                    {formatKb(result.k05ToK07RepresentationEfficiency?.tierSizesBytes?.normalizedCanonicalBytes)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                  <div className="font-sans text-[10px] text-[#8B8275]">Empirical Status</div>
                  <div className="text-[#7A3E36] font-medium mt-0.5">
                    {result.k07ConflictSummary?.empiricalStatus ?? 'not_validated'}
                  </div>
                </div>
              </div>

              {/* 12 Inspectable Collapsible Sections (Default Collapsed) */}
              <div className="space-y-2">
                {[
                  {
                    key: 'k05_interaction',
                    title: '1. K05 Interaction Intelligence',
                    badge: `${result.k05InteractionSummary?.focusedConsumption?.countsSummary?.configurationsEvaluated ?? 0} configs · ${result.k05InteractionSummary?.unresolvedRequirementsCount ?? 0} unresolved`,
                  },
                  {
                    key: 'k05_pml',
                    title: '2. Planetary Modification Ledger (PML)',
                    badge: `${result.k05InteractionSummary?.pml?.totalEntries ?? 0} modifications`,
                  },
                  {
                    key: 'k06_structural',
                    title: '3. K06 Structural Intelligence',
                    badge: `${result.k06StructuralSummary?.countsSummary?.totalFindings ?? 0} findings · ${result.k06StructuralSummary?.countsSummary?.collectiveCores ?? 0} cores`,
                  },
                  {
                    key: 'k06_nss',
                    title: '4. Natal Structural Signature (12-Collection NSS)',
                    badge: `${result.k06StructuralSummary?.natalStructuralSignature ? 12 : 0} collections`,
                  },
                  {
                    key: 'k07_conflict',
                    title: '5. K07 Conflict Intelligence',
                    badge: `${result.k07ConflictSummary?.countsSummary?.familiesRepresented ?? 0}/14 families · ${result.k07ConflictSummary?.countsSummary?.relationshipClassesRepresented ?? 0}/9 classes`,
                  },
                  {
                    key: 'k07_cirs',
                    title: '6. Conflict Intelligence Records (CIRs)',
                    badge: `${result.k07ConflictSummary?.cirRecords?.length ?? 0} CIRs`,
                  },
                  {
                    key: 'k07_rers',
                    title: '7. Reconciliation Execution Records (RERs)',
                    badge: `${result.k07ConflictSummary?.reconciliationExecutionRecords?.length ?? 0} RERs · ${result.k07ConflictSummary?.countsSummary?.mechanismsRepresented ?? 0}/8 RMs`,
                  },
                  {
                    key: 'k07_cdg',
                    title: '8. Conflict Dependency Graph (CDG)',
                    badge: `${result.k07ConflictSummary?.conflictDependencyGraph?.clusters?.length ?? 0} clusters · ${result.k07ConflictSummary?.conflictDependencyGraph?.links?.length ?? 0} links`,
                  },
                  {
                    key: 'k07_ncs',
                    title: '9. Natal Conflict Signature (10 NCS Fingerprints)',
                    badge: `${result.k07ConflictSummary?.natalConflictSignature?.activeFingerprintIds?.length ?? 0}/10 active`,
                  },
                  {
                    key: 'k07_stability',
                    title: '10. Sensitivity & Stability Findings (S15 + 7 Sensitivity Classes)',
                    badge: `${result.k07ConflictSummary?.conflictStabilityMatrix?.rows?.length ?? 0} stability rows`,
                  },
                  {
                    key: 'k01_k07_focused',
                    title: '11. K01–K07 Focused Consumption View',
                    badge: formatKb(result.runtimeTelemetry.artifactSizesBytes.k05ToK07FocusedSummaryBytes),
                  },
                  {
                    key: 'k05_k07_efficiency_verification',
                    title: '12. Representation Efficiency, Stage Telemetry & Verification Status',
                    badge: result.k05ToK07RepresentationEfficiency?.efficiencyInvariants?.focusedSmallerThanNormalized
                      ? 'strictly monotonic'
                      : 'verified',
                  },
                ].map((sec) => {
                  const isOpen = Boolean(expandedKernelSections[sec.key]);
                  return (
                    <div
                      key={sec.key}
                      className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleKernelSection(sec.key)}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                          )}
                          <span>{sec.title}</span>
                        </div>
                        <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                          {sec.badge}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-3">
                          {sec.key === 'k05_interaction' && result.k05InteractionSummary && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
                                <div>
                                  I01 True/False/Indet:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k05InteractionSummary.qualificationSummary?.countsByResult?.true ?? 0} /{' '}
                                    {result.k05InteractionSummary.qualificationSummary?.countsByResult?.false ?? 0} /{' '}
                                    {result.k05InteractionSummary.qualificationSummary?.countsByResult?.indeterminate ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  Cyclic SCCs:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k05InteractionSummary.cyclicDispositorSafeguards?.length ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  Neecha Bhanga Audits:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k05InteractionSummary.neechaBhangaAudit?.length ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  Blocked Strength Overrides:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k05InteractionSummary.qualificationSummary?.highStrengthOverrideAttemptsBlocked ?? 0}
                                  </strong>
                                </div>
                              </div>
                              {Array.isArray(result.k05InteractionSummary.configurationIntegritySummary) &&
                                result.k05InteractionSummary.configurationIntegritySummary.length > 0 && (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                      <thead>
                                        <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                          <th className="py-1 pr-2">Configuration</th>
                                          <th className="py-1 pr-2">Frame</th>
                                          <th className="py-1 pr-2">Qualification</th>
                                          <th className="py-1 pr-2">Purity</th>
                                          <th className="py-1">Integrity</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                        {result.k05InteractionSummary.configurationIntegritySummary.map(
                                          (cfg: any) => (
                                            <tr key={cfg.configurationEntityId}>
                                              <td className="py-1 pr-2 font-sans">{cfg.name}</td>
                                              <td className="py-1 pr-2">{cfg.chartFrame}</td>
                                              <td className="py-1 pr-2">{String(cfg.qualificationResult)}</td>
                                              <td className="py-1 pr-2">{cfg.purityStatus}</td>
                                              <td className="py-1">{cfg.integrityStatus}</td>
                                            </tr>
                                          )
                                        )}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                            </div>
                          )}

                          {sec.key === 'k05_pml' && result.k05InteractionSummary?.pml && (
                            <div className="space-y-2">
                              <div className="font-mono text-[10px] text-[#5C5449]">
                                By Mechanism:{' '}
                                {Object.entries(result.k05InteractionSummary.pml.countsByMechanism ?? {})
                                  .map(([k, v]) => `${k}=${v}`)
                                  .join(' · ') || 'none'}
                              </div>
                              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Order</th>
                                      <th className="py-1 pr-2">Mech</th>
                                      <th className="py-1 pr-2">Source → Target</th>
                                      <th className="py-1 pr-2">Property</th>
                                      <th className="py-1 pr-2">Status</th>
                                      <th className="py-1">Residual</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(result.k05InteractionSummary.pml.entries ?? []).map((entry: any) => (
                                      <tr key={entry.modificationId}>
                                        <td className="py-1 pr-2">{entry.executionOrder}</td>
                                        <td className="py-1 pr-2">{entry.mechanism}</td>
                                        <td className="py-1 pr-2">
                                          {entry.sourceEntity?.label ?? entry.sourceEntity?.entityId} →{' '}
                                          {entry.targetEntity?.label ?? entry.targetEntity?.entityId}
                                        </td>
                                        <td className="py-1 pr-2">{entry.targetProperty}</td>
                                        <td className="py-1 pr-2">{entry.executionStatus}</td>
                                        <td className="py-1">{entry.residualState?.residualStatus ?? '—'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {sec.key === 'k06_structural' && result.k06StructuralSummary && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
                                <div>
                                  Projections:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k06StructuralSummary.countsSummary?.totalProjections ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  Bottlenecks:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k06StructuralSummary.countsSummary?.bottlenecks ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  Critical Deps:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k06StructuralSummary.countsSummary?.criticalDependencies ?? 0}
                                  </strong>
                                </div>
                                <div>
                                  Active Patterns:{' '}
                                  <strong className="text-[#3D3830]">
                                    {(result.k06StructuralSummary.focusedConsumption?.activePatternIds ?? []).join(', ') || 'none'}
                                  </strong>
                                </div>
                              </div>
                              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px]">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Dimension</th>
                                      <th className="py-1 pr-2">Finding</th>
                                      <th className="py-1 pr-2">Entities</th>
                                      <th className="py-1">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(result.k06StructuralSummary.findingsSummary ?? []).slice(0, 40).map((f: any) => (
                                      <tr key={f.findingId}>
                                        <td className="py-1 pr-2">{f.structuralDimension}</td>
                                        <td className="py-1 pr-2 font-sans">{f.title}</td>
                                        <td className="py-1 pr-2">{(f.primaryEntities ?? []).slice(0, 3).join(', ')}</td>
                                        <td className="py-1">{f.executionStatus}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {sec.key === 'k06_nss' && result.k06StructuralSummary?.natalStructuralSignature && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[10px]">
                              {[
                                [
                                  '1. Dominance Profile',
                                  `${result.k06StructuralSummary.natalStructuralSignature.dominanceProfile?.length ?? 0} subjects`,
                                ],
                                [
                                  '2. Authority Distribution',
                                  `${result.k06StructuralSummary.natalStructuralSignature.authorityDistribution?.length ?? 0} scopes`,
                                ],
                                [
                                  '3. Dependency Architecture',
                                  `${result.k06StructuralSummary.natalStructuralSignature.dependencyArchitecture?.collectivePlanetaryCores?.length ?? 0} cores · DCI=${result.k06StructuralSummary.natalStructuralSignature.dependencyArchitecture?.d1DciSummary?.dci ?? '—'}`,
                                ],
                                [
                                  '4. Criticality Profile',
                                  `${result.k06StructuralSummary.natalStructuralSignature.criticalityProfile?.length ?? 0} links`,
                                ],
                                [
                                  '5. Vulnerability Profile',
                                  `${result.k06StructuralSummary.natalStructuralSignature.vulnerabilityProfile?.bottlenecks?.length ?? 0} bottlenecks · ${result.k06StructuralSummary.natalStructuralSignature.vulnerabilityProfile?.constraints?.length ?? 0} constraints`,
                                ],
                                [
                                  '6. Resilience Profile',
                                  `${result.k06StructuralSummary.natalStructuralSignature.resilienceProfile?.domainResilience?.length ?? 0} domains · ${result.k06StructuralSummary.natalStructuralSignature.resilienceProfile?.redundancyPathways?.length ?? 0} pathways`,
                                ],
                                [
                                  '7. Foundational Profile',
                                  result.k06StructuralSummary.natalStructuralSignature.foundationalProfile?.overallFoundationalPattern ?? '—',
                                ],
                                [
                                  '8. House Architecture',
                                  `${result.k06StructuralSummary.natalStructuralSignature.houseArchitecture?.houseRecords?.length ?? 0} HSR · ${result.k06StructuralSummary.natalStructuralSignature.houseArchitecture?.houseInterconnectionMatrix?.nonZeroEdgeCount ?? 0} HIM edges`,
                                ],
                                [
                                  '9. Configuration Architecture',
                                  `${result.k06StructuralSummary.natalStructuralSignature.configurationArchitecture?.qualifiedConfigs?.length ?? 0} qualified · ${result.k06StructuralSummary.natalStructuralSignature.configurationArchitecture?.excludedConfigs?.length ?? 0} excluded`,
                                ],
                                [
                                  '10. Divisional Architecture',
                                  `${result.k06StructuralSummary.natalStructuralSignature.divisionalArchitecture?.frameContrastSummaries?.length ?? 0} contrast summaries`,
                                ],
                                [
                                  '11. Domain Architecture',
                                  `${result.k06StructuralSummary.natalStructuralSignature.domainArchitecture?.overlaps?.length ?? 0} domain overlaps`,
                                ],
                                [
                                  '12. Robustness Profile',
                                  `${result.k06StructuralSummary.natalStructuralSignature.robustnessProfile?.sensitivity?.scenarios?.length ?? 0} S15 scenarios · ${result.k06StructuralSummary.natalStructuralSignature.robustnessProfile?.emergentPatterns?.filter((p: any) => p.active).length ?? 0} active patterns`,
                                ],
                              ].map(([label, detail]) => (
                                <div
                                  key={label}
                                  className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-2"
                                >
                                  <div className="font-sans font-medium text-[#3D3830]">{label}</div>
                                  <div className="text-[#5C5449] mt-0.5">{detail}</div>
                                </div>
                              ))}
                            </div>
                          )}

                          {sec.key === 'k07_conflict' && result.k07ConflictSummary && (
                            <div className="space-y-2 font-mono text-[10px]">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans font-medium text-[#3D3830]">Detection Axis</div>
                                  <div className="mt-0.5">
                                    {Object.entries(result.k07ConflictSummary.fourAxisStatusDistribution?.detection ?? {})
                                      .map(([k, v]) => `${k}:${v}`)
                                      .join(' · ')}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans font-medium text-[#3D3830]">Classification Axis</div>
                                  <div className="mt-0.5">
                                    {Object.entries(result.k07ConflictSummary.fourAxisStatusDistribution?.classification ?? {})
                                      .map(([k, v]) => `${k}:${v}`)
                                      .join(' · ')}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans font-medium text-[#3D3830]">Reconciliation Axis</div>
                                  <div className="mt-0.5">
                                    {Object.entries(result.k07ConflictSummary.fourAxisStatusDistribution?.reconciliation ?? {})
                                      .map(([k, v]) => `${k}:${v}`)
                                      .join(' · ')}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans font-medium text-[#3D3830]">Robustness Axis</div>
                                  <div className="mt-0.5">
                                    {Object.entries(result.k07ConflictSummary.fourAxisStatusDistribution?.robustness ?? {})
                                      .map(([k, v]) => `${k}:${v}`)
                                      .join(' · ')}
                                  </div>
                                </div>
                              </div>
                              <div>
                                Issue Register Findings Open:{' '}
                                <strong className="text-[#3D3830]">
                                  {(result.k07ConflictSummary.issueRegisterFindingsSummary ?? [])
                                    .map((i: any) => `${i.issueId} (${i.cirIds?.length ?? 0})`)
                                    .join(', ') || 'none'}
                                </strong>
                              </div>
                            </div>
                          )}

                          {sec.key === 'k07_cirs' && result.k07ConflictSummary?.cirRecords && (
                            <div className="overflow-x-auto max-h-64 overflow-y-auto">
                              <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                <thead>
                                  <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                    <th className="py-1 pr-2">Family</th>
                                    <th className="py-1 pr-2">Class</th>
                                    <th className="py-1 pr-2">Subjects</th>
                                    <th className="py-1 pr-2">Proposition</th>
                                    <th className="py-1 pr-2">Detection</th>
                                    <th className="py-1 pr-2">Reconciliation</th>
                                    <th className="py-1">Robustness</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                  {result.k07ConflictSummary.cirRecords.map((cir: any) => (
                                    <tr key={cir.conflictId}>
                                      <td className="py-1 pr-2">{cir.primaryConflictFamily}</td>
                                      <td className="py-1 pr-2">{cir.relationshipClass}</td>
                                      <td className="py-1 pr-2">{(cir.subjects ?? []).join(', ')}</td>
                                      <td className="py-1 pr-2 font-sans">{cir.propositionRef}</td>
                                      <td className="py-1 pr-2">{cir.detectionStatus}</td>
                                      <td className="py-1 pr-2">{cir.reconciliationStatus}</td>
                                      <td className="py-1">{cir.robustnessStatus}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {sec.key === 'k07_rers' &&
                            result.k07ConflictSummary?.reconciliationExecutionRecords && (
                              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Mechanism</th>
                                      <th className="py-1 pr-2">Outcome Kind</th>
                                      <th className="py-1 pr-2">Rule @ Ver</th>
                                      <th className="py-1 pr-2">Prereq</th>
                                      <th className="py-1 pr-2">Execution Status</th>
                                      <th className="py-1">Residual Kept</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {result.k07ConflictSummary.reconciliationExecutionRecords.map((rer: any) => (
                                      <tr key={rer.id}>
                                        <td className="py-1 pr-2">{rer.mechanismId}</td>
                                        <td className="py-1 pr-2">{rer.mechanismOutcomeKind}</td>
                                        <td className="py-1 pr-2">
                                          {(rer.applicableRuleRefs ?? [])[0]}@{rer.mechanismRuleVersion ?? '1.0.0'}
                                        </td>
                                        <td className="py-1 pr-2">{rer.prerequisiteEvaluation?.outcome ?? '—'}</td>
                                        <td className="py-1 pr-2">{rer.executionStatus}</td>
                                        <td className="py-1">
                                          {rer.residualState
                                            ? `Yes (sepComp=${String(rer.residualState.compensatingSupport?.separateFromCancellation)})`
                                            : rer.intentionalNonResolution
                                            ? 'Preserved (non-resolved)'
                                            : '—'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                          {sec.key === 'k07_cdg' && result.k07ConflictSummary?.conflictDependencyGraph && (
                            <div className="space-y-2 font-mono text-[10px]">
                              <div className="flex flex-wrap gap-3">
                                <span>
                                  Propagation Gates:{' '}
                                  <strong className="text-[#3D3830]">
                                    {(result.k07ConflictSummary.conflictDependencyGraph.propagationGatesEnforced ?? []).join(' → ')}
                                  </strong>
                                </span>
                                <span>
                                  Blocked Attempts:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k07ConflictSummary.conflictDependencyGraph.blockedPropagationAttemptsCount ?? 0}
                                  </strong>
                                </span>
                                <span>
                                  Cycles Blocked:{' '}
                                  <strong className="text-[#3D3830]">
                                    {result.k07ConflictSummary.conflictDependencyGraph.cyclesDetectedAndBlockedCount ?? 0}
                                  </strong>
                                </span>
                              </div>
                              <div>
                                Origin Counts:{' '}
                                {Object.entries(result.k07ConflictSummary.conflictDependencyGraph.countsByOrigin ?? {})
                                  .map(([k, v]) => `${k}=${v}`)
                                  .join(' · ')}
                              </div>
                            </div>
                          )}

                          {sec.key === 'k07_ncs' &&
                            result.k07ConflictSummary?.natalConflictSignature?.fingerprints && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {Object.values(
                                  result.k07ConflictSummary.natalConflictSignature.fingerprints
                                ).map((fp: any) => (
                                  <div
                                    key={fp.fingerprintId}
                                    className={`rounded-lg border px-2.5 py-2 ${
                                      fp.active
                                        ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/5'
                                        : 'border-[#3D3830]/10 bg-[#FAF7F2] opacity-75'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between font-medium text-[#3D3830]">
                                      <span>{fp.title}</span>
                                      <span className="font-mono text-[10px]">
                                        {fp.active
                                          ? `active (${fp.supportingConflictIds?.length ?? 0})`
                                          : 'inactive'}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-[#5C5449] mt-0.5">{fp.description}</div>
                                  </div>
                                ))}
                              </div>
                            )}

                          {sec.key === 'k07_stability' && result.k07ConflictSummary?.conflictStabilityMatrix && (
                            <div className="space-y-2">
                              <div className="font-mono text-[10px]">
                                Sensitivity Classes:{' '}
                                {Object.entries(
                                  result.k07ConflictSummary.conflictStabilityMatrix.countsBySensitivityClass ?? {}
                                )
                                  .map(([k, v]) => `${k}=${v}`)
                                  .join(' · ')}
                              </div>
                              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Family</th>
                                      <th className="py-1 pr-2">Proposition</th>
                                      <th className="py-1 pr-2">Base</th>
                                      <th className="py-1 pr-2">-5m</th>
                                      <th className="py-1 pr-2">+5m</th>
                                      <th className="py-1 pr-2">Alt Rule</th>
                                      <th className="py-1">Robustness</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(result.k07ConflictSummary.conflictStabilityMatrix.rows ?? []).map((row: any) => (
                                      <tr key={row.conflictId}>
                                        <td className="py-1 pr-2">{row.primaryConflictFamily}</td>
                                        <td className="py-1 pr-2 font-sans">{row.propositionRef}</td>
                                        <td className="py-1 pr-2">{row.base}</td>
                                        <td className="py-1 pr-2">{row.minus5Min}</td>
                                        <td className="py-1 pr-2">{row.plus5Min}</td>
                                        <td className="py-1 pr-2">{row.altRule}</td>
                                        <td className="py-1">{row.robustnessStatus}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          )}

                          {sec.key === 'k01_k07_focused' && result.k05ToK07FocusedSummary && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 font-mono text-[10px]">
                              <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                <div className="font-sans font-medium text-[#3D3830]">K01–K04</div>
                                <div>
                                  Natal Ev: {result.k05ToK07FocusedSummary.k01Summary?.natalEvidenceCount ?? 0} ·{' '}
                                  CEARs: {result.k05ToK07FocusedSummary.k03Summary?.cearCount ?? 0} ·{' '}
                                  D1 DCI: {result.k05ToK07FocusedSummary.k04Summary?.primaryD1Dci ?? '—'}
                                </div>
                              </div>
                              <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                <div className="font-sans font-medium text-[#3D3830]">K05 Focus</div>
                                <div>
                                  PML: {result.k05ToK07FocusedSummary.k05Focused?.countsSummary?.pmlEntries ?? 0} ·{' '}
                                  Tight Conj: {result.k05ToK07FocusedSummary.k05Focused?.tightConjunctions?.length ?? 0}
                                </div>
                              </div>
                              <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                <div className="font-sans font-medium text-[#3D3830]">K06 Focus</div>
                                <div>
                                  Patterns: {(result.k05ToK07FocusedSummary.k06Focused?.activePatternIds ?? []).join(', ') || 'none'}
                                </div>
                              </div>
                              <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                <div className="font-sans font-medium text-[#3D3830]">K07 Focus</div>
                                <div>
                                  Highlights: {result.k05ToK07FocusedSummary.k07Focused?.highlightConflicts?.length ?? 0} ·{' '}
                                  NCS: {(result.k05ToK07FocusedSummary.k07Focused?.activeNcsFingerprintIds ?? []).length}
                                </div>
                              </div>
                            </div>
                          )}

                          {sec.key === 'k05_k07_efficiency_verification' && (
                            <div className="space-y-2 font-mono text-[10px]">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans text-[#8B8275]">Focused Tier Size</div>
                                  <div className="text-[#3D3830] font-medium">
                                    {formatKb(result.k05ToK07RepresentationEfficiency?.tierSizesBytes?.focusedConsumptionBytes)}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans text-[#8B8275]">Normalized Tier Size</div>
                                  <div className="text-[#3D3830] font-medium">
                                    {formatKb(result.k05ToK07RepresentationEfficiency?.tierSizesBytes?.normalizedCanonicalBytes)}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                  <div className="font-sans text-[#8B8275]">Expanded Diagnostic Tier Size</div>
                                  <div className="text-[#3D3830] font-medium">
                                    {formatKb(result.k05ToK07RepresentationEfficiency?.tierSizesBytes?.expandedDiagnosticBytes)}
                                  </div>
                                </div>
                              </div>
                              <div>
                                Reconciliation Registry Snapshot:{' '}
                                <strong className="text-[#3D3830]">
                                  {result.k07ConflictSummary?.reconciliationRegistrySnapshot?.totalMechanisms ?? 0} mechanisms (
                                  {result.k07ConflictSummary?.reconciliationRegistrySnapshot?.registryVersion ?? '—'})
                                </strong>{' '}
                                · Pipeline:{' '}
                                <strong className="text-[#3D3830]">
                                  {result.verificationReport.analyticalKernelVerification?.k05ToK07PipelineVersion ?? '—'}
                                </strong>
                              </div>
                              <div className="text-[#5C5449]">
                                Stage Durations (ms): K01={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k01Ms ?? '—'} ·{' '}
                                K02={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k02Ms ?? '—'} ·{' '}
                                K03p1={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k03Pass1Ms ?? '—'} ·{' '}
                                K04={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k04Ms ?? '—'} ·{' '}
                                K03p2={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k03Pass2Ms ?? '—'} ·{' '}
                                K05={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k05Ms ?? '—'} ·{' '}
                                K06={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k06Ms ?? '—'} ·{' '}
                                K07={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k07Ms ?? '—'}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Q01 Common Quantitative Intelligence Framework (CQIF Spec v1.0) — 16 Collapsed-by-Default Sections */}
          {result.q01QuantitativeIntelligence && (() => {
            const q01 = result.q01QuantitativeIntelligence;
            const qip = q01.expandedDiagnostic ?? {};
            const q01Sections = [
              {
                key: 'q01_01_metadata_guarantees',
                title: '1. Q01 Metadata & Epistemic Guarantees (QI01–QI07)',
                badge: `composite=${String(qip.metadata?.compositeValue ?? null)} · ${qip.metadata?.empiricalStatus ?? 'not_validated'}`,
              },
              {
                key: 'q01_02_registry_snapshot',
                title: '2. Q01 Method & R07 Registry Snapshot (N01–N08, W01–W06, A01–A08, QS01–QS06)',
                badge: `${q01.registrySnapshot?.r07ModelIds?.length ?? 0} R07 models · ${Object.keys(q01.registrySnapshot?.phase2EvaluatorLinks ?? {}).length} links`,
              },
              {
                key: 'q01_03_index_definitions',
                title: '3. Index Definitions (Real Non-Composite + SYNTHETIC_ONLY IMDs)',
                badge: `${qip.indexDefinitions?.length ?? 0} IMDs`,
              },
              {
                key: 'q01_04_eligibility_gates',
                title: '4. G01–G10 Pre-Quantification Eligibility Audits & Violations',
                badge: `${qip.gatingAuditRecords?.length ?? 0} audits · ${qip.governanceViolations?.length ?? 0} violations`,
              },
              {
                key: 'q01_05_independence_dedup',
                title: '5. 5-Class Evidence Independence & Overlap Deduplication Audits',
                badge: `${qip.independenceAuditRecords?.length ?? 0} audits · ${q01.focusedConsumption?.realChartProofHighlight?.doubleCountingBlockedTotal ?? 0} deduped`,
              },
              {
                key: 'q01_06_k05_transitions',
                title: '6. K05 Modification-Aware Transition Audits (I05 vs I06 & Idempotency)',
                badge: `${qip.transitionAuditRecords?.length ?? 0} transitions`,
              },
              {
                key: 'q01_07_indicator_records',
                title: '7. Scale-Aligned Quantitative Indicator Records (QIR — N01–N08)',
                badge: `${qip.indicatorRecords?.length ?? 0} indicators`,
              },
              {
                key: 'q01_08_competing_channels',
                title: '8. Competing Channel Balances (S vs C via safe_competing_ratio)',
                badge: `${qip.channelBalances?.length ?? 0} balances`,
              },
              {
                key: 'q01_09_dimension_weights',
                title: '9. Dimension Aggregations (QDR — A01–A08) & Explicit Weights (W01–W06)',
                badge: `${qip.dimensionRecords?.length ?? 0} QDRs`,
              },
              {
                key: 'q01_10_completeness',
                title: '10. 8-State Measurement Completeness Profiles',
                badge: `${qip.completenessProfiles?.length ?? 0} profiles`,
              },
              {
                key: 'q01_11_dependability',
                title: '11. 7-Dimension Evidence Dependability & Uncertainty Propagation',
                badge: `${qip.dependabilityProfiles?.length ?? 0} profiles`,
              },
              {
                key: 'q01_12_sensitivity',
                title: '12. Quantitative Sensitivity Scenarios (QS01–QS06 incl. Sun 5.0R vs 6.5R)',
                badge: `${qip.sensitivityScenarios?.length ?? 0} scenarios`,
              },
              {
                key: 'q01_13_ranking_pareto',
                title: '13. 6-Mode Subject Ranking & Pareto Multi-Objective Frontiers',
                badge: `${qip.rankingResults?.length ?? 0} rankings · ${q01.realChartDemonstrations?.blockedCrossCategoryPairCount ?? 0} cross-cat blocked`,
              },
              {
                key: 'q01_14_contribution_traces',
                title: '14. Reverse Contribution Traces (QX01 Linear vs Non-Linear Counterfactual Refusal)',
                badge: `${qip.contributionTraces?.length ?? 0} traces`,
              },
              {
                key: 'q01_15_experiments',
                title: '15. 6-Mode Controlled Analytical Experiments (mutatedBaseline: false)',
                badge: `${qip.experimentRuns?.length ?? 0} runs (SYNTHETIC_ONLY demos)`,
              },
              {
                key: 'q01_16_efficiency_telemetry',
                title: '16. 3-Tier QIP UTF-8 Efficiency (Focused < Normalized < Expanded) & 12-Stage Telemetry',
                badge: q01.representationEfficiency?.orderedSizeInvariantHolds
                  ? `q01Ms=${q01.totalDurationMs ?? 0}ms · strictly ordered`
                  : `q01Ms=${q01.totalDurationMs ?? 0}ms`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q01 Quantitative Intelligence Kernel (CQIF Spec v1.0 · Non-Composite Real Proofs + Synthetic Demos)
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      12 deterministic non-circular stages downstream of K01–K07 · compositeValue=null on real charts · empiricalStatus=not_validated
                    </p>
                  </div>
                  <div className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                    {q01.pipelineVersion} · q01Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.q01Ms ?? q01.totalDurationMs ?? '—'}ms · totalWithQ01Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.totalWithQ01Ms ?? '—'}ms
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Real Composite</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(qip.metadata?.compositeValue ?? null)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">QIRs / QDRs</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {qip.indicatorRecords?.length ?? 0} / {qip.dimensionRecords?.length ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">D1 DCI / Sun Ratio</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {q01.focusedConsumption?.realChartProofHighlight?.d1DciNormalized ?? '—'} /{' '}
                      {q01.focusedConsumption?.realChartProofHighlight?.shadbalaSunRupaRatio ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Overlap Dedup / PML</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {q01.focusedConsumption?.realChartProofHighlight?.doubleCountingBlockedTotal ?? 0} /{' '}
                      {qip.transitionAuditRecords?.length ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">3-Tier Size (F &lt; N &lt; E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(q01.representationEfficiency?.focusedBytes)} &lt;{' '}
                      {formatKb(q01.representationEfficiency?.normalizedBytes)} &lt;{' '}
                      {formatKb(q01.representationEfficiency?.expandedBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Source Immutable</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(q01.sourceChartImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q01Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q01_01_metadata_guarantees' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  <div>Schema: <strong className="text-[#3D3830]">{qip.metadata?.schemaVersion}</strong></div>
                                  <div>Registry: <strong className="text-[#3D3830]">{qip.metadata?.registryVersion}</strong></div>
                                  <div>Policy Tier: <strong className="text-[#3D3830]">{qip.metadata?.usagePolicyTier}</strong></div>
                                  <div>Composite: <strong className="text-[#3D3830]">{String(qip.metadata?.compositeValue ?? null)} (auth={String(qip.metadata?.compositeAuthorized)})</strong></div>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  {Object.entries(qip.epistemicGuarantees ?? {}).map(([gk, gv]) => (
                                    <div key={gk} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1">
                                      <span className="text-[#8B8275]">{gk}:</span>{' '}
                                      <strong className="text-[#3D3830]">{String(gv)}</strong>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q01_02_registry_snapshot' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div>
                                  Normalization={q01.registrySnapshot?.normalizationCount ?? 0} · Aggregation={q01.registrySnapshot?.aggregationCount ?? 0} · Weighting={q01.registrySnapshot?.weightingCount ?? 0} · Sensitivity={q01.registrySnapshot?.sensitivityCount ?? 0} · Ranking={q01.registrySnapshot?.rankingModeCount ?? 0} · Experiments={q01.registrySnapshot?.experimentModeCount ?? 0} · Explain={q01.registrySnapshot?.explanationMethodCount ?? 0}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {(q01.registrySnapshot?.r07ModelIds ?? []).map((id: string) => (
                                    <span key={id} className="rounded border border-[#3D3830]/15 bg-[#FAF7F2] px-1.5 py-0.5 text-[#3D3830]">
                                      {id}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q01_03_index_definitions' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Index ID</th>
                                      <th className="py-1 pr-2">Origin</th>
                                      <th className="py-1 pr-2">Tier</th>
                                      <th className="py-1 pr-2">Top Agg</th>
                                      <th className="py-1">Composite Auth</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.indexDefinitions ?? []).map((idx: any) => (
                                      <tr key={idx.indexId}>
                                        <td className="py-1 pr-2">{idx.indexId}</td>
                                        <td className="py-1 pr-2">
                                          {idx.isSyntheticFixture ? 'SYNTHETIC_ONLY (unvalidated)' : 'Real Chart Proof'}
                                        </td>
                                        <td className="py-1 pr-2">{idx.usagePolicyTier}</td>
                                        <td className="py-1 pr-2">{idx.topLevelAggregationMethodId ?? 'none'}</td>
                                        <td className="py-1">{String(idx.compositeAggregationAuthorized)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_04_eligibility_gates' && (
                              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Subject</th>
                                      <th className="py-1 pr-2">Indicator</th>
                                      <th className="py-1 pr-2">Eligible</th>
                                      <th className="py-1 pr-2">State</th>
                                      <th className="py-1">Blocking Gates</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.gatingAuditRecords ?? []).map((g: any) => (
                                      <tr key={g.auditId}>
                                        <td className="py-1 pr-2">{g.entityId}</td>
                                        <td className="py-1 pr-2">{g.indicatorKey}</td>
                                        <td className="py-1 pr-2">{String(g.overallEligible)}</td>
                                        <td className="py-1 pr-2">{g.resultingMeasurementState}</td>
                                        <td className="py-1">{(g.blockingGates ?? []).join(', ') || 'none'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_05_independence_dedup' && (
                              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Subject</th>
                                      <th className="py-1 pr-2">Candidates</th>
                                      <th className="py-1 pr-2">Accepted</th>
                                      <th className="py-1 pr-2">Blocked Double-Count</th>
                                      <th className="py-1">Overlap Groups</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.independenceAuditRecords ?? []).map((a: any) => (
                                      <tr key={a.auditId}>
                                        <td className="py-1 pr-2">{a.entityId}</td>
                                        <td className="py-1 pr-2">{a.candidateEvidenceIds?.length ?? 0}</td>
                                        <td className="py-1 pr-2">{a.acceptedEvidenceIds?.length ?? 0}</td>
                                        <td className="py-1 pr-2">{a.doubleCountingBlockedCount ?? 0}</td>
                                        <td className="py-1">
                                          {(a.overlapGroups ?? []).map((g: any) => g.category).join(', ') || 'none'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_06_k05_transitions' && (
                              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Entity</th>
                                      <th className="py-1 pr-2">Property</th>
                                      <th className="py-1 pr-2">Original → Modified</th>
                                      <th className="py-1 pr-2">Separation Flag</th>
                                      <th className="py-1">Residual</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.transitionAuditRecords ?? []).slice(0, 40).map((t: any) => (
                                      <tr key={t.transitionId}>
                                        <td className="py-1 pr-2">{t.entityId}</td>
                                        <td className="py-1 pr-2">{t.targetProperty}</td>
                                        <td className="py-1 pr-2">{t.originalStatus} → {t.modifiedStatus}</td>
                                        <td className="py-1 pr-2">{t.separationFlag}</td>
                                        <td className="py-1">{t.residualStatus}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_07_indicator_records' && (
                              <div className="overflow-x-auto max-h-64 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Entity</th>
                                      <th className="py-1 pr-2">Indicator</th>
                                      <th className="py-1 pr-2">Property / Method</th>
                                      <th className="py-1 pr-2">Raw → Norm</th>
                                      <th className="py-1">State / Card</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.indicatorRecords ?? []).map((ind: any) => (
                                      <tr key={ind.indicatorId}>
                                        <td className="py-1 pr-2">{ind.entityId}</td>
                                        <td className="py-1 pr-2">{ind.indicatorKey}</td>
                                        <td className="py-1 pr-2">{ind.property} · {ind.normalizationMethodId}</td>
                                        <td className="py-1 pr-2">
                                          {String(ind.rawValue)} → {ind.normalizedValue ?? 'null'}
                                        </td>
                                        <td className="py-1">
                                          {ind.measurementState} · card={String(ind.scale?.isCardinalized)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_08_competing_channels' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Index / Entity</th>
                                      <th className="py-1 pr-2">S / C</th>
                                      <th className="py-1 pr-2">Net / Combined</th>
                                      <th className="py-1 pr-2">RelOrient / RelBal</th>
                                      <th className="py-1">High Tension</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.channelBalances ?? []).map((ch: any) => (
                                      <tr key={ch.channelBalanceId}>
                                        <td className="py-1 pr-2">{ch.indexId} · {ch.entityId}</td>
                                        <td className="py-1 pr-2">{ch.supportingSumS} / {ch.constrainingSumC}</td>
                                        <td className="py-1 pr-2">{ch.netBalance} / {ch.combinedIntensity}</td>
                                        <td className="py-1 pr-2">
                                          {ch.relativeOrientation ?? 'null'} / {ch.relativeBalance ?? 'null'}
                                        </td>
                                        <td className="py-1">{String(ch.highCoexistenceTension)}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_09_dimension_weights' && (
                              <div className="space-y-2.5">
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Index / Dim</th>
                                        <th className="py-1 pr-2">Entity</th>
                                        <th className="py-1 pr-2">Agg / Weight</th>
                                        <th className="py-1 pr-2">Scalar</th>
                                        <th className="py-1">State</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                      {(qip.dimensionRecords ?? []).map((d: any) => (
                                        <tr key={d.dimensionRecordId}>
                                          <td className="py-1 pr-2">{d.dimensionId}</td>
                                          <td className="py-1 pr-2">{d.entityId}</td>
                                          <td className="py-1 pr-2">{d.aggregationMethodId} / {d.weightingPolicyId ?? 'none'}</td>
                                          <td className="py-1 pr-2">{d.scalarValue ?? 'null (vector kept)'}</td>
                                          <td className="py-1">{d.measurementState}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                {q01.syntheticImdDemonstrations?.weightingMatrixW01ToW06 && (
                                  <div className="rounded-lg border border-[#B8965A]/30 bg-[#FAF7F2] p-2 font-mono text-[10px]">
                                    <div className="text-[#6B5120] font-medium mb-1">
                                      SYNTHETIC_ONLY W01–W06 Explicit Weighting Matrix (unvalidated demo):
                                    </div>
                                    {Object.entries(q01.syntheticImdDemonstrations.weightingMatrixW01ToW06).map(
                                      ([wid, wmap]: [string, any]) => (
                                        <div key={wid} className="text-[#3D3830]">
                                          {wid}: {Object.entries(wmap).map(([k, v]) => `${k}=${v}`).join(' · ')}
                                        </div>
                                      )
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {sec.key === 'q01_10_completeness' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Entity</th>
                                      <th className="py-1 pr-2">Measured / Denom</th>
                                      <th className="py-1 pr-2">Mandatory OK</th>
                                      <th className="py-1 pr-2">Rollup Blocked</th>
                                      <th className="py-1">Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.completenessProfiles ?? []).map((c: any) => (
                                      <tr key={c.completenessId}>
                                        <td className="py-1 pr-2">{c.entityId}</td>
                                        <td className="py-1 pr-2">{c.countsByState?.measured ?? 0}/{c.eligibleDenominator ?? c.declaredTotalCount} ({c.measuredRatio})</td>
                                        <td className="py-1 pr-2">{String(c.mandatoryPrerequisitesSatisfied)}</td>
                                        <td className="py-1 pr-2">{String(c.compositeRollupBlocked)}</td>
                                        <td className="py-1">{c.status}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_11_dependability' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Entity</th>
                                      <th className="py-1 pr-2">Ceiling</th>
                                      <th className="py-1 pr-2">Mandatory Min / Alt Best</th>
                                      <th className="py-1">Issue Taints</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.dependabilityProfiles ?? []).map((dp: any) => (
                                      <tr key={dp.dependabilityId}>
                                        <td className="py-1 pr-2">{dp.entityId}</td>
                                        <td className="py-1 pr-2">{dp.overallDependabilityCeiling}</td>
                                        <td className="py-1 pr-2">{dp.mandatoryPathMinValue ?? '—'} / {dp.alternativePathBestValue ?? '—'}</td>
                                        <td className="py-1">{(dp.issueRegisterTaints ?? []).join(', ') || 'none'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_12_sensitivity' && (
                              <div className="overflow-x-auto max-h-60 overflow-y-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Code</th>
                                      <th className="py-1 pr-2">Entity</th>
                                      <th className="py-1 pr-2">Base</th>
                                      <th className="py-1 pr-2">[Min, Max]</th>
                                      <th className="py-1 pr-2">Pass/Fail Flip</th>
                                      <th className="py-1">Class</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.sensitivityScenarios ?? []).map((sc: any) => (
                                      <tr key={sc.scenarioId}>
                                        <td className="py-1 pr-2">{sc.scenarioCode}</td>
                                        <td className="py-1 pr-2">{sc.entityId}</td>
                                        <td className="py-1 pr-2">{sc.baselineValue ?? 'null'}</td>
                                        <td className="py-1 pr-2">[{sc.minObserved ?? '—'}, {sc.maxObserved ?? '—'}]</td>
                                        <td className="py-1 pr-2">{String(sc.passFailFlipped)}</td>
                                        <td className="py-1">{sc.stabilityClass ?? '—'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_13_ranking_pareto' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px]">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Mode</th>
                                      <th className="py-1 pr-2">Ordered Groups</th>
                                      <th className="py-1 pr-2">Pareto Frontier</th>
                                      <th className="py-1">Incomparable / Blocked</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {(qip.rankingResults ?? []).map((rk: any) => (
                                      <tr key={rk.rankingId}>
                                        <td className="py-1 pr-2">{rk.modeId} ({rk.modeKey})</td>
                                        <td className="py-1 pr-2">{JSON.stringify(rk.orderedGroups)}</td>
                                        <td className="py-1 pr-2">{(rk.paretoFrontierIds ?? []).join(', ')}</td>
                                        <td className="py-1">{rk.incomparablePairs?.length ?? 0} pairs</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q01_14_contribution_traces' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                {(qip.contributionTraces ?? []).map((tr: any) => (
                                  <div key={tr.traceId} className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2 space-y-1">
                                    <div className="text-[#3D3830] font-medium">
                                      {tr.aggregationMethodId} ({tr.explanationMethodId}) · linearAttributionSupported={String(tr.linearAttributionSupported)}
                                      {tr.shareSum !== null && tr.shareSum !== undefined ? ` · sumShares=${tr.shareSum}` : ''}
                                    </div>
                                    {tr.attributionUnavailableReason && (
                                      <div className="text-[#7A3E36]">{tr.attributionUnavailableReason}</div>
                                    )}
                                    {tr.linearShares && (
                                      <div>
                                        Linear Shares: {tr.linearShares.map((s: any) => `${s.key}=${s.contributionShare}`).join(' · ')}
                                      </div>
                                    )}
                                    <div>
                                      Counterfactuals: {(tr.counterfactualAblationDeltas ?? []).map((c: any) => `${c.key}:Δ=${c.delta}`).join(' · ')}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {sec.key === 'q01_15_experiments' && (
                              <div className="space-y-2">
                                <div className="rounded border border-[#B8965A]/30 bg-[#FAF7F2] px-2.5 py-1.5 text-[10px] font-medium text-[#6B5120]">
                                  {q01.syntheticImdDemonstrations?.bannerNotice}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Mode</th>
                                        <th className="py-1 pr-2">Base → Exp</th>
                                        <th className="py-1 pr-2">Delta</th>
                                        <th className="py-1">Baseline Mutated</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                      {(qip.experimentRuns ?? []).map((ex: any) => (
                                        <tr key={ex.experimentId}>
                                          <td className="py-1 pr-2">{ex.modeId} ({ex.modeKey})</td>
                                          <td className="py-1 pr-2">{ex.baselineValue ?? 'null'} → {ex.experimentalValue ?? 'null'}</td>
                                          <td className="py-1 pr-2">{ex.delta ?? 'null'}</td>
                                          <td className="py-1">{String(ex.baselineMutated)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q01_16_efficiency_telemetry' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Focused: <strong>{formatKb(q01.representationEfficiency?.focusedBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Normalized: <strong>{formatKb(q01.representationEfficiency?.normalizedBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Expanded: <strong>{formatKb(q01.representationEfficiency?.expandedBytes)}</strong>
                                  </div>
                                </div>
                                <div>
                                  12 Stages: {(q01.stageTelemetry ?? []).map((st: any) => `S${st.stageNumber}=${st.durationMs}ms`).join(' · ')}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q02 Planetary Health Intelligence (H(p) = [C, P, O, D, V] & NCI) — 10 Collapsed-by-Default Sections */}
          {result.q02PlanetaryHealthIntelligence && (() => {
            const q02 = result.q02PlanetaryHealthIntelligence;
            const exp = q02.expandedForensic ?? {};
            const norm = q02.normalizedCanonical ?? {};
            const foc = q02.focusedConsumption ?? {};
            const classicalProfiles = exp.planetaryHealthProfiles ?? {};
            const classicalKeys = Object.keys(classicalProfiles);
            const nodalProfiles = exp.nodalConditionProfiles ?? {};
            const nodalKeys = Object.keys(nodalProfiles);
            const projections = exp.productProjections ?? {};
            const comp = exp.comparativeIntelligence ?? {};
            const expLab = exp.experimentalLaboratory ?? {};

            const q02Sections = [
              {
                key: 'q02_01_overview_and_vector',
                title: '1. 5D Vector Profiles H(p) = [C, P, O, D, V] & Planetary Health Fingerprints',
                badge: `${classicalKeys.length} planets · composite=${String(q02.canonicalCompositePhi ?? null)}`,
              },
              {
                key: 'q02_02_intrinsic_and_shadbala',
                title: '2. PH-D01 Raw & Uncapped Shadbala (BPHS 6.5R vs 5.0R), BAV, Vimshopaka & Lineage',
                badge: `Sun Issue5Flip=${String(norm.classicalPlanetsCompact?.Sun?.shadbalaBphsVsModern?.issue5FlipsPassFail ?? false)}`,
              },
              {
                key: 'q02_03_positional_operating',
                title: '3. PH-D02/D03 Positional Frames, D1/D9 Dignity, Combustion Margins, Kinematics & War',
                badge: `${classicalKeys.length} profiles · cardinalized=false`,
              },
              {
                key: 'q02_04_modifications_and_channels',
                title: '4. K05 Modification Lineage (Original → Modified → Residual) & Competing Channels (S vs C)',
                badge: `Tarjan cycles=${exp.cyclicDependencyGroups?.length ?? 0}`,
              },
              {
                key: 'q02_05_k06_k07_context',
                title: '5. K06 Structural Overlays (Read-Only) & K07 Conflict / Reconciliation Bridges',
                badge: `9 subjects linked · quarantined bugs isolated`,
              },
              {
                key: 'q02_06_nodal_intelligence',
                title: '6. Nodal Condition Intelligence (NCI: Rahu & Ketu, 7 Dimensions, G03 & Axis Dedup)',
                badge: `${nodalKeys.length} nodes · NCI composite=${String(q02.canonicalCompositeNci ?? null)}`,
              },
              {
                key: 'q02_07_dependability_dual_views',
                title: '7. Strict vs Comprehensive Dual Views, 7 Dependability Axes & QS01–QS06 Sensitivity',
                badge: `sharedEvidence=${String(exp.dualViewsAndDependability?.sharedCanonicalEvidencePreserved ?? true)}`,
              },
              {
                key: 'q02_08_comparative_rankings',
                title: '8. Comparative Rankings (Raw vs BPHS vs BAV/Vim vs QM02 vs QM05 Pareto) & QX01/QX02 Traces',
                badge: `Pareto=${norm.comparativeRankingsCompact?.paretoFrontierIds?.length ?? 0} · cross-cat blocked=${norm.comparativeRankingsCompact?.crossCategoryBlockedPairCount ?? 0}`,
              },
              {
                key: 'q02_09_experimental_lab_runner',
                title: '9. Isolated Experimental Composite Policy Lab (A01/A02/A03/A05/A08 · Zero Live API)',
                badge: `experimental=true · baselineMutated=false`,
              },
              {
                key: 'q02_10_projections_and_efficiency',
                title: '10. 14 Backend Product Projections (§63), 3-Tier UTF-8 Efficiency & 15-Stage Telemetry',
                badge: q02.representationEfficiency?.orderedSizeInvariantHolds
                  ? `q02Ms=${q02.totalDurationMs ?? 0}ms · F < N < E`
                  : `q02Ms=${q02.totalDurationMs ?? 0}ms`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q02 Planetary Health Intelligence (H(p) = [C, P, O, D, V] &amp; Nodal Condition Intelligence)
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      15 deterministic stages · 18-collection planet profiles + 13-facet nodal profiles · canonicalCompositePhi=null · empiricalStatus=not_validated
                    </p>
                  </div>
                  <div className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                    {q02.pipelineVersion} · q02Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.q02Ms ?? q02.totalDurationMs ?? '—'}ms · totalWithQ02Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.totalWithQ02Ms ?? '—'}ms
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Real PHI / NCI</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(q02.canonicalCompositePhi ?? null)} / {String(q02.canonicalCompositeNci ?? null)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Classical / Nodal</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {classicalKeys.length} / {nodalKeys.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Product Projections</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {Object.keys(projections).length} (§63)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Cross-Cat Blocked</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {norm.comparativeRankingsCompact?.crossCategoryBlockedPairCount ?? 0} pairs
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">3-Tier Size (F &lt; N &lt; E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(q02.representationEfficiency?.focusedBytes)} &lt;{' '}
                      {formatKb(q02.representationEfficiency?.normalizedBytes)} &lt;{' '}
                      {formatKb(q02.representationEfficiency?.expandedBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Source Immutable</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(q02.sourceChartImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q02Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q02_01_overview_and_vector' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Planet</th>
                                      <th className="py-1 pr-2">Composite</th>
                                      <th className="py-1 pr-2">PH-D01..D05 States</th>
                                      <th className="py-1 pr-2">Fingerprints</th>
                                      <th className="py-1">Collections</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {classicalKeys.map((planet) => {
                                      const cp = classicalProfiles[planet];
                                      const states = (foc.classicalPlanets?.[planet]?.missingDataStatus?.dimensionStates ?? {}) as Record<string, string>;
                                      return (
                                        <tr key={planet}>
                                          <td className="py-1 pr-2 font-medium">{planet}</td>
                                          <td className="py-1 pr-2">{String(cp.metadata?.canonicalCompositePhi ?? null)}</td>
                                          <td className="py-1 pr-2">
                                            {Object.entries(states).map(([k, v]) => `${k}:${v}`).join(' · ')}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {(cp.fingerprints?.classificationIds ?? []).join(', ') || 'none'}
                                          </td>
                                          <td className="py-1">{Object.keys(cp).length} collections</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q02_02_intrinsic_and_shadbala' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Planet</th>
                                      <th className="py-1 pr-2">Rupas (BPHS Min)</th>
                                      <th className="py-1 pr-2">Uncapped 6.5R / 5.0R</th>
                                      <th className="py-1 pr-2">BAV / Vimshopaka</th>
                                      <th className="py-1 pr-2">Ishta / Kashta</th>
                                      <th className="py-1">Evidence Refs</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {classicalKeys.map((planet) => {
                                      const nc = norm.classicalPlanetsCompact?.[planet];
                                      const sb = nc?.shadbalaBphsVsModern ?? {};
                                      const bv = nc?.bavAndVimshopaka ?? {};
                                      return (
                                        <tr key={planet}>
                                          <td className="py-1 pr-2 font-medium">{planet}</td>
                                          <td className="py-1 pr-2">
                                            {sb.totalRupas ?? '—'} ({sb.bphsMinRupas ?? '—'}R)
                                          </td>
                                          <td className="py-1 pr-2">
                                            {sb.bphsUncappedRatio ?? 'null'} / {sb.modernUncappedRatio ?? '—'}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {bv.bavNatalSignBindus ?? 'null'}b / {bv.vimshopakaRatio ?? 'null'} ({bv.highestVimshopakaScheme ?? '—'})
                                          </td>
                                          <td className="py-1 pr-2">
                                            {bv.ishtaPhala ?? '—'} / {bv.kashtaPhala ?? '—'}
                                          </td>
                                          <td className="py-1">{nc?.evidenceIds?.length ?? 0} IDs</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q02_03_positional_operating' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Planet</th>
                                      <th className="py-1 pr-2">D1 / Chalit / KP</th>
                                      <th className="py-1 pr-2">D1 Dignity (Non-Card)</th>
                                      <th className="py-1 pr-2">D9 Class / Vargottama</th>
                                      <th className="py-1 pr-2">Combustion (M=T-d)</th>
                                      <th className="py-1">Kinematics / War / Avastha</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {classicalKeys.map((planet) => {
                                      const nc = norm.classicalPlanetsCompact?.[planet];
                                      const pos = nc?.positionalAndDivisionalCompact ?? {};
                                      const op = nc?.operatingCompact ?? {};
                                      return (
                                        <tr key={planet}>
                                          <td className="py-1 pr-2 font-medium">{planet}</td>
                                          <td className="py-1 pr-2">
                                            {pos.d1Sign ?? '—'} H{pos.d1House ?? '?'} / C{pos.bhavaChalitHouse ?? '?'} / KP{pos.kpHouse ?? '?'}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {pos.d1DignityLabel ?? '—'} (rank={pos.d1DignityOrdinalRank ?? '—'})
                                          </td>
                                          <td className="py-1 pr-2">
                                            {pos.divisionalClassification ?? '—'} · Varg={String(pos.isVargottama)}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {op.isCombust === null ? op.combustionStatus : `${String(op.isCombust)} (M=${op.combustionMarginDeg ?? '—'}°)`}
                                          </td>
                                          <td className="py-1">
                                            ret={String(op.isRetrograde)} · war={op.grahaYuddhaRole ?? 'none'} · {op.baladiAvastha ?? '—'}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q02_04_modifications_and_channels' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Planet</th>
                                      <th className="py-1 pr-2">Transitions</th>
                                      <th className="py-1 pr-2">Separation Flags</th>
                                      <th className="py-1 pr-2">Residual Constraints</th>
                                      <th className="py-1">Competing Channels (S vs C)</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {classicalKeys.map((planet) => {
                                      const mc = norm.classicalPlanetsCompact?.[planet]?.modificationsAndChannelsCompact ?? {};
                                      const focMod = foc.classicalPlanets?.[planet]?.significantModifications ?? {};
                                      return (
                                        <tr key={planet}>
                                          <td className="py-1 pr-2 font-medium">{planet}</td>
                                          <td className="py-1 pr-2">{mc.transitionsCount ?? 0}</td>
                                          <td className="py-1 pr-2">
                                            {(focMod.separationFlags ?? []).join(', ') || 'unmodified'}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {(mc.residualConstraints ?? []).slice(0, 3).join('; ') || 'none'}
                                          </td>
                                          <td className="py-1">
                                            {mc.competingMode} · S={mc.supportingCount ?? 0} / C={mc.constrainingCount ?? 0} · tension={String(mc.highCoexistenceTension)}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q02_05_k06_k07_context' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Subject</th>
                                      <th className="py-1 pr-2">K06 Overlay Tags (Read-Only)</th>
                                      <th className="py-1 pr-2">K07 CIRs</th>
                                      <th className="py-1 pr-2">Quarantined Bugs</th>
                                      <th className="py-1">Active NCS Fingerprints</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {[...classicalKeys, ...nodalKeys].map((subj) => {
                                      const isNode = subj === 'Rahu' || subj === 'Ketu';
                                      const overlay = isNode
                                        ? nodalProfiles[subj]?.k06AndK07Context?.k06Overlay
                                        : classicalProfiles[subj]?.k06StructuralOverlay;
                                      const bridge = isNode
                                        ? nodalProfiles[subj]?.k06AndK07Context?.k07ConflictBridge
                                        : classicalProfiles[subj]?.k07ConflictBridge;
                                      return (
                                        <tr key={subj}>
                                          <td className="py-1 pr-2 font-medium">{subj}</td>
                                          <td className="py-1 pr-2">{(overlay?.activeTags ?? []).join(', ') || 'none'}</td>
                                          <td className="py-1 pr-2">{bridge?.totalLinkedCirs ?? 0}</td>
                                          <td className="py-1 pr-2">{bridge?.quarantinedComputationalIssues?.length ?? 0}</td>
                                          <td className="py-1">{(bridge?.activeNcsFingerprintsTouchingSubject ?? []).join(', ') || 'none'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q02_06_nodal_intelligence' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="rounded border border-[#3D3830]/12 bg-[#FAF7F2] p-2">
                                  Joint 180° Axis: {exp.jointNodalAxisSummary?.rahuSign ?? '—'} (H{exp.jointNodalAxisSummary?.rahuHouse ?? '?'}) ⇄ {exp.jointNodalAxisSummary?.ketuSign ?? '—'} (H{exp.jointNodalAxisSummary?.ketuHouse ?? '?'}) · Δ={exp.jointNodalAxisSummary?.angularSeparationDeg ?? '—'}° · Deduplicated Facts={exp.jointNodalAxisSummary?.deduplicatedSharedAxisFacts?.length ?? 0} · Convention={exp.jointNodalAxisSummary?.nodeCalculationConvention ?? '—'}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Node</th>
                                        <th className="py-1 pr-2">NCI / G03 Non-Fab</th>
                                        <th className="py-1 pr-2">Sign &amp; Stellar Dispositors</th>
                                        <th className="py-1 pr-2">D9 / Vargottama</th>
                                        <th className="py-1">Facets / Ceiling</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                      {nodalKeys.map((node) => {
                                        const np = nodalProfiles[node];
                                        return (
                                          <tr key={node}>
                                            <td className="py-1 pr-2 font-medium">{node}</td>
                                            <td className="py-1 pr-2">
                                              NCI={String(np.metadata?.canonicalCompositeNci ?? null)} · Shadbala/BAV fab={String(np.metadata?.shadbalaAndBavFabricated)}
                                            </td>
                                            <td className="py-1 pr-2">
                                              {np.signDispositor?.d1SignLord ?? '—'} (hops={np.signDispositor?.dispositorHops ?? '—'}) · Star={np.stellarDispositor?.kpStarLord ?? np.stellarDispositor?.nakshatraLord ?? '—'} / Sub={np.stellarDispositor?.kpSubLord ?? '—'}
                                            </td>
                                            <td className="py-1 pr-2">
                                              {np.divisional?.d9Sign ?? '—'} · Varg={String(np.divisional?.isVargottama)}
                                            </td>
                                            <td className="py-1">
                                              {Object.keys(np).length} facets · {np.metadata?.reliabilityCeiling}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q02_07_dependability_dual_views' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Planet</th>
                                      <th className="py-1 pr-2">Strict Ceiling (Ratio)</th>
                                      <th className="py-1 pr-2">Comprehensive Ceiling (Ratio)</th>
                                      <th className="py-1 pr-2">Strict vs Comp Changes</th>
                                      <th className="py-1">Sensitivity Flips (QS01–06)</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {classicalKeys.map((planet) => {
                                      const dc = norm.classicalPlanetsCompact?.[planet]?.dependabilityCompact ?? {};
                                      const dv = classicalProfiles[planet]?.dependabilityDualView ?? {};
                                      return (
                                        <tr key={planet}>
                                          <td className="py-1 pr-2 font-medium">{planet}</td>
                                          <td className="py-1 pr-2">{dc.strictCeiling} ({dc.strictMeasuredRatio})</td>
                                          <td className="py-1 pr-2">{dc.comprehensiveCeiling} ({dc.comprehensiveMeasuredRatio})</td>
                                          <td className="py-1 pr-2">
                                            {dv.strictVsComprehensiveChanges?.length ?? 0} (mag invariant={String(dv.dependabilityDoesNotMutateMagnitude)})
                                          </td>
                                          <td className="py-1">
                                            {(dc.passFailFlippedScenarios ?? []).join(', ') || 'none'} ({dc.sensitivityScenarioCount ?? 0} tested)
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q02_08_comparative_rankings' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div>
                                  Raw Shadbala QM01: {JSON.stringify(norm.comparativeRankingsCompact?.rawShadbalaOrder ?? [])}
                                </div>
                                <div>
                                  BPHS Requirement Ratio QM01: {JSON.stringify(norm.comparativeRankingsCompact?.bphsRequirementRatioOrder ?? [])}
                                </div>
                                <div>
                                  BAV Natal Bindus QM01: {JSON.stringify(norm.comparativeRankingsCompact?.bavBindusOrder ?? [])}
                                </div>
                                <div>
                                  Vimshopaka Ratio QM01: {JSON.stringify(norm.comparativeRankingsCompact?.vimshopakaRatioOrder ?? [])}
                                </div>
                                <div>
                                  QM05 Pareto Frontier: {(norm.comparativeRankingsCompact?.paretoFrontierIds ?? []).join(', ') || 'none'} · Cross-Category Blocked: {norm.comparativeRankingsCompact?.crossCategoryBlockedPairCount ?? 0} · Nodal-Only Peer Order: {JSON.stringify(norm.comparativeRankingsCompact?.nodalPeerOrder ?? [])}
                                </div>
                                <div>
                                  QX01 Linear Share Sums: {Object.entries(norm.comparativeRankingsCompact?.linearTraceShareSumsByPlanet ?? {}).map(([k, v]) => `${k}=${v}`).join(' · ')} · Mixed-Sign % Blocked={String(comp.contributionTraces?.mixedSignPercentageBlockedProbe?.percentageBreakdownBlocked ?? true)}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q02_09_experimental_lab_runner' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-[#B8965A]/35 bg-[#FAF7F2] px-3 py-2 text-[10px] text-[#6B5120] font-medium">
                                  {expLab.bannerNotice} · Synthetic [0.90, 0.80, 0.20]: A01={expLab.syntheticSensitivityDisclosure?.a01WeightedArithmeticMean} · A02={expLab.syntheticSensitivityDisclosure?.a02WeightedGeometricMean} · A03={expLab.syntheticSensitivityDisclosure?.a03LimitingFactorMinimum}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Aggregation Policy
                                    </label>
                                    <CustomSelect
                                      value={q02ExpAggMethod}
                                      onChange={(v) => setQ02ExpAggMethod(v as 'A01' | 'A02' | 'A03' | 'A05' | 'A08')}
                                      size="xs"
                                      ariaLabel="Q02 Experimental Aggregation Policy"
                                      options={[
                                        { value: 'A01', label: 'A01 Arithmetic Mean' },
                                        { value: 'A02', label: 'A02 Geometric Mean' },
                                        { value: 'A03', label: 'A03 Limiting Min' },
                                        { value: 'A05', label: 'A05 Conditional Gate' },
                                        { value: 'A08', label: 'A08 Vector (No Scalar)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Explicit Weighting
                                    </label>
                                    <CustomSelect
                                      value={q02ExpWeighting}
                                      onChange={(v) => setQ02ExpWeighting(v as 'W01' | 'W02' | 'none')}
                                      size="xs"
                                      ariaLabel="Q02 Experimental Weighting Policy"
                                      options={[
                                        { value: 'W01', label: 'W01 Explicit Uniform' },
                                        { value: 'W02', label: 'W02 Explicit Domain' },
                                        { value: 'none', label: 'None (Test Fail-Closed)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Usage Policy Tier
                                    </label>
                                    <CustomSelect
                                      value={q02ExpUsageTier}
                                      onChange={(v) => setQ02ExpUsageTier(v as 'experimental' | 'diagnostic' | 'consumer')}
                                      size="xs"
                                      ariaLabel="Q02 Experimental Usage Policy Tier"
                                      options={[
                                        { value: 'experimental', label: 'experimental (Allowed)' },
                                        { value: 'diagnostic', label: 'diagnostic (Allowed)' },
                                        { value: 'consumer', label: 'consumer (Test Block)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      View Strictness
                                    </label>
                                    <CustomSelect
                                      value={q02ExpStrictMode}
                                      onChange={(v) => setQ02ExpStrictMode(v as 'comprehensive' | 'strict')}
                                      size="xs"
                                      ariaLabel="Q02 Experimental Strictness"
                                      options={[
                                        { value: 'comprehensive', label: 'Comprehensive View' },
                                        { value: 'strict', label: 'Strict Non-Provisional' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Ordinal Dignity Rule
                                    </label>
                                    <CustomSelect
                                      value={q02ExpOrdinalMode}
                                      onChange={(v) => setQ02ExpOrdinalMode(v as 'exclude_ordinal' | 'unapproved_ordinal')}
                                      size="xs"
                                      ariaLabel="Q02 Experimental Ordinal Handling"
                                      options={[
                                        { value: 'exclude_ordinal', label: 'Exclude Ordinal Dignity' },
                                        { value: 'unapproved_ordinal', label: 'Unapproved Ordinal (Test Block)' },
                                      ]}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={runQ02ExperimentProbe}
                                    disabled={q02ExpRunning}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                                  >
                                    <FlaskConical className="h-3 w-3" />
                                    <span>
                                      {q02ExpRunning ? 'Evaluating Policy...' : 'Run Experimental Policy (Cached Bundle · 0 API Calls)'}
                                    </span>
                                  </button>
                                  {q02ExpError && (
                                    <span className="text-[11px] text-[#7A3E36]">{q02ExpError}</span>
                                  )}
                                </div>

                                {q02ExpResult && (
                                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 space-y-2 font-mono text-[10px]">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[#3D3830]">
                                      <span>
                                        Status: <strong>{q02ExpResult.evaluation?.status}</strong> · experimental={String(q02ExpResult.experimental)} · canonicalCompositePhi={String(q02ExpResult.canonicalCompositePhi)} · apiCallsMade={q02ExpResult.apiCallsMade}
                                      </span>
                                      <span>empiricalStatus={q02ExpResult.empiricalStatus}</span>
                                    </div>
                                    {q02ExpResult.evaluation?.rejectionReason ? (
                                      <div className="text-[#7A3E36]">
                                        Fail-Closed Block ({q02ExpResult.evaluation?.rejectionErrorName}): {q02ExpResult.evaluation?.rejectionReason}
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                                        {Object.entries(q02ExpResult.evaluation?.byPlanet ?? {}).map(
                                          ([pl, pv]: [string, any]) => (
                                            <div key={pl} className="rounded border border-[#3D3830]/10 bg-[#FDFBF7] px-2 py-1.5">
                                              <div className="text-[#8B8275]">{pl}</div>
                                              <div className="text-[#3D3830] font-medium">
                                                {pv.experimentalCompositeValue ?? 'null'}
                                              </div>
                                              <div className="text-[9px] text-[#5C5449]">
                                                {pv.measurementState}
                                              </div>
                                            </div>
                                          )
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}

                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Default Probe ID</th>
                                        <th className="py-1 pr-2">Agg</th>
                                        <th className="py-1 pr-2">Status</th>
                                        <th className="py-1">Sun / Moon / Saturn Experimental Probe</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                      {(norm.experimentalLabCompact?.evaluatedPolicies ?? []).map((ep: any) => (
                                        <tr key={ep.policyId}>
                                          <td className="py-1 pr-2">{ep.policyId}</td>
                                          <td className="py-1 pr-2">{ep.aggregationMethodId}</td>
                                          <td className="py-1 pr-2">{ep.status}</td>
                                          <td className="py-1">
                                            Sun={ep.planetValues?.Sun ?? 'null'} · Moon={ep.planetValues?.Moon ?? 'null'} · Saturn={ep.planetValues?.Saturn ?? 'null'}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q02_10_projections_and_efficiency' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Focused: <strong>{formatKb(q02.representationEfficiency?.focusedBytes)}</strong> ({q02.representationEfficiency?.focusedToExpandedPercent ?? '—'}% of expanded)
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Normalized: <strong>{formatKb(q02.representationEfficiency?.normalizedBytes)}</strong> ({q02.representationEfficiency?.normalizedToExpandedPercent ?? '—'}% of expanded)
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Expanded: <strong>{formatKb(q02.representationEfficiency?.expandedBytes)}</strong>
                                  </div>
                                </div>
                                <div>
                                  15 Stages: {(q02.stageTelemetry ?? []).map((st: any) => `S${st.stageNumber}=${st.durationMs}ms`).join(' · ')}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {(norm.productProjectionIndex ?? []).map((prj: any) => (
                                    <div key={prj.projectionId} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1">
                                      #{prj.projectionNumber} {prj.projectionId} ({prj.specSectionRef})
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q03 Foundational Health Intelligence (AHI: A = [P, L, H, R, N, D, V, S]) */}
          {result.q03FoundationalHealth && (() => {
            const q03 = result.q03FoundationalHealth;
            const activeNorm =
              q03ViewMode === 'strict'
                ? q03.strictView ?? q03.normalizedCanonical ?? {}
                : q03.comprehensiveView ?? q03.normalizedCanonical ?? {};
            const exp = q03.expandedForensic ?? {};
            const fsp = exp.foundationalStructuralProfile ?? {};
            const foc = q03.focusedConsumption ?? {};
            const dimVec = activeNorm.dimensionVector ?? {};
            const projections = exp.backendProjections ?? {};
            const byteSizes = q03.threeTierByteSizes ?? {};
            const activeFps: string[] = fsp.foundationalFingerprints?.activePropositionIds ?? [];
            const indeterminateFps: string[] =
              fsp.foundationalFingerprints?.indeterminatePropositionIds ?? [];
            const expEvals: any[] =
              fsp.compositeAhiAndReleaseEligibility?.experimentalEvaluations ?? [];

            const q03Sections = [
              {
                key: 'q03_01_vector_and_fingerprints',
                title: '1. 8D Foundational Health Vector A = [P, L, H, R, N, D, V, S] & 13+1 Fingerprints',
                badge: `mode=${q03ViewMode} · active=${activeFps.length} · canonicalCompositeAhi=null`,
              },
              {
                key: 'q03_02_boundary_lagnesh_h1',
                title: '2. AH-D01..D04 Positional Margin (d−u), Lagnesh Q02 Ref, H1 Bhavabala & Alignment',
                badge: `Lagnesh=${fsp.lagneshIdentityAndHealthRefs?.lagneshPlanet ?? '—'} · D1=${fsp.ascendantPositionalCondition?.astronomicalCoordinates?.sign ?? '—'}`,
              },
              {
                key: 'q03_03_networks_frames_d9_resilience',
                title: '3. AH-D05..D08 Kendra/Trikona Networks, Collective Cores, D1/D9, Resilience & Chandra/Surya',
                badge: `cores=${fsp.dependencyArchitecture?.collectiveDispositorCores?.length ?? 0} · D1=D9? ${(fsp.divisionalFoundation?.d1D9CorrespondenceClassifications ?? [])[0] ?? '—'}`,
              },
              {
                key: 'q03_04_experimental_ahi_lab',
                title: '4. Q03 Experimental AHI Sandbox Runner (Unapproved Models A01/A02/A03/A05/A08)',
                badge: 'EXPERIMENTAL / UNAPPROVED · canonicalCompositeAhi=null',
              },
              {
                key: 'q03_05_projections_and_efficiency',
                title: '5. 15 Q03 Projections (§62), 3-Tier UTF-8 Efficiency & §141 Contextual Citations',
                badge: q03.invariantPassed
                  ? `${Object.keys(projections).length} projections · F <= N <= E`
                  : `${Object.keys(projections).length} projections`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q03 Ascendant Health &amp; Foundational Structural Intelligence (AHI = [P, L, H, R, N, D, V, S])
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      18 logical §61 collections · 15 projections (§62) · canonicalCompositeAhi=null · empiricalStatus=not_validated
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[10px] font-medium">
                      <button
                        type="button"
                        onClick={() => setQ03ViewMode('comprehensive')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q03ViewMode === 'comprehensive'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Comprehensive
                      </button>
                      <button
                        type="button"
                        onClick={() => setQ03ViewMode('strict')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q03ViewMode === 'strict'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Strict
                      </button>
                    </div>
                    <span className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                      {q03.pipelineVersion} · q03Q04Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.q03Q04Ms ?? '—'}ms
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Canonical AHI</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(q03.canonicalCompositeAhi ?? null)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Ascendant / Lagnesh</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {foc.ascendantSign ?? '—'} / {foc.lagneshPlanet ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Active Fingerprints</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {activeFps.length} active ({indeterminateFps.length} indet)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Dependability ({q03ViewMode})</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {activeNorm.dependability?.overallDependabilityCeiling ?? '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">3-Tier Size (F &lt;= N &lt;= E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(byteSizes.focusedConsumptionBytes)} &lt;{' '}
                      {formatKb(byteSizes.normalizedCanonicalBytes)} &lt;{' '}
                      {formatKb(byteSizes.expandedForensicBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Source Immutable</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(q03.sourceChartImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q03Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q03_01_vector_and_fingerprints' && (
                              <div className="space-y-2.5">
                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 font-mono text-[10px] tabular-nums">
                                  {Object.entries(dimVec).map(([sym, entry]: [string, any]) => (
                                    <div key={sym} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                      <div className="text-[#8B8275]">
                                        {sym} ({entry.dimensionId})
                                      </div>
                                      <div className="text-[#3D3830] font-medium mt-0.5">
                                        {entry.scalarValue !== null && entry.scalarValue !== undefined
                                          ? entry.scalarValue
                                          : 'null'}
                                      </div>
                                      <div className="text-[9px] text-[#5C5449]">
                                        {entry.measurementState} · {entry.trustCeiling}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                                <div className="font-mono text-[10px] space-y-1">
                                  <div>
                                    Active Fingerprints ({activeFps.length}):{' '}
                                    {activeFps.join(', ') || 'none'}
                                  </div>
                                  <div>
                                    Indeterminate Fingerprints ({indeterminateFps.length}):{' '}
                                    {indeterminateFps.join(', ') || 'none'}
                                  </div>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q03_02_boundary_lagnesh_h1' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div>
                                  AH-D01 Ascendant: {fsp.ascendantPositionalCondition?.astronomicalCoordinates?.sign ?? '—'}{' '}
                                  {fsp.ascendantPositionalCondition?.astronomicalCoordinates?.exactLongitudeDeg ?? '—'}° ·{' '}
                                  Nakshatra={fsp.ascendantPositionalCondition?.astronomicalCoordinates?.nakshatra ?? '—'}{' '}
                                  Pada {fsp.ascendantPositionalCondition?.astronomicalCoordinates?.pada ?? '—'} ·{' '}
                                  Gandanta={String(fsp.ascendantPositionalCondition?.fourAspectClassification?.gandanta?.isGandanta ?? false)} ·{' '}
                                  SignMargin={fsp.ascendantPositionalCondition?.boundaryDistances?.nearestSignBoundaryDeg ?? '—'}°
                                </div>
                                <div>
                                  AH-D02 Lagnesh: {fsp.lagneshIdentityAndHealthRefs?.lagneshPlanet ?? '—'} ·{' '}
                                  Q02 View Composite={String(fsp.lagneshIdentityAndHealthRefs?.q02LagneshProfileRef?.canonicalCompositePhi ?? null)} ·{' '}
                                  Trust={fsp.lagneshIdentityAndHealthRefs?.trustCeiling ?? '—'}
                                </div>
                                <div>
                                  AH-D03 First House: Sripati Madhya={fsp.firstHouseStructuralCondition?.frameSeparation?.sripatiHouse1Range?.madhyaDeg ?? '—'}° ·{' '}
                                  Bhavabala Source={fsp.firstHouseStructuralCondition?.bhavabala?.source ?? '—'} ·{' '}
                                  Occupants={fsp.firstHouseStructuralCondition?.occupants?.length ?? 0} ·{' '}
                                  Aspects={fsp.firstHouseStructuralCondition?.aspects?.length ?? 0} ·{' '}
                                  SAV={fsp.firstHouseStructuralCondition?.ashtakavarga?.savBindus ?? 'null'}
                                </div>
                                <div>
                                  AH-D04 Asc–Lagnesh Alignment: Active Pathways={fsp.ascendantLagneshAlignment?.alignmentPathways?.length ?? 0} ·{' '}
                                  H1 WholeSign={String(fsp.ascendantLagneshAlignment?.lagneshOccupiesFirstHouseWholeSign)} ·{' '}
                                  Parivartana={String(fsp.ascendantLagneshAlignment?.parivartanaExchangeDetected)}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q03_03_networks_frames_d9_resilience' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div>
                                  AH-D05 Networks: Kendra={[...(fsp.kendraNetwork ?? [])].map((n: any) => `H${n.houseNumber}:${n.lord ?? '?'}`).join(', ')} | Trikona={[...(fsp.trikonaNetwork ?? [])].map((n: any) => `H${n.houseNumber}:${n.lord ?? '?'}`).join(', ')}
                                </div>
                                <div>
                                  AH-D06 Dependency DCI={fsp.dependencyArchitecture?.concentrationMeasurement?.dciHerfindahl ?? 'null'} · Collective Cores={fsp.dependencyArchitecture?.collectiveDispositorCores?.length ?? 0}
                                </div>
                                <div>
                                  AH-D07 D9 Foundation: Classes={(fsp.divisionalFoundation?.d1D9CorrespondenceClassifications ?? []).join(', ') || 'none'} · D9 Lagna={fsp.divisionalFoundation?.fiveSubjects?.d9Ascendant?.sign ?? '—'} · Vargottama={String(fsp.divisionalFoundation?.fiveSubjects?.d9Ascendant?.vargottama)}
                                </div>
                                <div>
                                  AH-D08 Resilience: SupportGroups={fsp.resilienceAndAlternativePathways?.independentSupportGroupsCount ?? 0} · Counterfactuals={fsp.resilienceAndAlternativePathways?.counterfactualExperiments?.length ?? 0} · ChandraSign={fsp.moonReferenceFoundation?.moonSign ?? '—'} · SuryaSign={fsp.sunReferenceFoundation?.sunSign ?? '—'}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q03_04_experimental_ahi_lab' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-[#B8965A]/45 bg-[#B8965A]/10 px-3 py-2 text-[10px] text-[#6B5120] font-medium">
                                  EXPERIMENTAL / UNAPPROVED SANDBOX: Candidate AHI composite weights are uncalibrated and blocked from production use. canonicalCompositeAhi remains strictly null; empiricalStatus=not_validated.
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Aggregation Method
                                    </label>
                                    <CustomSelect
                                      value={q03ExpAggMethod}
                                      onChange={(v) => setQ03ExpAggMethod(v as 'A01' | 'A02' | 'A03' | 'A05' | 'A08')}
                                      size="xs"
                                      ariaLabel="Q03 Experimental Aggregation Method"
                                      options={[
                                        { value: 'A01', label: 'A01 Weighted Mean' },
                                        { value: 'A02', label: 'A02 Geometric Mean' },
                                        { value: 'A03', label: 'A03 Limiting Min' },
                                        { value: 'A05', label: 'A05 Conditional Gate' },
                                        { value: 'A08', label: 'A08 Vector (No Scalar)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Explicit Weighting
                                    </label>
                                    <CustomSelect
                                      value={q03ExpWeightsMode}
                                      onChange={(v) => setQ03ExpWeightsMode(v as 'uniform' | 'none')}
                                      size="xs"
                                      ariaLabel="Q03 Experimental Weighting Mode"
                                      options={[
                                        { value: 'uniform', label: 'Uniform 0.125 (Explicit)' },
                                        { value: 'none', label: 'None (Test Fail-Closed)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Usage Policy Tier
                                    </label>
                                    <CustomSelect
                                      value={q03ExpUsageTier}
                                      onChange={(v) => setQ03ExpUsageTier(v as 'experimental' | 'diagnostic' | 'consumer')}
                                      size="xs"
                                      ariaLabel="Q03 Experimental Usage Policy Tier"
                                      options={[
                                        { value: 'experimental', label: 'experimental (Allowed)' },
                                        { value: 'diagnostic', label: 'diagnostic (Allowed)' },
                                        { value: 'consumer', label: 'consumer (Test Block)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      View Strictness
                                    </label>
                                    <CustomSelect
                                      value={q03ExpStrictMode}
                                      onChange={(v) => setQ03ExpStrictMode(v as 'comprehensive' | 'strict')}
                                      size="xs"
                                      ariaLabel="Q03 Experimental Strictness"
                                      options={[
                                        { value: 'comprehensive', label: 'Comprehensive View' },
                                        { value: 'strict', label: 'Strict Non-Provisional' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Uncertainty u (deg)
                                    </label>
                                    <CustomSelect
                                      value={q03ExpEnvelopeDeg}
                                      onChange={(v) => setQ03ExpEnvelopeDeg(v as '0.1' | '0.5' | '1.0')}
                                      size="xs"
                                      ariaLabel="Q03 Angular Uncertainty Envelope"
                                      options={[
                                        { value: '0.1', label: 'u = 0.1°' },
                                        { value: '0.5', label: 'u = 0.5°' },
                                        { value: '1.0', label: 'u = 1.0°' },
                                      ]}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={runQ03ExperimentProbe}
                                    disabled={q03ExpRunning}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                                  >
                                    <FlaskConical className="h-3 w-3" />
                                    <span>
                                      {q03ExpRunning ? 'Evaluating Q03 Sandbox...' : 'Run Q03 Experimental AHI Probe (0 Live API Calls)'}
                                    </span>
                                  </button>
                                  {q03ExpError && (
                                    <span className="text-[11px] text-[#7A3E36]">{q03ExpError}</span>
                                  )}
                                </div>

                                {q03ExpResult && (
                                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 space-y-1.5 font-mono text-[10px]">
                                    <div className="text-[#3D3830]">
                                      canonicalCompositeAhi={String(q03ExpResult.canonicalCompositeAhi)} · authorizedForProduction={String(q03ExpResult.authorizedForProduction)} · apiCallsMade={q03ExpResult.apiCallsMade} · empiricalStatus={q03ExpResult.empiricalStatus}
                                    </div>
                                    {q03ExpResult.blockedReason && (
                                      <div className="text-[#7A3E36]">{q03ExpResult.blockedReason}</div>
                                    )}
                                    {(q03ExpResult.experimentalEvaluations ?? []).map((ev: any) => (
                                      <div key={ev.experimentRunId} className="rounded border border-[#3D3830]/10 bg-[#FDFBF7] px-2.5 py-1.5 text-[#3D3830]">
                                        {ev.experimentRunId} · experimentalValue={ev.experimentalCompositeValue ?? 'null'} · canonicalCompositeAhi={String(ev.canonicalCompositeAhi)} · blockedReason={ev.blockedReason ?? 'none'}
                                      </div>
                                    ))}
                                  </div>
                                )}

                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Baseline Sandbox Model</th>
                                        <th className="py-1 pr-2">Agg</th>
                                        <th className="py-1 pr-2">Experimental Value</th>
                                        <th className="py-1 pr-2">Canonical AHI</th>
                                        <th className="py-1">Blocked / Guard Note</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                      {expEvals.map((ev: any) => (
                                        <tr key={ev.experimentRunId}>
                                          <td className="py-1 pr-2">{ev.request?.experimentModelId}</td>
                                          <td className="py-1 pr-2">{ev.request?.aggregationMethodId}</td>
                                          <td className="py-1 pr-2">{ev.experimentalCompositeValue ?? 'null'}</td>
                                          <td className="py-1 pr-2">{String(ev.canonicalCompositeAhi)}</td>
                                          <td className="py-1">{ev.blockedReason ?? 'Experimental only (not_validated)'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q03_05_projections_and_efficiency' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Focused: <strong>{formatKb(byteSizes.focusedConsumptionBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Normalized: <strong>{formatKb(byteSizes.normalizedCanonicalBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Expanded: <strong>{formatKb(byteSizes.expandedForensicBytes)}</strong>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                                  {Object.values(projections).map((prj: any) => (
                                    <div key={prj.projectionId} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1">
                                      {prj.projectionId} · ev={prj.sourceEvidenceIds?.length ?? 0}
                                    </div>
                                  ))}
                                </div>
                                <div>
                                  §141 Contextual Chart Citations Ready: {String(q03.contextualChartReferences?.readyForConversationalGrounding === true)} · Total Citations={Object.keys(q03.contextualChartReferences?.referencesByDimension ?? {}).length} · EvidenceIDs={q03.contextualChartReferences?.allEvidenceIds?.length ?? 0}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q04 Planetary Authority Intelligence (P(p) = [G, F, I, D, R, C, V, H, K, X]) */}
          {result.q04PlanetaryAuthority && (() => {
            const q04 = result.q04PlanetaryAuthority;
            const activeNorm =
              q04ViewMode === 'strict'
                ? q04.strictView ?? q04.normalizedCanonical ?? {}
                : q04.comprehensiveView ?? q04.normalizedCanonical ?? {};
            const exp = q04.expandedForensic ?? {};
            const profiles = exp.planetaryAuthorityProfiles ?? {};
            const subjectKeys = Object.keys(profiles);
            const vectorsBySubject = activeNorm.vectorsBySubject ?? {};
            const authDist = activeNorm.authorityDistribution ?? exp.authorityDistribution ?? {};
            const byUniverse = authDist.byUniverse ?? {};
            const matrixRows =
              activeNorm.healthAuthorityComparison?.rowsBySubject ??
              exp.healthAuthorityComparison?.rowsBySubject ??
              {};
            const projections = exp.backendProjections ?? {};
            const byteSizes = q04.threeTierByteSizes ?? {};
            const sharedMeta = result.q03Q04SharedMetadata ?? {};

            const q04Sections = [
              {
                key: 'q04_01_vectors_and_fingerprints',
                title: '1. 9-Planet 10D Authority Vectors P(p) = [G, F, I, D, R, C, V, H, K, X] & Fingerprints',
                badge: `mode=${q04ViewMode} · ${subjectKeys.length} subjects · Ascendant excluded`,
              },
              {
                key: 'q04_02_aci_distribution',
                title: '2. Chart Authority Distribution Dashboard (ACI = Σ pᵢ² across 8 Universes)',
                badge: `${Object.keys(byUniverse).length} universes · null labeled Undefined Universe`,
              },
              {
                key: 'q04_03_health_authority_matrix',
                title: '3. Health (Q02 PHI) × Authority (Q04 PAI) Comparison Matrix',
                badge: 'Non-scalar · K08 deliverability deferred · PHI=null / PAI=null',
              },
              {
                key: 'q04_04_centrality_criticality_registers',
                title: '4. Hub Centrality (PA-D08), Criticality Counterfactuals (PA-D09), Rankings & Registers',
                badge: `rankings=${exp.compatibleRankings?.length ?? 0} · nonCircular=${String(sharedMeta.nonCircularityVerified ?? true)}`,
              },
              {
                key: 'q04_05_experimental_pai_lab',
                title: '5. Q04 Experimental PAI Sandbox Runner (Unapproved Models A01/A02/A03/A05/A08)',
                badge: 'EXPERIMENTAL / UNAPPROVED · canonicalCompositePai=null',
              },
              {
                key: 'q04_06_projections_and_efficiency',
                title: '6. 17 Q04 Projections (§128), 3-Tier UTF-8 Efficiency & §141 Contextual Citations',
                badge: q04.invariantPassed
                  ? `${Object.keys(projections).length} projections · F <= N <= E`
                  : `${Object.keys(projections).length} projections`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q04 Planetary Authority &amp; Influence Intelligence (P(p) = [G, F, I, D, R, C, V, H, K, X])
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      9 planetary subjects (Ascendant excluded, PAL20 nodal guard) · 22 §126 collections · 17 projections (§128) · canonicalCompositePai=null · empiricalStatus=not_validated
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[10px] font-medium">
                      <button
                        type="button"
                        onClick={() => setQ04ViewMode('comprehensive')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q04ViewMode === 'comprehensive'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Comprehensive
                      </button>
                      <button
                        type="button"
                        onClick={() => setQ04ViewMode('strict')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q04ViewMode === 'strict'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Strict
                      </button>
                    </div>
                    <span className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                      {q04.pipelineVersion}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Canonical PAI</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(q04.canonicalCompositePai ?? null)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Subjects (Asc Guard)</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {subjectKeys.length} planets (Asc blocked)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">ACI Universes</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {Object.keys(byUniverse).length} declared
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Product Projections</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {Object.keys(projections).length} (§128)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">3-Tier Size (F &lt;= N &lt;= E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(byteSizes.focusedConsumptionBytes)} &lt;{' '}
                      {formatKb(byteSizes.normalizedCanonicalBytes)} &lt;{' '}
                      {formatKb(byteSizes.expandedForensicBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Non-Circular / Immut</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(sharedMeta.nonCircularityVerified ?? true)} /{' '}
                      {String(q04.sourceChartImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q04Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q04_01_vectors_and_fingerprints' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Subject</th>
                                      <th className="py-1 pr-2">P(p) = [G, F, I, D, R, C, V, H, K, X]</th>
                                      <th className="py-1 pr-2">Core</th>
                                      <th className="py-1">Active Fingerprints</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {subjectKeys.map((subj) => {
                                      const vec = vectorsBySubject[subj] ?? {};
                                      const prof = profiles[subj] ?? {};
                                      const fpIds: string[] = prof.fingerprints?.activePropositionIds ?? [];
                                      const vecStr = ['G', 'F', 'I', 'D', 'R', 'C', 'V', 'H', 'K', 'X']
                                        .map((sym) => {
                                          const cell = vec[sym];
                                          if (!cell) return `${sym}:—`;
                                          if (cell.measurementState !== 'measured') {
                                            return `${sym}:${cell.measurementState}`;
                                          }
                                          return `${sym}:${cell.scalarValue ?? 'null'}`;
                                        })
                                        .join(' ');
                                      return (
                                        <tr key={subj}>
                                          <td className="py-1 pr-2 font-medium">{subj}</td>
                                          <td className="py-1 pr-2">[{vecStr}]</td>
                                          <td className="py-1 pr-2">
                                            {String(Boolean(prof.collectiveCoreResponsibilities?.inCollectiveCore))}
                                          </td>
                                          <td className="py-1">{fpIds.join(', ') || 'none'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q04_02_aci_distribution' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Responsibility Universe</th>
                                      <th className="py-1 pr-2">Class</th>
                                      <th className="py-1 pr-2">ACI (Σ pᵢ²)</th>
                                      <th className="py-1 pr-2">1 / ACI</th>
                                      <th className="py-1 pr-2">Denominator</th>
                                      <th className="py-1">Top Holder Shares</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {Object.entries(byUniverse).map(([uKey, rec]: [string, any]) => {
                                      const isUndefined = rec.aciHerfindahl === null || !rec.allocationDefined;
                                      const topShares = Object.entries(rec.individualShares ?? {})
                                        .sort((a, b) => Number(b[1]) - Number(a[1]))
                                        .slice(0, 4)
                                        .map(([k, v]) => `${k}:${v}`)
                                        .join(', ');
                                      return (
                                        <tr key={uKey}>
                                          <td className="py-1 pr-2 font-medium">{uKey}</td>
                                          <td className="py-1 pr-2">{rec.interpretationClass}</td>
                                          <td className="py-1 pr-2">
                                            {isUndefined ? 'Undefined Universe (null)' : rec.aciHerfindahl}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {isUndefined ? 'Undefined Universe (null)' : rec.effectiveAuthorityHolderCount}
                                          </td>
                                          <td className="py-1 pr-2">{rec.denominator ?? 'null'}</td>
                                          <td className="py-1">{topShares || 'none'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q04_03_health_authority_matrix' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Subject</th>
                                      <th className="py-1 pr-2">Q02 Shadbala / BAV</th>
                                      <th className="py-1 pr-2">Governed Houses / Roles</th>
                                      <th className="py-1 pr-2">Direct / Indirect Reach</th>
                                      <th className="py-1 pr-2">Dispositor Dependents</th>
                                      <th className="py-1">Criticality Findings</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {subjectKeys.map((subj) => {
                                      const row = matrixRows[subj] ?? {};
                                      return (
                                        <tr key={subj}>
                                          <td className="py-1 pr-2 font-medium">{subj}</td>
                                          <td className="py-1 pr-2">
                                            {row.q02CapacityMeasurements?.applicableToSubject
                                              ? `Shad=${row.q02CapacityMeasurements?.shadbalaUncappedRatio ?? 'null'} · BAV=${row.q02CapacityMeasurements?.bavBindus ?? 'null'}`
                                              : 'N/A (Node)'}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {row.q04GovernanceMeasurements?.distinctGovernedHousesCount ?? 0} ({(row.q04GovernanceMeasurements?.coexistingRoles ?? []).join(', ') || 'none'})
                                          </td>
                                          <td className="py-1 pr-2">
                                            {row.q04FootprintMeasurements?.totalTypedEdges ?? 0} edges / {row.q04FootprintMeasurements?.indirectReachCount ?? 0} reach
                                          </td>
                                          <td className="py-1 pr-2">
                                            dir={row.q04DependencyResponsibilities?.directDependentsCount ?? 0} · ind={row.q04DependencyResponsibilities?.indirectDependentsCount ?? 0} · core={String(Boolean(row.q04DependencyResponsibilities?.inCollectiveCore))}
                                          </td>
                                          <td className="py-1">
                                            {(row.q04CriticalityFindings ?? []).join(', ') || 'none'}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q04_04_centrality_criticality_registers' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div>
                                  Compatible Rankings ({exp.compatibleRankings?.length ?? 0}):{' '}
                                  {(exp.compatibleRankings ?? [])
                                    .map((r: any) => `${r.rankingDimensionId}[${(r.q01RankingResult?.orderedGroups ?? []).flat().slice(0, 3).join('>')}]`)
                                    .join(' | ')}
                                </div>
                                <div>
                                  §162 Carry-Forward Register: Q02-R01={sharedMeta.carryForwardRegister?.['Q02-R01']?.status ?? '—'} · Q02-R02={sharedMeta.carryForwardRegister?.['Q02-R02']?.status ?? '—'} · Q02-R04={sharedMeta.carryForwardRegister?.['Q02-R04']?.status ?? '—'}
                                </div>
                                <div>
                                  §164 Model Approval Register: PHI={sharedMeta.modelApprovalRegister?.PHI?.approvalStatus ?? '—'} · AHI={sharedMeta.modelApprovalRegister?.AHI?.approvalStatus ?? '—'} · PAI={sharedMeta.modelApprovalRegister?.PAI?.approvalStatus ?? '—'}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q04_05_experimental_pai_lab' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-[#B8965A]/45 bg-[#B8965A]/10 px-3 py-2 text-[10px] text-[#6B5120] font-medium">
                                  EXPERIMENTAL / UNAPPROVED SANDBOX: Candidate PAI models are experimental and unapproved for production use. canonicalCompositePai remains strictly null; empiricalStatus=not_validated.
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Aggregation Method
                                    </label>
                                    <CustomSelect
                                      value={q04ExpAggMethod}
                                      onChange={(v) => setQ04ExpAggMethod(v as 'A01' | 'A02' | 'A03' | 'A05' | 'A08')}
                                      size="xs"
                                      ariaLabel="Q04 Experimental Aggregation Method"
                                      options={[
                                        { value: 'A01', label: 'A01 Weighted Mean' },
                                        { value: 'A02', label: 'A02 Geometric Mean' },
                                        { value: 'A03', label: 'A03 Limiting Min' },
                                        { value: 'A05', label: 'A05 Conditional Gate' },
                                        { value: 'A08', label: 'A08 Vector (No Scalar)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Explicit Weighting
                                    </label>
                                    <CustomSelect
                                      value={q04ExpWeighting}
                                      onChange={(v) => setQ04ExpWeighting(v as 'W01' | 'none')}
                                      size="xs"
                                      ariaLabel="Q04 Experimental Weighting"
                                      options={[
                                        { value: 'W01', label: 'W01 Uniform 0.10' },
                                        { value: 'none', label: 'None (Test Fail-Closed)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Usage Policy Tier
                                    </label>
                                    <CustomSelect
                                      value={q04ExpUsageTier}
                                      onChange={(v) => setQ04ExpUsageTier(v as 'experimental' | 'diagnostic' | 'consumer')}
                                      size="xs"
                                      ariaLabel="Q04 Experimental Usage Policy Tier"
                                      options={[
                                        { value: 'experimental', label: 'experimental (Allowed)' },
                                        { value: 'diagnostic', label: 'diagnostic (Allowed)' },
                                        { value: 'consumer', label: 'consumer (Test Block)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      View Strictness
                                    </label>
                                    <CustomSelect
                                      value={q04ExpStrictMode}
                                      onChange={(v) => setQ04ExpStrictMode(v as 'comprehensive' | 'strict')}
                                      size="xs"
                                      ariaLabel="Q04 Experimental Strictness"
                                      options={[
                                        { value: 'comprehensive', label: 'Comprehensive View' },
                                        { value: 'strict', label: 'Strict Non-Provisional' },
                                      ]}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={runQ04ExperimentProbe}
                                    disabled={q04ExpRunning}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                                  >
                                    <FlaskConical className="h-3 w-3" />
                                    <span>
                                      {q04ExpRunning ? 'Evaluating Q04 Sandbox...' : 'Run Q04 Experimental PAI Probe (0 Live API Calls)'}
                                    </span>
                                  </button>
                                  {q04ExpError && (
                                    <span className="text-[11px] text-[#7A3E36]">{q04ExpError}</span>
                                  )}
                                </div>

                                {q04ExpResult && (
                                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 space-y-2 font-mono text-[10px]">
                                    <div className="text-[#3D3830]">
                                      canonicalCompositePai={String(q04ExpResult.canonicalCompositePai)} · authorizedForProduction={String(q04ExpResult.authorizedForProduction)} · apiCallsMade={q04ExpResult.apiCallsMade} · empiricalStatus={q04ExpResult.empiricalStatus}
                                    </div>
                                    {q04ExpResult.blockedReason && (
                                      <div className="text-[#7A3E36]">{q04ExpResult.blockedReason}</div>
                                    )}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
                                      {Object.entries(q04ExpResult.evaluationsBySubject ?? {}).map(
                                        ([subj, evals]: [string, any]) => {
                                          const first = Array.isArray(evals) ? evals[0] : null;
                                          return (
                                            <div key={subj} className="rounded border border-[#3D3830]/10 bg-[#FDFBF7] px-2 py-1.5">
                                              <div className="text-[#8B8275]">{subj}</div>
                                              <div className="text-[#3D3830] font-medium">
                                                {first?.experimentalCompositeValue ?? 'null'}
                                              </div>
                                              <div className="text-[9px] text-[#5C5449]">
                                                {first?.blockedReason ? 'blocked' : 'sandbox'}
                                              </div>
                                            </div>
                                          );
                                        }
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {sec.key === 'q04_06_projections_and_efficiency' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Focused: <strong>{formatKb(byteSizes.focusedConsumptionBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Normalized: <strong>{formatKb(byteSizes.normalizedCanonicalBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Expanded: <strong>{formatKb(byteSizes.expandedForensicBytes)}</strong>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                                  {Object.values(projections).map((prj: any) => (
                                    <div key={prj.projectionId} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1">
                                      {prj.projectionId} · ev={prj.sourceEvidenceIds?.length ?? 0}
                                    </div>
                                  ))}
                                </div>
                                <div>
                                  §141 Contextual Chart Citations Ready: {String(q04.contextualChartReferences?.readyForConversationalGrounding === true)} · Subjects={Object.keys(q04.contextualChartReferences?.referencesBySubject ?? {}).length} · EvidenceIDs={q04.contextualChartReferences?.allEvidenceIds?.length ?? 0}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q05 Yoga Strength Intelligence (YSI = [YS-D01..YS-D07]) */}
          {result.q05YogaStrength && (() => {
            const q05 = result.q05YogaStrength;
            const shared = result.q05Q06SharedMetadata ?? {};
            const profiles = q05.profiles ?? {};
            const yogaKeys = Object.keys(profiles);
            const vectors = q05.vectorsByConfigId ?? {};
            const fpMap = q05.fingerprints ?? {};
            const coverage = shared.coverageInventory ?? {};
            const clusters = (shared.clusters ?? []).filter((c: any) => c.polarClass === 'yoga');
            const configBaseById = new Map<string, any>(
              (shared.configurations ?? []).map((c: any) => [c.configurationId, c])
            );
            const dualMap = shared.dependabilityAndDualViews?.recordsByConfigurationId ?? {};
            const coexistence = shared.coexistenceSummary ?? {};
            const byteSizes = q05.threeTierByteSizes ?? shared.threeTierByteSizes ?? {};
            const allProjections = {
              ...(q05.projections ?? {}),
              ...(result.q06DoshaStrength?.projections ?? {}),
              ...(shared.sharedProjections ?? {}),
            };

            const q05Sections = [
              {
                key: 'q05_01_vectors_and_coverage',
                title: '1. 7D Yoga Vectors (YS-D01..YS-D07), Purity & Qualification States',
                badge: `mode=${q05ViewMode} · ${yogaKeys.length} yogas · canonicalCompositeYsi=null`,
              },
              {
                key: 'q05_02_roles_and_residual',
                title: '2. Participant Roles (8 Roles), Structural Significance & Reinforcement/Residual',
                badge: `Q02 PHI=null / Q04 PAI=null · D9 != D1 cancel`,
              },
              {
                key: 'q05_03_clusters_and_coexistence',
                title: '3. S09 Overlap Clusters, Yoga–Dosha Coexistence & K07 Conflicts',
                badge: `clusters=${clusters.length} · interactions=${coexistence.interactionRecords?.length ?? 0} · Yoga-Dosha blocked`,
              },
              {
                key: 'q05_04_experimental_ysi_lab',
                title: '4. Q05 Experimental YSI Sandbox Runner (Unapproved Models A03/A01/A08)',
                badge: 'EXPERIMENTAL / UNAPPROVED · canonicalCompositeYsi=null',
              },
              {
                key: 'q05_05_projections_and_governance',
                title: '5. 20 Backend Projections (§35), 3-Tier UTF-8 Efficiency & Governance Registers',
                badge: `${Object.keys(allProjections).length} projections · F <= N <= E`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q05 Yoga Strength Intelligence (YSI = [YS-D01..YS-D07])
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      7-bucket §6 coverage inventory · S09 overlap clusters · 20 §35 projections · canonicalCompositeYsi=null · empiricalStatus=not_validated
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[10px] font-medium">
                      <button
                        type="button"
                        onClick={() => setQ05ViewMode('comprehensive')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q05ViewMode === 'comprehensive'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Comprehensive
                      </button>
                      <button
                        type="button"
                        onClick={() => setQ05ViewMode('strict')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q05ViewMode === 'strict'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Strict
                      </button>
                    </div>
                    <span className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                      {q05.pipelineVersion} · q05Q06Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.q05Q06Ms ?? '—'}ms
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Canonical YSI</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(q05.canonicalCompositeYsi ?? null)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Yogas / Coverage</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {yogaKeys.length} yogas ({coverage.totalConfigurationsInspected ?? 0} total)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Q02-R01 Aspect Lineage</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(shared.q02R01ResolvedViaK04AspectLineage === true)} ({shared.carryForwardRegister?.['Q02-R01']?.status ?? '—'})
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">§35 Projections</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {Object.keys(allProjections).length} (8Y / 8D / 4S)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">3-Tier Size (F &lt;= N &lt;= E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(byteSizes.focusedConsumptionBytes)} &lt;{' '}
                      {formatKb(byteSizes.normalizedCanonicalBytes)} &lt;{' '}
                      {formatKb(byteSizes.expandedForensicBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Immutability</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(shared.inputImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q05Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q05_01_vectors_and_coverage' && (
                              <div className="space-y-2">
                                <div className="font-mono text-[10px] text-[#5C5449]">
                                  7-Bucket Coverage: {Object.entries(coverage.countsByCategory ?? {}).map(([k, v]) => `${k}=${v}`).join(' · ')}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Yoga</th>
                                        <th className="py-1 pr-2">Qual ({q05ViewMode})</th>
                                        <th className="py-1 pr-2">Purity / Cov</th>
                                        <th className="py-1 pr-2">YS-D01..YS-D07 Vector</th>
                                        <th className="py-1">Active Fingerprints</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                      {yogaKeys.map((cfgId) => {
                                        const prof = profiles[cfgId] ?? {};
                                        const vec = vectors[cfgId]?.vector ?? {};
                                        const dual = dualMap[cfgId] ?? {};
                                        const qual =
                                          q05ViewMode === 'strict'
                                            ? dual.strictViewQualificationState ?? prof.qualificationState
                                            : prof.qualificationState;
                                        const vecSummary = [
                                          'YS-D01',
                                          'YS-D02',
                                          'YS-D03',
                                          'YS-D04',
                                          'YS-D05',
                                          'YS-D06',
                                          'YS-D07',
                                        ]
                                          .map((dId) => {
                                            const entry = prof.dimensions?.[dId] ?? Object.values(vec).find((x: any) => x.dimensionId === dId);
                                            if (!entry) return `${dId}:—`;
                                            return `${dId}:${entry.scalarValue !== null && entry.scalarValue !== undefined ? entry.scalarValue : entry.measurementState}`;
                                          })
                                          .join(' ');
                                        const fps: string[] = fpMap[cfgId]?.activeFingerprintIds ?? [];
                                        return (
                                          <tr key={cfgId}>
                                            <td className="py-1 pr-2 font-medium">{prof.name ?? cfgId}</td>
                                            <td className="py-1 pr-2">{qual}</td>
                                            <td className="py-1 pr-2">
                                              {prof.purityClass} ({prof.conditionCoverageRatio ?? 'null'})
                                            </td>
                                            <td className="py-1 pr-2">[{vecSummary}]</td>
                                            <td className="py-1">{fps.join(', ') || 'none'}</td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q05_02_roles_and_residual' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Yoga</th>
                                      <th className="py-1 pr-2">Participants (Role-Bound)</th>
                                      <th className="py-1 pr-2">Reinforcements / Constraints</th>
                                      <th className="py-1">Residual Status</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {yogaKeys.map((cfgId) => {
                                      const prof = profiles[cfgId] ?? {};
                                      const base = configBaseById.get(cfgId) ?? {};
                                      const partStr = (base.participants ?? [])
                                        .map((p: any) => `${p.entityId}[${p.role}${p.mandatory ? '*' : ''}]`)
                                        .join(', ');
                                      return (
                                        <tr key={cfgId}>
                                          <td className="py-1 pr-2 font-medium">{prof.name ?? cfgId}</td>
                                          <td className="py-1 pr-2">{partStr || 'none'}</td>
                                          <td className="py-1 pr-2">
                                            reinf={prof.reinforcementSummary?.reinforcementChannelCount ?? 0} · D9={prof.reinforcementSummary?.divisionalSupportCount ?? 0} · constr={prof.reinforcementSummary?.constraintCount ?? 0}
                                          </td>
                                          <td className="py-1">
                                            {prof.residualSummary?.residualStatus ?? '—'} (dep={prof.dependability?.overallDependabilityCeiling ?? '—'})
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q05_03_clusters_and_coexistence' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div>
                                  S09 Clusters (All): {(shared.clusters ?? []).map((c: any) => `${c.clusterId}(${c.polarClass}:${c.memberNames?.join('+')})`).join(' | ') || 'none'}
                                </div>
                                <div>
                                  Yoga–Dosha Coexistence: yogas={coexistence.totalYogaCount ?? 0} · doshas={coexistence.totalDoshaCount ?? 0} · quantified={coexistence.quantifiedPairCount ?? 0} · unquantified={coexistence.unquantifiedPairCount ?? 0} · chartQualityYogaMinusDoshaForbidden={String(coexistence.chartQualityYogaMinusDoshaForbidden === true)}
                                </div>
                                {(coexistence.interactionRecords ?? []).length > 0 && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {(coexistence.interactionRecords ?? []).slice(0, 6).map((ir: any) => (
                                      <div key={ir.interactionId} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1">
                                        {ir.yogaName} × {ir.doshaName} · [{(ir.mechanisms ?? []).join(', ')}] · {ir.channelBalanceStatus}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {sec.key === 'q05_04_experimental_ysi_lab' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-[#B8965A]/45 bg-[#B8965A]/10 px-3 py-2 text-[10px] text-[#6B5120] font-medium">
                                  EXPERIMENTAL / UNAPPROVED SANDBOX: Candidate YSI composite models are unvalidated research probes. canonicalCompositeYsi remains strictly null; empiricalStatus=not_validated.
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      YSI Policy
                                    </label>
                                    <CustomSelect
                                      value={q05ExpPolicyId}
                                      onChange={(v) =>
                                        setQ05ExpPolicyId(
                                          v as
                                            | 'ysi_exp_limiting_factor_a03'
                                            | 'ysi_exp_weighted_arithmetic_a01'
                                            | 'ysi_exp_non_aggregatable_a08'
                                        )
                                      }
                                      size="xs"
                                      ariaLabel="Q05 Experimental Policy"
                                      options={[
                                        { value: 'ysi_exp_limiting_factor_a03', label: 'A03 Limiting-Factor Min' },
                                        { value: 'ysi_exp_weighted_arithmetic_a01', label: 'A01 Weighted Mean' },
                                        { value: 'ysi_exp_non_aggregatable_a08', label: 'A08 Vector (No Scalar)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Explicit Weighting
                                    </label>
                                    <CustomSelect
                                      value={q05ExpWeighting}
                                      onChange={(v) => setQ05ExpWeighting(v as 'W01' | 'none')}
                                      size="xs"
                                      ariaLabel="Q05 Experimental Weighting"
                                      options={[
                                        { value: 'W01', label: 'W01 Uniform 1/7' },
                                        { value: 'none', label: 'None (Test Fail-Closed)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Usage Policy Tier
                                    </label>
                                    <CustomSelect
                                      value={q05ExpUsageTier}
                                      onChange={(v) => setQ05ExpUsageTier(v as 'experimental' | 'diagnostic' | 'consumer')}
                                      size="xs"
                                      ariaLabel="Q05 Experimental Usage Policy Tier"
                                      options={[
                                        { value: 'experimental', label: 'experimental (Allowed)' },
                                        { value: 'diagnostic', label: 'diagnostic (Allowed)' },
                                        { value: 'consumer', label: 'consumer (Test R08 Block)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      View Strictness
                                    </label>
                                    <CustomSelect
                                      value={q05ExpStrictMode}
                                      onChange={(v) => setQ05ExpStrictMode(v as 'comprehensive' | 'strict')}
                                      size="xs"
                                      ariaLabel="Q05 Experimental Strictness"
                                      options={[
                                        { value: 'comprehensive', label: 'Comprehensive View' },
                                        { value: 'strict', label: 'Strict Non-Provisional' },
                                      ]}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={runQ05ExperimentProbe}
                                    disabled={q05ExpRunning}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                                  >
                                    <FlaskConical className="h-3 w-3" />
                                    <span>
                                      {q05ExpRunning ? 'Evaluating Q05 Sandbox...' : 'Run Q05 Experimental YSI Probe (0 Live API Calls)'}
                                    </span>
                                  </button>
                                  {q05ExpError && (
                                    <span className="text-[11px] text-[#7A3E36]">{q05ExpError}</span>
                                  )}
                                </div>

                                {q05ExpResult && (
                                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 space-y-1.5 font-mono text-[10px]">
                                    <div className="text-[#3D3830]">
                                      canonicalCompositeYsi={String(q05ExpResult.canonicalCompositeYsi)} · authorizedForProduction={String(q05ExpResult.authorizedForProduction)} · apiCallsMade={q05ExpResult.apiCallsMade} · empiricalStatus={q05ExpResult.empiricalStatus}
                                    </div>
                                    {q05ExpResult.blockedReason && (
                                      <div className="text-[#7A3E36]">{q05ExpResult.blockedReason}</div>
                                    )}
                                    {(q05ExpResult.experimentalEvaluations ?? []).map((ev: any) => (
                                      <div key={`${ev.experimentRunId}-${ev.configurationId}`} className="rounded border border-[#3D3830]/10 bg-[#FDFBF7] px-2.5 py-1.5 text-[#3D3830]">
                                        {ev.configurationName ?? ev.configurationId} · experimentalValue={ev.experimentalCompositeValue ?? 'null'} · canonicalCompositeYsi={String(ev.canonicalCompositeYsi)} · {ev.blockedReason ?? 'sandbox'}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {sec.key === 'q05_05_projections_and_governance' && (
                              <div className="space-y-2 font-mono text-[10px] tabular-nums">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Focused: <strong>{formatKb(byteSizes.focusedConsumptionBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Normalized: <strong>{formatKb(byteSizes.normalizedCanonicalBytes)}</strong>
                                  </div>
                                  <div className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] p-2">
                                    Expanded: <strong>{formatKb(byteSizes.expandedForensicBytes)}</strong>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                                  {Object.values(allProjections).map((prj: any) => (
                                    <div key={prj.projectionId} className="rounded border border-[#3D3830]/10 bg-[#FAF7F2] px-2 py-1">
                                      {prj.projectionId} · ev={prj.sourceEvidenceIds?.length ?? 0}
                                    </div>
                                  ))}
                                </div>
                                <div>
                                  §41 Governance Registers: Q02-R01={shared.carryForwardRegister?.['Q02-R01']?.status ?? '—'} · YSI={shared.modelApprovalRegister?.YSI?.approvalStatus ?? '—'} · DSI={shared.modelApprovalRegister?.DSI?.approvalStatus ?? '—'}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q06 Dosha Strength Intelligence (DSI = [DS-D01..DS-D07]) */}
          {result.q06DoshaStrength && (() => {
            const q06 = result.q06DoshaStrength;
            const shared = result.q05Q06SharedMetadata ?? {};
            const profiles = q06.profiles ?? {};
            const doshaKeys = Object.keys(profiles);
            const fpMap = q06.fingerprints ?? {};
            const dualMap = shared.dependabilityAndDualViews?.recordsByConfigurationId ?? {};
            const dualSummary = shared.dependabilityAndDualViews ?? {};

            const q06Sections = [
              {
                key: 'q06_01_vectors_and_fingerprints',
                title: '1. 7D Dosha Vectors (DS-D01..DS-D07) & Active Dosha Fingerprints',
                badge: `mode=${q06ViewMode} · ${doshaKeys.length} doshas · canonicalCompositeDsi=null`,
              },
              {
                key: 'q06_02_original_vs_residual',
                title: '2. Original vs Mitigation/Cancellation/Transformation vs Residual Condition',
                badge: 'Original preserved · Cancellation != 0 baseline',
              },
              {
                key: 'q06_03_exposure_and_compensation',
                title: '3. Afflicting Mechanisms, Structural Exposure & Independent Compensation',
                badge: 'Independent compensation != I05 cancellation',
              },
              {
                key: 'q06_04_experimental_dsi_lab',
                title: '4. Q06 Experimental DSI Sandbox Runner (Unapproved Models A06/A01/A08)',
                badge: 'EXPERIMENTAL / UNAPPROVED · canonicalCompositeDsi=null',
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q06 Dosha Strength Intelligence (DSI = [DS-D01..DS-D07])
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      Original affliction vs target-specific cancellation vs independent compensation vs residual condition · canonicalCompositeDsi=null · empiricalStatus=not_validated
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[10px] font-medium">
                      <button
                        type="button"
                        onClick={() => setQ06ViewMode('comprehensive')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q06ViewMode === 'comprehensive'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Comprehensive
                      </button>
                      <button
                        type="button"
                        onClick={() => setQ06ViewMode('strict')}
                        className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          q06ViewMode === 'strict'
                            ? 'bg-[#4A453D] text-[#FAF7F2]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Strict
                      </button>
                    </div>
                    <span className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                      {q06.pipelineVersion}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Canonical DSI</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(q06.canonicalCompositeDsi ?? null)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Doshas Inspected</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {doshaKeys.length} configurations
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Cancellations</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {Object.values(profiles).filter((p: any) => p.mitigationCancellationTransformation?.qualifiedCancellationApplied).length} applied
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Indep. Compensation</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {Object.values(profiles).filter((p: any) => p.independentCompensation?.hasIndependentCompensation).length} present
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Strict Eligible / Excl</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {dualSummary.strictViewEligibleIds?.length ?? 0} / {dualSummary.strictViewExcludedProvisionalIds?.length ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Provisional Isolated</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(dualSummary.provisionalEvidenceIsolated === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q06Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q06_01_vectors_and_fingerprints' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Dosha</th>
                                      <th className="py-1 pr-2">Qual ({q06ViewMode})</th>
                                      <th className="py-1 pr-2">DS-D01..DS-D07 Vector</th>
                                      <th className="py-1">Active Fingerprints</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {doshaKeys.map((cfgId) => {
                                      const prof = profiles[cfgId] ?? {};
                                      const dual = dualMap[cfgId] ?? {};
                                      const qual =
                                        q06ViewMode === 'strict'
                                          ? dual.strictViewQualificationState ?? prof.qualificationState
                                          : prof.qualificationState;
                                      const vecSummary = [
                                        'DS-D01',
                                        'DS-D02',
                                        'DS-D03',
                                        'DS-D04',
                                        'DS-D05',
                                        'DS-D06',
                                        'DS-D07',
                                      ]
                                        .map((dId) => {
                                          const entry = prof.dimensions?.[dId];
                                          if (!entry) return `${dId}:—`;
                                          return `${dId}:${entry.scalarValue !== null && entry.scalarValue !== undefined ? entry.scalarValue : entry.measurementState}`;
                                        })
                                        .join(' ');
                                      const fps: string[] = fpMap[cfgId]?.activeFingerprintIds ?? [];
                                      return (
                                        <tr key={cfgId}>
                                          <td className="py-1 pr-2 font-medium">{prof.name ?? cfgId}</td>
                                          <td className="py-1 pr-2">{qual}</td>
                                          <td className="py-1 pr-2">[{vecSummary}]</td>
                                          <td className="py-1">{fps.join(', ') || 'none'}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q06_02_original_vs_residual' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Dosha</th>
                                      <th className="py-1 pr-2">Original Potency / Cov</th>
                                      <th className="py-1 pr-2">Mitigation / Cancellation / Transform</th>
                                      <th className="py-1">Residual Condition</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {doshaKeys.map((cfgId) => {
                                      const prof = profiles[cfgId] ?? {};
                                      const orig = prof.originalCondition ?? {};
                                      const mit = prof.mitigationCancellationTransformation ?? {};
                                      const res = prof.residualCondition ?? {};
                                      return (
                                        <tr key={cfgId}>
                                          <td className="py-1 pr-2 font-medium">{prof.name ?? cfgId}</td>
                                          <td className="py-1 pr-2">
                                            potency={orig.originalAfflictionPotencyRatio ?? 'null'} · cov={orig.definingConditionCoverageRatio ?? 'null'}
                                          </td>
                                          <td className="py-1 pr-2">
                                            cancel={String(Boolean(mit.qualifiedCancellationApplied))} · transform={String(Boolean(mit.transformationApplied))} · ch={mit.mitigationChannelCount ?? 0}
                                          </td>
                                          <td className="py-1">
                                            {res.residualStatus ?? '—'} (scalar={res.residualAfflictionScalar ?? 'null'})
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q06_03_exposure_and_compensation' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Dosha</th>
                                      <th className="py-1 pr-2">Exposed Houses</th>
                                      <th className="py-1 pr-2">Compounding Constraints</th>
                                      <th className="py-1">Independent Compensation</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#3D3830]/8 text-[#3D3830]">
                                    {doshaKeys.map((cfgId) => {
                                      const prof = profiles[cfgId] ?? {};
                                      const orig = prof.originalCondition ?? {};
                                      const reinf = prof.reinforcementAndCompounding ?? {};
                                      const comp = prof.independentCompensation ?? {};
                                      return (
                                        <tr key={cfgId}>
                                          <td className="py-1 pr-2 font-medium">{prof.name ?? cfgId}</td>
                                          <td className="py-1 pr-2">
                                            {(orig.exposedHouses ?? []).map((h: number) => `H${h}`).join(', ') || 'none'}
                                          </td>
                                          <td className="py-1 pr-2">
                                            {reinf.compoundingConstraintCount ?? 0} ({(reinf.compoundingReasons ?? []).slice(0, 2).join('; ') || 'none'})
                                          </td>
                                          <td className="py-1">
                                            {String(Boolean(comp.hasIndependentCompensation))} ({(comp.compensatingEntities ?? []).join(', ') || 'none'})
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q06_04_experimental_dsi_lab' && (
                              <div className="space-y-3">
                                <div className="rounded-lg border border-[#B8965A]/45 bg-[#B8965A]/10 px-3 py-2 text-[10px] text-[#6B5120] font-medium">
                                  EXPERIMENTAL / UNAPPROVED SANDBOX: Candidate DSI &amp; proportional partial-mitigation models are uncalibrated and blocked from production use. canonicalCompositeDsi remains strictly null; empiricalStatus=not_validated.
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      DSI Policy
                                    </label>
                                    <CustomSelect
                                      value={q06ExpPolicyId}
                                      onChange={(v) =>
                                        setQ06ExpPolicyId(
                                          v as
                                            | 'dsi_exp_proportional_residual_a06'
                                            | 'dsi_exp_weighted_arithmetic_a01'
                                            | 'dsi_exp_non_aggregatable_a08'
                                        )
                                      }
                                      size="xs"
                                      ariaLabel="Q06 Experimental Policy"
                                      options={[
                                        { value: 'dsi_exp_proportional_residual_a06', label: 'A06 Proportional (1 - m)' },
                                        { value: 'dsi_exp_weighted_arithmetic_a01', label: 'A01 Weighted Mean' },
                                        { value: 'dsi_exp_non_aggregatable_a08', label: 'A08 Vector (No Scalar)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Partial Mitigation m
                                    </label>
                                    <CustomSelect
                                      value={q06ExpPartialM}
                                      onChange={(v) => setQ06ExpPartialM(v as '0.5' | '0.25' | '0.75' | 'none')}
                                      size="xs"
                                      ariaLabel="Q06 Partial Mitigation m"
                                      options={[
                                        { value: '0.5', label: 'm = 0.50 (Explicit)' },
                                        { value: '0.25', label: 'm = 0.25 (Explicit)' },
                                        { value: '0.75', label: 'm = 0.75 (Explicit)' },
                                        { value: 'none', label: 'None (Test Fail-Closed)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Explicit Weighting
                                    </label>
                                    <CustomSelect
                                      value={q06ExpWeighting}
                                      onChange={(v) => setQ06ExpWeighting(v as 'W01' | 'none')}
                                      size="xs"
                                      ariaLabel="Q06 Experimental Weighting"
                                      options={[
                                        { value: 'W01', label: 'W01 Uniform 1/7' },
                                        { value: 'none', label: 'None (Test Fail-Closed)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      Usage Policy Tier
                                    </label>
                                    <CustomSelect
                                      value={q06ExpUsageTier}
                                      onChange={(v) => setQ06ExpUsageTier(v as 'experimental' | 'diagnostic' | 'consumer')}
                                      size="xs"
                                      ariaLabel="Q06 Experimental Usage Policy Tier"
                                      options={[
                                        { value: 'experimental', label: 'experimental (Allowed)' },
                                        { value: 'diagnostic', label: 'diagnostic (Allowed)' },
                                        { value: 'consumer', label: 'consumer (Test R08 Block)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] uppercase tracking-wider text-[#8B8275] mb-1">
                                      View Strictness
                                    </label>
                                    <CustomSelect
                                      value={q06ExpStrictMode}
                                      onChange={(v) => setQ06ExpStrictMode(v as 'comprehensive' | 'strict')}
                                      size="xs"
                                      ariaLabel="Q06 Experimental Strictness"
                                      options={[
                                        { value: 'comprehensive', label: 'Comprehensive View' },
                                        { value: 'strict', label: 'Strict Non-Provisional' },
                                      ]}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={runQ06ExperimentProbe}
                                    disabled={q06ExpRunning}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                                  >
                                    <FlaskConical className="h-3 w-3" />
                                    <span>
                                      {q06ExpRunning ? 'Evaluating Q06 Sandbox...' : 'Run Q06 Experimental DSI Probe (0 Live API Calls)'}
                                    </span>
                                  </button>
                                  {q06ExpError && (
                                    <span className="text-[11px] text-[#7A3E36]">{q06ExpError}</span>
                                  )}
                                </div>

                                {q06ExpResult && (
                                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 space-y-1.5 font-mono text-[10px]">
                                    <div className="text-[#3D3830]">
                                      canonicalCompositeDsi={String(q06ExpResult.canonicalCompositeDsi)} · authorizedForProduction={String(q06ExpResult.authorizedForProduction)} · apiCallsMade={q06ExpResult.apiCallsMade} · empiricalStatus={q06ExpResult.empiricalStatus}
                                    </div>
                                    {q06ExpResult.blockedReason && (
                                      <div className="text-[#7A3E36]">{q06ExpResult.blockedReason}</div>
                                    )}
                                    {(q06ExpResult.experimentalEvaluations ?? []).map((ev: any) => (
                                      <div key={`${ev.experimentRunId}-${ev.configurationId}`} className="rounded border border-[#3D3830]/10 bg-[#FDFBF7] px-2.5 py-1.5 text-[#3D3830]">
                                        {ev.configurationName ?? ev.configurationId} · experimentalValue={ev.experimentalCompositeValue ?? 'null'} · canonicalCompositeDsi={String(ev.canonicalCompositeDsi)} · {ev.blockedReason ?? 'sandbox'}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q07 Comparative, House Conditions & Composite Evaluation Dossier */}
          {result.q07ComparativeAndComposite && (() => {
            const q07 = result.q07ComparativeAndComposite;
            const q07Shared = result.q07Q08SharedMetadata ?? {};
            const mixedProfiles = Object.values(q07.mixedConditionResolution?.bySubject ?? {}) as any[];
            const houseByNo = q07.houseProfiles?.byHouse ?? {};
            const matrixProps = q07.configurationAndCrossIndexIntel?.crossIndexMatrix?.propositions ?? [];
            const channelsObj = q07.configurationAndCrossIndexIntel?.competingChannels ?? {};
            const totalChannelsCount =
              Object.keys(channelsObj.planetaryHealthChannels ?? {}).length +
              Object.keys(channelsObj.houseChannels ?? {}).length +
              (channelsObj.yogaDoshaCoexistenceChannels?.length ?? 0);
            const dossierByFamily = q07.recommendationDossier?.modelRecommendationByFamily ?? {};
            const stabilityCounts = q07.rankingStabilityExplorer?.summaryCountsByClass ?? {};

            const q07Sections = [
              {
                key: 'q07_01_mixed_and_planetary',
                title: '1. Planetary Health, Nodal Isolation & Mixed-Condition Profiles (Q02-R03)',
                badge: `envelopes=${q07.sharedComparativeFoundation?.totalEnvelopeCount ?? 0} · Rahu/Ketu Shadbala=false`,
              },
              {
                key: 'q07_02_houses_12',
                title: '2. 12-House Strength & Vulnerability Profiles (3 Separate Frames + Bhavabala Non-Duplication)',
                badge: 'Whole-Sign | Sripati | KP Placidus · IG_BHAVABALA_LORD_OVERLAP',
              },
              {
                key: 'q07_03_cross_index_channels',
                title: '3. Cross-Index Relationship Matrix & Competing Channels (S, C, S-C, S+C)',
                badge: `${matrixProps.length} propositions · ${totalChannelsCount} channels · Yoga-Dosha blocked`,
              },
              {
                key: 'q07_04_composite_dossier_and_stability',
                title: '4. Composite Model Dossier (Q02-R04) & Ranking Stability Explorer',
                badge: `all canonical composites=null · q08Overlay=${String(Boolean(q07.rankingStabilityExplorer?.q08OverlayConsumed))}`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q07 Comparative, 12-House Condition &amp; Composite Model Intelligence
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      Partial-order comparative foundation · Mixed-condition Q02-R03 · 12 houses (3 frames) · Composite dossier Q02-R04 · All canonical composites strictly null
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                    {q07.pipelineVersion} · q07Q08Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.q07Q08Ms ?? '—'}ms
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Canonical Composites</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      null ({String(q07.compositeAuthorized)})
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Q02-R03 Mixed</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {mixedProfiles.length} subjects ({q07Shared.carryForwardRegister?.['Q02-R03']?.status ?? 'resolved'})
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Envelopes (PO)</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {q07.sharedComparativeFoundation?.totalEnvelopeCount ?? 0} ({q07.sharedComparativeFoundation?.partialOrderEnvelopeCount ?? 0} PO)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Candidate Models</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {(q07.candidateModelEvaluations ?? []).length} evaluated
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Ranking Stability</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      stable={stabilityCounts.stable ?? 0} / sens={stabilityCounts.sensitive ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Empirical Status</div>
                    <div className="text-[#7A3E36] font-medium mt-0.5">
                      {q07.empiricalStatus}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q07Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q07_01_mixed_and_planetary' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">Subject</th>
                                      <th className="py-1 pr-2">Mixed Classification</th>
                                      <th className="py-1 pr-2">Capacity Blocked</th>
                                      <th className="py-1 pr-2">Support / Constraint</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {mixedProfiles.map((mp: any) => (
                                      <tr key={mp.subject} className="border-b border-[#3D3830]/5">
                                        <td className="py-1 pr-2 text-[#3D3830] font-medium">{mp.subject}</td>
                                        <td className="py-1 pr-2">{mp.primaryClassification}</td>
                                        <td className="py-1 pr-2">{String(mp.capacityClaimsBlocked)}</td>
                                        <td className="py-1 pr-2">
                                          S={mp.establishedSupportChannelsCount ?? 0} / C={mp.establishedConstraintChannelsCount ?? 0}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q07_02_houses_12' && (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                  <thead>
                                    <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                      <th className="py-1 pr-2">House</th>
                                      <th className="py-1 pr-2">Lord</th>
                                      <th className="py-1 pr-2">Bhavabala (V)</th>
                                      <th className="py-1 pr-2">SAV Bindus</th>
                                      <th className="py-1 pr-2">Constraints</th>
                                      <th className="py-1 pr-2">WS == Sripati</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {Object.entries(houseByNo).map(([hNo, hp]: [string, any]) => (
                                      <tr key={hNo} className="border-b border-[#3D3830]/5">
                                        <td className="py-1 pr-2 text-[#3D3830] font-medium">H{hNo}</td>
                                        <td className="py-1 pr-2">{hp.lordCondition?.lordPlanet ?? '—'}</td>
                                        <td className="py-1 pr-2">
                                          {typeof hp.bhavabala?.totalVirupas === 'number'
                                            ? hp.bhavabala.totalVirupas.toFixed(1)
                                            : 'null'}
                                        </td>
                                        <td className="py-1 pr-2">{hp.ashtakavarga?.savSignBindus ?? 'null'}</td>
                                        <td className="py-1 pr-2">{(hp.channels?.constrainingChannels ?? []).length}</td>
                                        <td className="py-1 pr-2">
                                          {String((hp.frames?.sripati_bhava?.shiftedOccupantsFromWholeSign ?? []).length === 0)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            {sec.key === 'q07_03_cross_index_channels' && (
                              <div className="space-y-2">
                                <div className="text-[11px] font-medium text-[#3D3830]">
                                  Cross-Index Propositions ({matrixProps.length})
                                </div>
                                {matrixProps.slice(0, 8).map((p: any) => (
                                  <div
                                    key={p.propositionId}
                                    className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5"
                                  >
                                    <div className="font-mono text-[10px] text-[#3D3830]">
                                      [{p.sourceFamily} → {p.targetFamily}] {p.relationshipKind} ({(p.subjectEntityIds ?? []).join(', ')})
                                    </div>
                                    <div className="text-[10px] text-[#5C5449] mt-0.5">{p.statement}</div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {sec.key === 'q07_04_composite_dossier_and_stability' && (
                              <div className="space-y-2">
                                <div className="font-mono text-[10px] text-[#3D3830]">
                                  Composite Approval Status (Q02-R04 / Q02-R06):
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {Object.values(dossierByFamily).map((entry: any) => (
                                    <div
                                      key={entry.modelKey}
                                      className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5 font-mono text-[10px]"
                                    >
                                      <div className="text-[#3D3830] font-medium">
                                        {entry.modelKey}: canonical=null · {entry.descriptiveCompositeReadiness}
                                      </div>
                                      <div className="text-[#8B8275] mt-0.5">
                                        Candidates: {(entry.candidateExperimentalAggregations ?? []).join(', ')}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Q08 Dependability, Birth-Data Integrity, Scenarios, Boundary Sensitivity & Robust Natal Core */}
          {result.q08DependabilityAndScenarios && (() => {
            const q08 = result.q08DependabilityAndScenarios;
            const q07Shared = result.q07Q08SharedMetadata ?? {};
            const birthProfile = q08.birthDataIntegrityProfile ?? {};
            const lineage = q08.evidenceLineageDependability ?? {};
            const boundaries = q08.boundarySensitivityMap ?? {};
            const stress = q08.stressTesting ?? {};
            const robustCore = q08.robustNatalCore ?? {};
            const dualViews = q08.dualViews ?? {};
            const byteSizes = q07Shared.threeTierByteSizes ?? {};
            const allProjections = {
              ...(result.q07ComparativeAndComposite?.projections ?? {}),
              ...(q08.projections ?? {}),
            };

            const isolatedCount = (lineage.downgradedDependentFindingIds ?? []).length;
            const usableD1Ids = Object.values(lineage.recordsByFindingId ?? {})
              .filter((r: any) => r.indexFamily === 'D1_COORDINATES' && r.lineageTrustCeiling === 'usable')
              .map((r: any) => r.targetSubject);
            const exposedCount = boundaries.countsByClassification?.boundary_exposed ?? 0;

            const q08Sections = [
              {
                key: 'q08_01_birth_and_lineage',
                title: '1. Birth-Data Integrity (QC-L10) & 7D Evidence Lineage Dependability (Q02-R05)',
                badge: `precision=${birthProfile.recordedPrecision ?? '—'} · isolated=${isolatedCount} · D1 usable=${usableD1Ids.length}`,
              },
              {
                key: 'q08_02_boundaries_and_stress',
                title: '2. Boundary Sensitivity Map & Natal Stress Testing',
                badge: `exposed=${exposedCount} · scenarios=${stress.scenariosEvaluatedCount ?? 0} · time->deg blocked`,
              },
              {
                key: 'q08_03_robust_core_dual_views',
                title: `3. Robust Natal Core (Buckets A–D) & Dual Analytical Views (${q08ViewMode})`,
                badge: `A=${robustCore.countsByBucket?.A_robust_core ?? 0} B=${robustCore.countsByBucket?.B_stable_and_conditional ?? 0} C=${robustCore.countsByBucket?.C_sensitive ?? 0} D=${robustCore.countsByBucket?.D_indeterminate ?? 0}`,
              },
              {
                key: 'q08_04_scenario_sandbox',
                title: '4. Q08 Uncertainty & Time-Offset Scenario Explorer (0 Live API Calls)',
                badge: `cacheHash=${String(q07Shared.cacheIdentityHash ?? '').slice(0, 12)}…`,
              },
              {
                key: 'q08_05_projections_and_consumers',
                title: '5. 20 Backend Projections (§31), 3-Tier Compression & 7 Downstream Consumer Contracts',
                badge: `${Object.keys(allProjections).length} projections · F < N < E (${String(byteSizes.invariantPassed === true)})`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      Q08 Dependability, Birth-Data Integrity, Boundary Sensitivity &amp; Robust Natal Core
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      7D dependability (zero mag*rel) · Q02-R05 lineage isolation · Offline Meeus/Ascendant scenarios · 4-bucket Robust Natal Core · Read-only cross-index overlay
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] p-0.5 text-[10px] font-medium">
                    <button
                      type="button"
                      onClick={() => setQ08ViewMode('robust')}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        q08ViewMode === 'robust'
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      Robust View
                    </button>
                    <button
                      type="button"
                      onClick={() => setQ08ViewMode('comprehensive')}
                      className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                        q08ViewMode === 'comprehensive'
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      Comprehensive View
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Bucket A (Robust)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {robustCore.countsByBucket?.A_robust_core ?? 0} assertions
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">B / C / D</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {robustCore.countsByBucket?.B_stable_and_conditional ?? 0} / {robustCore.countsByBucket?.C_sensitive ?? 0} / {robustCore.countsByBucket?.D_indeterminate ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Ephemeris Boundary</div>
                    <div className="text-[#6B5120] font-medium mt-0.5">
                      {q08.scenarioGeneration?.capabilityDisclosure?.capabilityGapCode ? 'Explicitly Scoped' : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">3-Tier (F &lt; N &lt; E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(byteSizes.focusedConsumptionBytes)} &lt; {formatKb(byteSizes.normalizedCanonicalBytes)} &lt; {formatKb(byteSizes.expandedForensicBytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">mag * rel Blocked</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(q08.confidenceEqualsMagTimesRelBlocked === true)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Immutability</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {String(q07Shared.inputImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {q08Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'q08_01_birth_and_lineage' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="text-[#3D3830]">
                                  local={birthProfile.originalLocalTime?.date ?? ''} {birthProfile.originalLocalTime?.time ?? '—'} · utc={birthProfile.canonicalUtcInstant?.iso ?? '—'} · precision={birthProfile.recordedPrecision ?? '—'} · interval={birthProfile.plausibleTimeInterval?.status ?? '—'} · secondsDoNotImplyVerifiedAccuracy={String(birthProfile.originalLocalTime?.secondsDoNotImplyVerifiedAccuracy)}
                                </div>
                                <div>
                                  Q02-R05 Provisional Findings Isolated: {isolatedCount} · Unaffected Independent D1 Longitudes: {usableD1Ids.join(', ') || 'none'}
                                </div>
                              </div>
                            )}

                            {sec.key === 'q08_02_boundaries_and_stress' && (
                              <div className="space-y-2">
                                <div className="font-mono text-[10px] text-[#6B5120]">
                                  Capability Disclosure: {q08.scenarioGeneration?.capabilityDisclosure?.statement}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Boundary</th>
                                        <th className="py-1 pr-2">Domain</th>
                                        <th className="py-1 pr-2">Min Margin</th>
                                        <th className="py-1 pr-2">Class</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {(boundaries.entries ?? []).slice(0, 14).map((b: any) => (
                                        <tr key={b.entryId} className="border-b border-[#3D3830]/5">
                                          <td className="py-1 pr-2 text-[#3D3830]">{b.subject}</td>
                                          <td className="py-1 pr-2">{b.boundaryDomain}</td>
                                          <td className="py-1 pr-2">
                                            {typeof b.circularDistanceDeg === 'number'
                                              ? `${b.circularDistanceDeg.toFixed(3)}°`
                                              : 'null'}
                                          </td>
                                          <td className="py-1 pr-2">{b.classification}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'q08_03_robust_core_dual_views' && (() => {
                              const activeList =
                                q08ViewMode === 'robust'
                                  ? dualViews.robustView?.propositions ?? []
                                  : dualViews.comprehensiveView?.propositions ?? [];
                              return (
                                <div className="space-y-2">
                                  <div className="font-mono text-[10px] text-[#3D3830]">
                                    Showing {activeList.length} assertions ({q08ViewMode}) · Divergences flagged: {(dualViews.divergences ?? []).length} · Auto-override blocked: {String(dualViews.autoOverrideBlocked === true)}
                                  </div>
                                  {activeList.slice(0, 12).map((prop: any) => (
                                    <div
                                      key={prop.propositionId}
                                      className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5"
                                    >
                                      <div className="font-mono text-[10px] text-[#3D3830] font-medium">
                                        [{prop.bucket}] {prop.title} ({prop.dependabilityClass} / {prop.coverageLevel})
                                      </div>
                                      <div className="text-[10px] text-[#5C5449] mt-0.5">{prop.statement}</div>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}

                            {sec.key === 'q08_04_scenario_sandbox' && (
                              <div className="space-y-3">
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                  <div>
                                    <label className="block text-[10px] text-[#8B8275] mb-1">
                                      Birth Time Source
                                    </label>
                                    <CustomSelect
                                      value={q08ExpBirthSource}
                                      onChange={(v) =>
                                        setQ08ExpBirthSource(
                                          v as
                                            | 'hospital_record'
                                            | 'birth_certificate'
                                            | 'parental_recollection'
                                            | 'approximate_estimate'
                                            | 'unknown'
                                        )
                                      }
                                      size="xs"
                                      ariaLabel="Q08 Birth Time Source"
                                      options={[
                                        { value: 'hospital_record', label: 'Hospital Record' },
                                        { value: 'birth_certificate', label: 'Birth Certificate' },
                                        { value: 'approximate_estimate', label: 'Approximated' },
                                        { value: 'parental_recollection', label: 'Parental Recollection' },
                                        { value: 'unknown', label: 'Unknown' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-[#8B8275] mb-1">
                                      Time Offset Bracket
                                    </label>
                                    <CustomSelect
                                      value={q08ExpOffsetsPreset}
                                      onChange={(v) =>
                                        setQ08ExpOffsetsPreset(v as 'narrow' | 'medium' | 'wide')
                                      }
                                      size="xs"
                                      ariaLabel="Q08 Time Offset Bracket"
                                      options={[
                                        { value: 'narrow', label: '±2 min (-2,-1,0,1,2)' },
                                        { value: 'medium', label: '±10 min (-10,-5,0,5,10)' },
                                        { value: 'wide', label: '±30 min (-30,-15,0,15,30)' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-[#8B8275] mb-1">
                                      Scenario Budget
                                    </label>
                                    <CustomSelect
                                      value={q08ExpBudget}
                                      onChange={(v) => setQ08ExpBudget(v as '6' | '12' | '20')}
                                      size="xs"
                                      ariaLabel="Q08 Scenario Budget"
                                      options={[
                                        { value: '6', label: '6 Scenarios' },
                                        { value: '12', label: '12 Scenarios' },
                                        { value: '20', label: '20 Scenarios' },
                                      ]}
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-[#8B8275] mb-1">
                                      Usage Policy Tier
                                    </label>
                                    <CustomSelect
                                      value={q08ExpUsageTier}
                                      onChange={(v) =>
                                        setQ08ExpUsageTier(
                                          v as 'analytical' | 'diagnostic' | 'experimental'
                                        )
                                      }
                                      size="xs"
                                      ariaLabel="Q08 Usage Policy Tier"
                                      options={[
                                        { value: 'analytical', label: 'analytical' },
                                        { value: 'diagnostic', label: 'diagnostic' },
                                        { value: 'experimental', label: 'experimental' },
                                      ]}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={runQ07Q08ExperimentProbe}
                                    disabled={q08ExpRunning}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
                                  >
                                    <FlaskConical className="h-3 w-3" />
                                    <span>
                                      {q08ExpRunning
                                        ? 'Running Q07–Q08 Scenario Probe...'
                                        : 'Run Q07–Q08 Scenario & Uncertainty Probe (0 Live API Calls)'}
                                    </span>
                                  </button>
                                  {q08ExpError && (
                                    <span className="text-[11px] text-[#7A3E36]">{q08ExpError}</span>
                                  )}
                                </div>

                                {q08ExpResult && (
                                  <div className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 space-y-1.5 font-mono text-[10px]">
                                    <div className="text-[#3D3830]">
                                      cacheIdentityHash={String(q08ExpResult.cacheIdentityHash ?? '').slice(0, 16)}… · scenariosEvaluated={q08ExpResult.stressTesting?.scenariosEvaluatedCount ?? 0} · apiCallsMade={q08ExpResult.apiCallsMade} · baselineMutated={String(q08ExpResult.baselineMutated)} · canonicalComposites=null
                                    </div>
                                    <div className="text-[#5C5449]">
                                      Buckets: A={q08ExpResult.robustNatalCore?.countsByBucket?.A_robust_core ?? 0} · B={q08ExpResult.robustNatalCore?.countsByBucket?.B_stable_and_conditional ?? 0} · C={q08ExpResult.robustNatalCore?.countsByBucket?.C_sensitive ?? 0} · D={q08ExpResult.robustNatalCore?.countsByBucket?.D_indeterminate ?? 0}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {sec.key === 'q08_05_projections_and_consumers' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="text-[#3D3830]">
                                  20 Projections: {Object.keys(allProjections).join(', ')}
                                </div>
                                <div className="text-[#5C5449]">
                                  7 Downstream Consumer Views: {Object.keys(q07Shared.downstreamConsumerViews ?? {}).join(', ')}
                                </div>
                                <div className="text-[#2D6A4F]">
                                  3-Tier Bytes: Focused={byteSizes.focusedConsumptionBytes ?? 0} B &lt; Normalized={byteSizes.normalizedCanonicalBytes ?? 0} B &lt; Expanded={byteSizes.expandedForensicBytes ?? 0} B
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* DEV07: K08 Functional Deliverability & K09 Temporal Intelligence */}
          {(result.k08Deliverability || result.k09TemporalIntelligence) && (() => {
            const k08 = result.k08Deliverability ?? {};
            const k09 = result.k09TemporalIntelligence ?? {};
            const dev07Shared = result.k08K09SharedMetadata ?? {};
            const k08Bytes = dev07Shared.k08ThreeTierByteSizes ?? {};
            const k09Bytes = dev07Shared.k09ThreeTierByteSizes ?? {};
            const k08Domains = Object.values(k08.domainDeliverability ?? {}) as any[];
            const k08ActiveFingerprints = (k08.natalDeliverabilitySignature?.fingerprints ?? []).filter(
              (f: any) => f.active
            );
            const k09ActiveFingerprints = (k09.fingerprints ?? []).filter((f: any) => f.active);
            const k09ActiveStack = k09.activeStack ?? {};
            const k09Domains = Object.values(k09.domainTemporalMatrix?.domains ?? {}) as any[];
            const k09Transits = (k09.transitStates ?? []) as any[];
            const k09Disclosures = (k09.ephemerisCapabilities?.capabilityDisclosureTags ?? []) as string[];
            const bridges = Object.values(dev07Shared.productBridges ?? {}) as any[];

            const dev07Sections = [
              {
                key: 'dev07_01_k08_domains_and_nds',
                title: '1. K08 Natal Deliverability — 9 Life Domains, NDS (12) & 20 Products',
                badge: `${k08Domains.length} domains · ${k08ActiveFingerprints.length} active fingerprints · ${(k08.bottlenecks ?? []).length} bottlenecks`,
              },
              {
                key: 'dev07_02_k09_dasha_and_transits',
                title: '2. K09 Chronology, 5-Level Vimshottari & Offline Astronomical Ephemeris',
                badge: `${(k09.clockRegistry ?? []).length} clocks · ${k09Transits.length} transit states · ${k09Disclosures[0] ?? 'ephemeris_ok'}`,
              },
              {
                key: 'dev07_03_k09_dtss_atw_sensitivity',
                title: '3. K09 Dynamic Domain Matrix, Dual-Channel ATWs F(t), W_core & Sensitivity',
                badge: `${k09Domains.length} dynamic domains · ${(k09.analyticalTemporalWindows ?? []).length} ATWs · ${k09ActiveFingerprints.length} temporal fingerprints`,
              },
              {
                key: 'dev07_04_split_cache_and_bridges',
                title: '4. DEV07 Split Natal/Temporal Cache, 3-Tier Bytes & 4 Product Bridges',
                badge: `${bridges.length} product bridges · R05=${dev07Shared.r05RulesCount ?? 0} · R06=${dev07Shared.r06RulesCount ?? 0}`,
              },
            ];

            return (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-[#3D3830]">
                      DEV07 — K08 Functional Deliverability &amp; K09 Temporal Intelligence
                    </div>
                    <p className="text-[11px] text-[#5C5449]">
                      Split Natal/Temporal Caching · Offline Meeus Sun/Moon + Outer-Planet Disclosure · Read-Only Product Bridges · Empirical Status: {String(dev07Shared.empiricalStatus ?? 'not_validated')}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#5C5449] tabular-nums">
                    {dev07Shared.pipelineVersion ?? 'k08_k09.pipeline.1.0'} · k08K09Ms={result.runtimeTelemetry.analyticalKernelStageDurationsMs?.k08K09Ms ?? '—'}ms
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Natal Cache Hash</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(dev07Shared.natalCacheIdentityHash ?? '').slice(0, 12) || '—'}…
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Temporal Cache Hash</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(dev07Shared.temporalCacheIdentityHash ?? '').slice(0, 12) || '—'}…
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Target Date (UTC)</div>
                    <div className="text-[#3D3830] font-medium mt-0.5">
                      {String(dev07Shared.referenceDateIso ?? '—').slice(0, 10)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">K08 3-Tier (F &lt; N &lt; E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(k08Bytes.tier1Bytes)} &lt; {formatKb(k08Bytes.tier2Bytes)} &lt; {formatKb(k08Bytes.tier3Bytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">K09 3-Tier (F &lt; N &lt; E)</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      {formatKb(k09Bytes.tier1Bytes)} &lt; {formatKb(k09Bytes.tier2Bytes)} &lt; {formatKb(k09Bytes.tier3Bytes)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2">
                    <div className="font-sans text-[10px] text-[#8B8275]">Immutability Lock</div>
                    <div className="text-[#2D6A4F] font-medium mt-0.5">
                      natal={String(dev07Shared.natalImmutabilityVerified === true)} · up={String(dev07Shared.upstreamImmutabilityVerified === true)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {dev07Sections.map((sec) => {
                    const isOpen = Boolean(expandedKernelSections[sec.key]);
                    return (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() => toggleKernelSection(sec.key)}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F1ECE3]/60 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-[#3D3830]">
                            {isOpen ? (
                              <ChevronDown className="h-3.5 w-3.5 text-[#8B8275]" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5 text-[#8B8275]" />
                            )}
                            <span>{sec.title}</span>
                          </div>
                          <span className="font-mono text-[10px] text-[#5C5449] tabular-nums">
                            {sec.badge}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="border-t border-[#3D3830]/10 px-3.5 py-3 text-[11px] text-[#5C5449] space-y-2.5">
                            {sec.key === 'dev07_01_k08_domains_and_nds' && (
                              <div className="space-y-2">
                                <div className="font-mono text-[10px] text-[#3D3830]">
                                  k08CompleteHash={String(k08.k08CompleteHash ?? '').slice(0, 16)}… · canonicalUniversalDeliverabilityScore=null · Active Fingerprints ({k08ActiveFingerprints.length}): {k08ActiveFingerprints.map((f: any) => f.fingerprintId).join(', ') || 'none'}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Domain</th>
                                        <th className="py-1 pr-2">Deliverability Summary</th>
                                        <th className="py-1 pr-2">Subfunctions</th>
                                        <th className="py-1 pr-2">Resilience Note</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {k08Domains.map((dom: any) => (
                                        <tr key={dom.domain} className="border-b border-[#3D3830]/5">
                                          <td className="py-1 pr-2 text-[#3D3830]">{dom.domain}</td>
                                          <td className="py-1 pr-2">{dom.functionalDeliverabilitySummary ?? '—'}</td>
                                          <td className="py-1 pr-2">{(dom.subfunctions ?? []).length}</td>
                                          <td className="py-1 pr-2">{dom.structuralResilienceNote ?? '—'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'dev07_02_k09_dasha_and_transits' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="text-[#3D3830]">
                                  Active 5-Level Vimshottari Stack: MD={k09ActiveStack.mahadasha ?? '—'} / AD={k09ActiveStack.antardasha ?? '—'} / PD={k09ActiveStack.pratyantardasha ?? '—'} / SD={k09ActiveStack.sookshma ?? '—'} / PR={k09ActiveStack.prana ?? '—'}
                                </div>
                                <div className="text-[#7A3E36]">
                                  Ephemeris Capability Disclosures: {k09Disclosures.join(', ') || 'none'}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {k09Transits.slice(0, 9).map((ts: any) => (
                                    <div
                                      key={ts.planet}
                                      className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5"
                                    >
                                      <span className="text-[#3D3830] font-medium">{ts.planet}</span>:{' '}
                                      {ts.availability !== 'unavailable' && typeof ts.longitudeDeg === 'number'
                                        ? `${ts.longitudeDeg.toFixed(4)}° (${ts.sign ?? '—'}) · motion=${typeof ts.dailyMotionDegPerDay === 'number' ? ts.dailyMotionDegPerDay.toFixed(3) : '—'}°/d · ${ts.availability}`
                                        : `${ts.availability ?? 'unavailable'} (${ts.disclosureNote ?? 'missing_ephemeris'})`}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {sec.key === 'dev07_03_k09_dtss_atw_sensitivity' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="text-[#3D3830]">
                                  k09TemporalHash={String(k09.k09TemporalHash ?? '').slice(0, 16)}… · canonicalUniversalActivationScore=null · Robust Core W_core Targets ({(k09.sensitivityReport?.robustCoreTargetsWCore ?? []).length}): {(k09.sensitivityReport?.robustCoreTargetsWCore ?? []).join(', ') || 'none'}
                                </div>
                                <div>
                                  Active Temporal Fingerprints ({k09ActiveFingerprints.length}): {k09ActiveFingerprints.map((f: any) => f.fingerprintId).join(', ') || 'none'} · Conflicts={k09.conflictReconciliationLedger?.totalConflicts ?? 0}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left font-mono text-[10px] tabular-nums">
                                    <thead>
                                      <tr className="border-b border-[#3D3830]/10 text-[#8B8275]">
                                        <th className="py-1 pr-2">Domain</th>
                                        <th className="py-1 pr-2">Dynamic Qualification</th>
                                        <th className="py-1 pr-2">K08 Baseline (Read-Only)</th>
                                        <th className="py-1 pr-2">Support / Constraint Signals</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {k09Domains.map((dom: any) => (
                                        <tr key={dom.domain} className="border-b border-[#3D3830]/5">
                                          <td className="py-1 pr-2 text-[#3D3830]">{dom.domain}</td>
                                          <td className="py-1 pr-2">{dom.dynamicTemporalQualification ?? '—'}</td>
                                          <td className="py-1 pr-2">{dom.k08NatalDeliverabilityStatus ?? '—'}</td>
                                          <td className="py-1 pr-2">
                                            {(dom.activeSupportSignals ?? []).length}S / {(dom.activeConstraintSignals ?? []).length}C
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {sec.key === 'dev07_04_split_cache_and_bridges' && (
                              <div className="space-y-2 font-mono text-[10px]">
                                <div className="text-[#2D6A4F]">
                                  zeroNodeBuiltins={String(dev07Shared.zeroNodeBuiltins)} · zeroLlmCalls={String(dev07Shared.zeroLlmCalls)} · zeroLiveApiCalls={String(dev07Shared.zeroLiveApiCalls)} · zeroDatabaseWrites={String(dev07Shared.zeroDatabaseWrites)}
                                </div>
                                <div className="text-[#3D3830]">
                                  K08 Products={dev07Shared.k08ProductsCount ?? 20} · K09 Products={dev07Shared.k09ProductsCount ?? 24} · K08 Laws={dev07Shared.k08LawsCount ?? 20} · K09 Laws={dev07Shared.k09LawsCount ?? 24}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {bridges.map((br: any) => (
                                    <div
                                      key={br.bridgeId}
                                      className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5"
                                    >
                                      <div className="text-[#3D3830] font-medium">
                                        {br.bridgeId} (readOnly={String(br.readOnly)}, composites=null)
                                      </div>
                                      <div className="font-sans text-[10px] text-[#5C5449] mt-0.5">
                                        {br.guidance}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Canonical Strength Engine Diagnostics & Verification Laboratory (S10) */}
      <CanonicalStrengthDiagnosticsPanel
        getAccessToken={getAccessToken}
        diagnostics={result?.canonicalStrengthDiagnostics ?? null}
        layerB={result ? (result.layerB as unknown as Record<string, unknown>) : null}
        layerA={result ? (result.layerA as unknown as Record<string, unknown>) : null}
        filePrefix={filePrefix}
        onDownloadExpandedBundle={(bundle) =>
          triggerJsonDownload(`${filePrefix}-canonical-strength-expanded-diagnostic.json`, bundle)
        }
      />
    </section>
  );
};

export default V2ChartEngineLaboratory;
