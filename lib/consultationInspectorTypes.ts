/**
 * Shared Consultation Intelligence Inspector Contract (Phase 02B)
 *
 * Used by:
 * - Server trace builder (`server/services/consultationInspector.ts`)
 * - Server pipeline logger (`server/services/pipelineLogger.ts`)
 * - Admin lookup endpoint (`GET /api/admin/consultation-inspector`)
 * - Shared UI Inspector (`components/admin/ConsultationInspectorView.tsx`)
 * - Testing Studio (`components/admin/companions/CompanionTestingStudio.tsx`)
 * - In-conversation Admin Drawer (`components/app/ChatWorkspace.tsx`)
 *
 * Pure TypeScript — zero Node-only or browser-only imports.
 */

export type InspectorExportMode = 'privacy_safe' | 'full_admin';

export type InspectorConfigSource =
  | 'code_default'
  | 'env_default'
  | 'db_override'
  | 'preset_override'
  | 'mode_recipe'
  | 'companion_v2'
  | 'dynamic_context'
  | 'unknown';

export interface InspectorTruncatedField {
  field: string;
  originalChars: number;
  storedChars: number;
  reason: string;
}

export interface InspectorTemporalHorizon {
  scope?: string;
  startDateIso: string;
  endDateIso: string;
  comparisonLabels?: string[];
  retrospectiveDateIso?: string | null;
  horizonMonths?: number;
  anchorYear?: number | null;
  reason?: string;
}

export interface InspectorProfilePiiContext {
  name?: string | null;
  shortName?: string | null;
  birthDate?: string | null;
  birthTime?: string | null;
  birthCity?: string | null;
  birthState?: string | null;
  birthCountry?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  currentCity?: string | null;
  currentState?: string | null;
  currentCountry?: string | null;
  email?: string | null;
  userId?: string | null;
  profileId?: string | null;
  conversationId?: string | null;
  messageId?: string | null;
}

export interface DirectCiInspectorDiagnostics {
  executionPath: 'direct_ci' | 'legacy_o01_o12';
  masterPrompt: {
    slug: string | null;
    category: string | null;
    version: number | string | null;
    updatedAt: string | null;
    source: 'db_master_prompt' | 'override' | 'missing' | 'inactive' | 'error';
    charCount: number;
    contentHash: string | null;
  };
  ciBundle: {
    representation: 'micro' | 'domain' | 'full' | null;
    domain: string | null;
    loadStatus:
      | 'hit_memory'
      | 'hit_supabase'
      | 'rendered_on_demand'
      | 'override_fixture'
      | 'missing_or_null'
      | 'error';
    natalChars: number;
    temporalChars: number;
    includesTemporal: boolean;
    temporalDateIso: string | null;
  };
  snapshot: {
    natalCacheIdentityHash: string | null;
    engineBundleVersion: string | null;
    bridgeStatus: string | null;
    freshnessStatus: 'fresh' | 'override' | 'unavailable';
    profileUpdatedAt: string | null;
    analyticalUpdatedAt: string | null;
  };
  temporalCoverage: {
    source: 'temporal_sheet_044' | 'daily_transits_gochar' | 'both' | 'none';
    targetDateIso: string;
    gocharIncluded: boolean;
    temporalSheetIncluded: boolean;
    timingWidgetsCount: number;
  };
  additionalRetrieval: {
    used: boolean;
    items: string[];
  };
  fallback: {
    used: boolean;
    reason: string | null;
    strictNoLegacyFallback: boolean;
    legacySlicesSubstituted: boolean;
  };
}

export interface AdaptiveCiPromptComponent {
  order: number;
  source:
    | 'db_prompt'
    | 'code_default'
    | 'engine_override'
    | 'ci_snapshot_044'
    | 'runtime_context'
    | 'guide_rules'
    | 'override';
  key: string;
  label: string;
  slug: string | null;
  versionOrHash: string | null;
  role: string;
  charCount: number;
  approxTokens: number;
  deduplicated?: boolean;
  truncated: false;
}

export interface AdaptiveCiInjectedEvidenceBlock {
  text: string | null;
  sha256: string | null;
  originalChars: number;
  storedChars: number;
  isTruncated: boolean;
}

export interface AdaptiveCiInjectedEvidence {
  capturedAtUtcIso: string;
  captureKind: 'verbatim_consultation_time';
  mode: 'micro';
  source:
    | 'hit_memory'
    | 'hit_supabase'
    | 'rendered_on_demand'
    | 'override_fixture'
    | 'missing_or_null'
    | 'error';
  targetDateIso: string;
  natalCacheIdentityHash: string | null;
  engineBundleVersion: string | null;
  natalMd: AdaptiveCiInjectedEvidenceBlock;
  temporalMd: AdaptiveCiInjectedEvidenceBlock;
  gocharFeed: AdaptiveCiInjectedEvidenceBlock | null;
  partnerSupplement: AdaptiveCiInjectedEvidenceBlock | null;
}

export interface AdaptiveCiInspectorDiagnostics {
  executionPath: 'adaptive_ci';
  jevRouting: {
    source:
      | 'jev'
      | 'greeting_bypass'
      | 'disabled'
      | 'no_eligible_specialists'
      | 'missing_api_key'
      | 'fallback_error'
      | 'fallback_timeout'
      | 'fallback_invalid_response';
    jevAttempted: boolean;
    model: string | null;
    endpoint: string;
    catalogueVersion: string;
    eligibleSlugs: string[];
    rawClassifiedSlugs: string[];
    selectedSpecialistSlugs: string[];
    excludedByLimitSlugs: string[];
    maxSpecialistsApplied: number;
    intent: string;
    legacyIntent: string;
    fluency: string;
    nativeConfidence: {
      primarySpecialist: number | null;
      secondarySpecialist: number | null;
      intent: number | null;
      fluency: number | null;
    } | null;
    latencyMs: number;
    routingCallsCount: number;
    estimatedCostUsd: number | null;
    costBasis: 'reported' | 'unavailable';
    fallbackUsed: boolean;
    fallbackReason: string | null;
    error: string | null;
    historyTurnsCount: number;
    questionLength?: number;
    rawResponse?: unknown;
  };
  readiness: {
    ready: boolean;
    blockedReason: string | null;
    masterPromptSlug: string | null;
    generalCartridgeSlug: string | null;
    outputFormatSlug: string | null;
    outputFormatSource: 'guide_override' | 'global_default' | 'missing';
    specialistWarnings: string[];
  };
  promptAssembly: {
    totalChars: number;
    totalApproxTokens: number;
    promptBudgetWarnChars: number;
    promptBudgetWarning: boolean;
    anySilentTruncation: false;
    components: AdaptiveCiPromptComponent[];
    duplicateWarnings: string[];
    disabledOrBypassedModules: string[];
    compatibilityWarnings: string[];
  };
  ciEvidence: {
    representation: 'micro' | null;
    loadStatus:
      | 'hit_memory'
      | 'hit_supabase'
      | 'rendered_on_demand'
      | 'override_fixture'
      | 'missing_or_null'
      | 'error';
    natalChars: number;
    temporalChars: number;
    includesTemporal: boolean;
    temporalDateIso: string;
    gocharIncluded: boolean;
    partnerSupplementIncluded: boolean;
    natalCacheIdentityHash: string | null;
    engineBundleVersion: string | null;
    bridgeStatus: string | null;
    freshnessStatus: 'fresh' | 'override' | 'unavailable';
    profileUpdatedAt: string | null;
    analyticalUpdatedAt: string | null;
    legacyChartEvidenceInjected: false;
  };
  execution: {
    modelUsed: string | null;
    requestedModel?: string | null;
    reasoningCallsCount: number;
    continuationCallsCount: number;
    routingLatencyMs: number;
    prepLatencyMs?: number | null;
    reasoningLatencyMs: number;
    totalLatencyMs: number;
    tokensIn: number;
    tokensOut: number;
    cachedTokens: number | null;
    reasoningTokens: number | null;
    reasoningEffortRequested?: 'none' | 'auto' | 'low' | 'medium' | 'high';
    reasoningPayloadSent?: Record<string, unknown> | null;
    reasoningFallbackApplied?: boolean;
    reasoningFallbackReason?: string | null;
    reasoningChars?: number | null;
    maxOutputTokens?: number | null;
    costUsd: number | null;
    costBasis: 'reported' | 'estimated' | 'unavailable';
    finishReason: string | null;
    nativeFinishReason?: string | null;
    httpStatus?: number | null;
    providerErrorBody?: string | null;
    failureStage?: 'routing' | 'prep' | 'pre_stream' | 'streaming' | 'persistence' | null;
    blocked: boolean;
    aborted: boolean;
    leakIntercepted: boolean;
    creditsCharged: number;
    creditsRefunded?: number;
    billingStatus?: 'not_charged' | 'refunded' | 'charged';
    pipelineLogId?: string | null;
  };
  /** Admin-only verbatim chart evidence actually injected into this specific consultation (never regenerated). */
  injectedEvidence?: AdaptiveCiInjectedEvidence | null;
}

export interface ConsultationInspectorTrace {
  schemaVersion: 'cc_inspector.1.0';
  capturedAt: string;
  storageSource?: 'supabase' | 'memory' | 'live_studio';
  traceCompleteness: 'complete' | 'partial' | 'unavailable';
  unavailableReasons: string[];
  truncatedFields: InspectorTruncatedField[];
  directCiDiagnostics?: DirectCiInspectorDiagnostics | null;
  adaptiveCiDiagnostics?: AdaptiveCiInspectorDiagnostics | null;

  overview: {
    conversationId: string | null;
    messageId: string | null;
    pillar: 'council' | 'companion' | 'clarity';
    actorSlug: string;
    actorDisplayName: string;
    tradition:
      | 'vedic'
      | 'western'
      | 'cross_tradition'
      | 'tarot'
      | 'numerology'
      | 'pedagogical'
      | 'clarity';
    activeMethodology: string | null;
    executionMode: string;
    orchestrationApplicable: boolean;
    depth: string | null;
    depthRationale: string | null;
    archetypeIds: string[];
    temporalScope: string | null;
    temporalHorizon: InspectorTemporalHorizon | null;
    toolsInvokedCount: number;
    coverageRatio: number | null;
    investigationPasses: number | null;
    adjudicationStatusLabel: string;
    modelCalls: number;
    totalLatencyMs: number;
    firstDoneLatencyMs?: number | null;
    tokensIn: number;
    tokensOut: number;
    estimatedCostUsd: number | null;
    costEstimationNote: string;
    snapshotStatus: {
      bridgeStatus: string;
      legacyFallbackUsed: boolean;
      snapshotSliceFallbackCount: number;
      provenanceLabel: string | null;
      birthTimePrecision: string | null;
      trustCeiling: string | null;
    };
    actionTaken: string;
    modelUsed: string | null;
    creditsCharged: number | null;
  };

  questionUnderstanding: {
    originalQuestion: string;
    resolvedContextNote: string | null;
    classifiedIntent: string | null;
    classifiedDomain: string | null;
    detectedFluency: string | null;
    decompositionSource: string | null;
    analyticalObjectives: string[];
    archetypeIds: string[];
    archetypeLabels: string[];
    propositions: Array<{
      propositionId: string;
      title: string;
      domain: string;
      statement: string;
      targetHouses: number[];
      targetSubjects: string[];
      targetDivisions: string[];
      requiredEvidenceTypes: string[];
    }>;
    targetedHouses: number[];
    targetedPlanetsOrSubjects: string[];
    targetedDivisions: string[];
    temporalScope: string | null;
    temporalHorizon: InspectorTemporalHorizon | null;
    clarificationDecision: {
      action: string;
      kind?: string | null;
      trapId?: string | null;
      bypassClarification?: boolean;
      reason?: string | null;
    } | null;
    depth: string | null;
    depthRationale: string | null;
  };

  investigationPlanning: {
    selectedMethodologicalProfiles: string[];
    focusedLens: string | null;
    mandatoryRequirements: Array<{
      id: string;
      label: string;
      category: string;
      minDepth: string;
      status: string;
      toolsAttempted: string[];
      note?: string;
    }>;
    optionalProbes: Array<{
      id: string;
      label: string;
      recommendedToolId?: string;
      status: string;
      reason: string;
      marginalValueEstimate?: number;
    }>;
    plannedTools: Array<{
      toolId: string;
      retrievalDepth: string;
      reason: string;
      requirementId?: string;
      argsSummary?: Record<string, unknown>;
    }>;
    budgetConstraints: {
      executionMode?: string;
      depth?: string;
      toolCeiling?: number;
      aiCallCeiling?: number;
      toolsUsed?: number;
      aiCallsUsed?: number;
      refineRequired?: boolean;
      boundedFollowUpLimit?: number;
      boundedFollowUpUsed?: number;
    } | null;
    excludedRequirementsNotes: string[];
  };

  evidenceAndTools: {
    toolExecutions: Array<{
      stepIndex: number;
      toolId: string;
      retrievalDepth: string;
      status: string;
      ok: boolean;
      cacheTier: string;
      latencyMs: number;
      findingsAdded: number;
      reason: string;
      limitations: string[];
      args?: Record<string, unknown>;
    }>;
    establishedFindings: Array<{
      id: string;
      propositionRef: string;
      methodologyRef: string;
      chartFrame: string;
      direction: string;
      qualificationStatus: string;
      observation: string;
      analyticalClaim: string;
      evidenceRefs: string[];
      limitations: string[];
      isProvisional: boolean;
    }>;
    evidenceInventory: {
      evidenceIdsCount: number;
      sampleEvidenceIds: string[];
      ruleRefs: string[];
      snapshotBridgeStatus: string;
      legacyFallbackActive: boolean;
      provenanceNotes: string[];
    } | null;
    dependabilityProfile: {
      birthTimePrecision: string;
      sensitivityRiskDowngrade: boolean;
      bridgeStatus: string;
      legacyFallbackUsed: boolean;
      provenanceLabel: string;
      trustCeiling: string;
      provisionalTags: string[];
      disclosures: string[];
    } | null;
    investigationFrontier: Array<{
      id: string;
      label: string;
      status: string;
      recommendedToolId?: string;
      recommendedDepth?: string;
      reason: string;
      marginalValueEstimate: number;
    }>;
    excludedEvidence: Array<{
      source: string;
      reason: string;
      status: string;
    }>;
    coverageRatio: number | null;
    mavStopped: boolean | null;
    mavStoppedReason: string | null;
    deterministicArtifacts?: {
      kind:
        | 'tarot'
        | 'numerology'
        | 'learn_astrology'
        | 'clarity'
        | 'astrology_intake'
        | 'stage1_gate'
        | 'report_followup'
        | 'studio_preview'
        | 'astrology_direct';
      tarotSpread?: {
        spreadType?: string;
        cards: Array<{ name: string; position: string; reversed?: boolean }>;
      } | null;
      numerologySummary?: string | null;
      chartSystemsInjected?: string[];
      dailyTransitsInjected?: boolean;
      note?: string | null;
    } | null;
  };

  lensesAndAdjudication: {
    blindLenses: Array<{
      lensId: string;
      lensTitle: string;
      methodologyFocus: string;
      ok: boolean;
      summary: string;
      tokensIn: number;
      tokensOut: number;
      latencyMs: number;
      error?: string;
    }>;
    contradictionLedger: Array<{
      conflictId?: string;
      conflictFamily: string;
      severity?: string;
      rationale: string;
      resolutionStatus?: string;
    }>;
    counterAnalysis: {
      executed: boolean;
      challengesCount: number;
      challenges: Array<{
        challengeId: string;
        propositionId: string;
        category: string;
        severity: string;
        disconfirmingHypothesis: string;
        challengeOutcome: string;
        impactedVerdictFloor?: string;
        rationale: string;
      }>;
      llmCritiqueSummary: string | null;
      materialDowngradesTriggered: number;
      tokensIn: number;
      tokensOut: number;
      latencyMs: number;
    } | null;
    boundedFollowUpExecuted: boolean;
    k10Verdicts: Array<{
      propositionId: string;
      title: string;
      initialVerdict: string;
      adjudicatedVerdict: string;
      verdictChanged: boolean;
      constraints: string[];
      limitations: string[];
      supportingEvidenceIds?: string[];
      constrainingEvidenceIds?: string[];
      prerequisiteGates?: string[];
      downgradeReasons?: string[];
    }>;
    k10SummaryCounts: Record<string, number> | null;
    dependabilityDisclosures: string[];
  };

  expressionAndConfig: {
    isrEvidenceBrief: string | null;
    isrEvidenceBriefMeta: {
      isTruncated: boolean;
      originalChars: number;
      storedChars: number;
      totalEstablishedFindings: number;
      selectedFindingsCount: number;
      selectedFindingIds: string[];
      omittedFindingsCount: number;
      lensTextTruncatedCount: number;
    } | null;
    expressSystemPrompt: string | null;
    expressPromptMeta: {
      isTruncated: boolean;
      originalChars: number;
      storedChars: number;
      label:
        | 'complete_exact_prompt'
        | 'truncated_stored_prompt'
        | 'preview_only'
        | 'unavailable';
    };
    finalResponse: string | null;
    groundedCitations: Array<{
      uri: string;
      displayLabel: string;
      kind: string;
      sliceKey?: string;
      viewId?: string;
    }>;
    verificationWarnings: string[];
    leakIntercepted: boolean;
    activeContracts: {
      languageSlug?: string | null;
      outputSlug?: string | null;
      responseLength?: string | null;
      toneMode?: string | null;
      chatStyle?: string | null;
      advisoryMode?: string | null;
      verificationMode?: string | null;
      astrologicalMemoryMode?: string | null;
      familiarityMode?: string | null;
      familiarityCeiling?: string | number | null;
    };
    configurationProvenance: {
      sourcesPrecedenceNote: string;
      settingsProvenance: Record<string, InspectorConfigSource>;
      effectiveModels: {
        consultationModel: string | null;
        stageModels?: Record<string, string> | null;
        activeModelUsed: string | null;
        temperature?: number | null;
        maxOutputTokens?: number | null;
      };
      promptSections: Array<{
        key: string;
        label: string;
        source: InspectorConfigSource;
        charCount: number;
        estimatedTokens?: number;
        preview?: string;
      }>;
      companionConfig?: {
        slug: string;
        name: string;
        v2PublishedVersion?: number | null;
        layersLoaded?: string[];
        nuancesTriggered?: Array<{ id: string; title: string; priority: number }>;
        dialoguesTriggered?: Array<{ id: string; scenario: string }>;
        astrologyGateDecision?: Record<string, unknown>;
        memorySources?: string[];
        capsuleApplied?: boolean;
        capsuleTokens?: number;
      } | null;
      memoryAndContinuitySummary: {
        useFullProfileMemory: boolean;
        memoryMode?: string | null;
        memorySources: string[];
        historyMessagesCount: number;
        contextIncludedNote: string;
      };
    };
  };

  performance: {
    stageTelemetry: Array<{
      stageKey: string;
      label: string;
      status: string;
      latencyMs: number;
      tokensIn: number;
      tokensOut: number;
      modelUsed?: string | null;
      notes?: string;
    }>;
    totalLatencyMs: number;
    firstDoneLatencyMs?: number | null;
    modelCallCount: number;
    modelLatencyMs: number | null;
    appAndRetrievalLatencyMs: number | null;
    tokensIn: number;
    tokensOut: number;
    estimatedCostUsd: number | null;
    toolExecutionCount: number;
    repeatedOrRedundantTools: string[];
    fallbackExecutionNotes: string[];
    budgetLimitations: string[];
    earlyStoppingReason: string | null;
    errorsAndDegradedNotes: string[];
    cloudflareCpuNote: string;
  };

  privacyMetadata: {
    exportMode: InspectorExportMode;
    redactedCategories: string[];
    remainingLimitations: string[];
    containsSensitiveConsultationData: boolean;
    profilePiiContext?: InspectorProfilePiiContext;
  };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function scrubOperationalSecretsFromString(raw: string): string {
  if (!raw) return '';
  return String(raw)
    .replace(/\b(sk-[A-Za-z0-9_-]{12,})\b/g, '[REDACTED_KEY]')
    .replace(
      /\b(rk_[A-Za-z0-9_-]{12,}|pk_[A-Za-z0-9_-]{12,}|whsec_[A-Za-z0-9_-]{10,}|re_[A-Za-z0-9_-]{12,}|sb_secret_[A-Za-z0-9_-]{10,})\b/g,
      '[REDACTED_KEY]'
    )
    .replace(/(Authorization\s*:\s*Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED_TOKEN]')
    .replace(/\bBearer\s+[A-Za-z0-9._-]{16,}\b/g, 'Bearer [REDACTED_TOKEN]')
    .replace(
      /\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{8,}\b/g,
      '[REDACTED_JWT]'
    );
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function buildBirthDateVariants(iso: string | null | undefined): string[] {
  const clean = String(iso || '').trim();
  if (!clean) return [];
  const out = new Set<string>([clean]);
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (m) {
    const year = m[1];
    const monthIdx = Number(m[2]) - 1;
    const dayNum = Number(m[3]);
    const monthFull = MONTH_NAMES[monthIdx];
    const monthShort = monthFull ? monthFull.slice(0, 3) : '';
    if (monthFull) {
      out.add(`${dayNum} ${monthFull} ${year}`);
      out.add(`${m[3]} ${monthFull} ${year}`);
      out.add(`${monthFull} ${dayNum}, ${year}`);
      out.add(`${dayNum} ${monthShort} ${year}`);
      out.add(`${monthShort} ${dayNum}, ${year}`);
    }
    out.add(`${m[3]}/${m[2]}/${year}`);
    out.add(`${m[2]}/${m[3]}/${year}`);
  }
  return Array.from(out).filter((v) => v.length >= 4);
}

function buildBirthTimeVariants(hhmm: string | null | undefined): string[] {
  const clean = String(hhmm || '').trim();
  if (!clean) return [];
  const out = new Set<string>([clean]);
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(clean);
  if (m) {
    const h = Number(m[1]);
    const min = m[2];
    if (h >= 0 && h <= 23) {
      out.add(`${String(h).padStart(2, '0')}:${min}`);
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      out.add(`${h12}:${min} ${period}`);
      out.add(`${h12}:${min}${period.toLowerCase()}`);
    }
  }
  return Array.from(out).filter((v) => v.length >= 4);
}

function redactPiiString(
  raw: string,
  pii: InspectorProfilePiiContext | undefined,
  redactedSet: Set<string>
): string {
  if (!raw) return raw;
  let text = scrubOperationalSecretsFromString(raw);

  // 1. Standard PII patterns (emails, phones, coordinates, explicit memory/context headers)
  const emailMatches = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  if (emailMatches.test(text)) {
    redactedSet.add('email_addresses');
    text = text.replace(emailMatches, '[REDACTED_EMAIL]');
  }

  // Phone-like patterns (+xx xxxx xxxxxx or 10+ digits separated by spaces/dashes)
  const phoneRe = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{3,4}[\s.-]?)\d{3,4}[\s.-]?\d{3,5}\b/g;
  if (/\+\d{1,3}[\s.-]?\d{3,}/.test(text)) {
    redactedSet.add('phone_numbers');
    text = text.replace(phoneRe, (match) => (match.replace(/\D/g, '').length >= 8 ? '[REDACTED_PHONE]' : match));
  }

  // Explicit prompt lines carrying birth / residence / personal memory
  text = text
    .replace(/(Name:\s*)([^\n|]+)/gi, (_m, p1) => {
      redactedSet.add('profile_names');
      return `${p1}[REDACTED_NAME]`;
    })
    .replace(/(Preferred\s+Call\s+Name:\s*)([^\n|]+)/gi, (_m, p1) => {
      redactedSet.add('profile_names');
      return `${p1}[REDACTED_NAME]`;
    })
    .replace(/(Born:\s*)([^\n.]+)/gi, (_m, p1) => {
      redactedSet.add('birth_date_time_location');
      return `${p1}[REDACTED_BIRTH_DETAILS]`;
    })
    .replace(/(CURRENT RESIDENCE \/ LOCATION:\s*)([^\n(]+)/gi, (_m, p1) => {
      redactedSet.add('location_details');
      return `${p1}[REDACTED_LOCATION] `;
    })
    .replace(
      /(USER REAL-LIFE CONTEXT[^\n]*:\n)([\s\S]*?)(?=\n\n---|\n\n[A-Z_ ]{4,}:|$)/g,
      (_m, header) => {
        redactedSet.add('living_context_and_memory');
        return `${header}[REDACTED_PERSONAL_LIFE_CONTEXT]`;
      }
    )
    .replace(
      /(PRIOR SESSION MEMORY[^\n]*:\n)([\s\S]*?)(?=\n\n---|\n\n[A-Z_ ]{4,}:|$)/g,
      (_m, header) => {
        redactedSet.add('living_context_and_memory');
        return `${header}[REDACTED_MEMORY_SNIPPETS]`;
      }
    )
    .replace(
      /(LONGITUDINAL (?:PROFILE|LEARNING|GENERAL) MEMORY[^\n]*:\n)([\s\S]*?)(?=\n\n---|\n\n[A-Z_ ]{4,}:|$)/g,
      (_m, header) => {
        redactedSet.add('living_context_and_memory');
        return `${header}[REDACTED_MEMORY_SNIPPETS]`;
      }
    )
    .replace(
      /(CITED DEEP PROFILE CONTEXT[^\n]*:\n)([\s\S]*?)(?=\n\n---|\n\n[A-Z_ ]{4,}:|$)/g,
      (_m, header) => {
        redactedSet.add('living_context_and_memory');
        return `${header}[REDACTED_DEEP_PROFILE_CONTEXT]`;
      }
    );

  // Geographic coordinates across labeled, paired, JSON, and degree/cardinal formats
  const labeledCoordRe =
    /\b(lat(?:itude)?|lon(?:gitude)?|lng)(?:\s*\/\s*(?:lat(?:itude)?|lon(?:gitude)?|lng))?\s*[:=]\s*-?\d{1,3}(?:\.\d+)?(?:\s*°?\s*[NSEW])?(?:\s*[,;/]\s*-?\d{1,3}(?:\.\d+)?(?:\s*°?\s*[NSEW])?)?/gi;
  if (labeledCoordRe.test(text)) {
    redactedSet.add('coordinates');
    text = text.replace(labeledCoordRe, '$1=[REDACTED_COORD]');
  }

  const jsonCoordRe =
    /("(?:lat(?:itude)?|lon(?:gitude)?|lng)"\s*:\s*)(-?\d{1,3}(?:\.\d+)?)/gi;
  if (jsonCoordRe.test(text)) {
    redactedSet.add('coordinates');
    text = text.replace(jsonCoordRe, '$1"[REDACTED_COORD]"');
  }

  const degreeCoordPairRe =
    /\b\d{1,3}(?:\.\d+)?\s*°\s*[NS]\s*[,;/\s]+\d{1,3}(?:\.\d+)?\s*°\s*[EW]\b/gi;
  if (degreeCoordPairRe.test(text)) {
    redactedSet.add('coordinates');
    text = text.replace(degreeCoordPairRe, '[REDACTED_COORD_PAIR]');
  }

  const parenCoordPairRe =
    /\(\s*-?(?:[0-8]?\d\.\d{3,}|90\.0{3,})\s*,\s*-?(?:1[0-7]\d\.\d{3,}|180\.0{3,}|\d{1,2}\.\d{3,})\s*\)/g;
  if (parenCoordPairRe.test(text)) {
    redactedSet.add('coordinates');
    text = text.replace(parenCoordPairRe, '([REDACTED_COORD], [REDACTED_COORD])');
  }

  const bareDecimalCoordPairRe =
    /(?<![\d.])-?(?:[0-8]?\d\.\d{4,}|90\.0{4,})\s*[,/]\s*-?(?:1[0-7]\d\.\d{4,}|180\.0{4,}|[1-9]?\d\.\d{4,})(?![\d])/g;
  if (bareDecimalCoordPairRe.test(text)) {
    redactedSet.add('coordinates');
    text = text.replace(bareDecimalCoordPairRe, '[REDACTED_COORD], [REDACTED_COORD]');
  }

  // IPv4 / IPv6 addresses
  const ipv4Re = /\b(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}\b/g;
  if (ipv4Re.test(text)) {
    redactedSet.add('ip_addresses');
    text = text.replace(ipv4Re, '[REDACTED_IP]');
  }
  const ipv6Re = /\b(?:[A-F0-9]{1,4}:){3,7}[A-F0-9]{1,4}\b/gi;
  if (ipv6Re.test(text)) {
    redactedSet.add('ip_addresses');
    text = text.replace(ipv6Re, '[REDACTED_IP]');
  }

  if (!pii) return text;

  // 2. Account / Conversation / Profile UUIDs
  const idTokens = [pii.userId, pii.profileId, pii.conversationId, pii.messageId]
    .map((v) => String(v || '').trim())
    .filter((v) => v.length >= 8);
  for (const idTok of idTokens) {
    if (text.includes(idTok)) {
      redactedSet.add('account_and_record_ids');
      text = text.split(idTok).join('[REDACTED_ID]');
    }
  }

  // 3. Profile Email
  if (pii.email && pii.email.trim().length >= 5) {
    const emailRe = new RegExp(escapeRegExp(pii.email.trim()), 'gi');
    if (emailRe.test(text)) {
      redactedSet.add('email_addresses');
      text = text.replace(emailRe, '[REDACTED_EMAIL]');
    }
  }

  // 4. Names & short names (avoid replacing common <3 char words or astrological planet words)
  const ASTRO_RESERVED = new Set([
    'sun',
    'moon',
    'mars',
    'mercury',
    'jupiter',
    'venus',
    'saturn',
    'rahu',
    'ketu',
    'lagna',
    'aries',
    'taurus',
    'gemini',
    'cancer',
    'leo',
    'virgo',
    'libra',
    'scorpio',
    'sagittarius',
    'capricorn',
    'aquarius',
    'pisces',
    'tarot',
    'vedic',
    'self',
    'user',
    'you',
  ]);

  const rawNameTokens = [pii.name, pii.shortName]
    .flatMap((n) => (n ? [n.trim(), ...n.trim().split(/\s+/)] : []))
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !ASTRO_RESERVED.has(t.toLowerCase()));

  const uniqueNames = Array.from(new Set(rawNameTokens)).sort((a, b) => b.length - a.length);
  for (const nm of uniqueNames) {
    const nmRe = new RegExp(`\\b${escapeRegExp(nm)}\\b`, 'gi');
    if (nmRe.test(text)) {
      redactedSet.add('profile_names');
      text = text.replace(nmRe, '[REDACTED_NAME]');
    }
  }

  // 5. Birth dates & times
  for (const d of buildBirthDateVariants(pii.birthDate)) {
    const dRe = new RegExp(escapeRegExp(d), 'gi');
    if (dRe.test(text)) {
      redactedSet.add('birth_date_time_location');
      text = text.replace(dRe, '[REDACTED_BIRTH_DATE]');
    }
  }
  for (const t of buildBirthTimeVariants(pii.birthTime)) {
    const tRe = new RegExp(`\\b${escapeRegExp(t)}\\b`, 'gi');
    if (tRe.test(text)) {
      redactedSet.add('birth_date_time_location');
      text = text.replace(tRe, '[REDACTED_BIRTH_TIME]');
    }
  }

  // 6. Birth & Current Locations (avoid single-letter or generic words)
  const locations = [
    pii.birthCity,
    pii.birthState,
    pii.birthCountry,
    pii.currentCity,
    pii.currentState,
    pii.currentCountry,
  ]
    .map((v) => String(v || '').trim())
    .filter((v) => v.length >= 3 && !ASTRO_RESERVED.has(v.toLowerCase()));

  for (const loc of Array.from(new Set(locations)).sort((a, b) => b.length - a.length)) {
    const locRe = new RegExp(`\\b${escapeRegExp(loc)}\\b`, 'gi');
    if (locRe.test(text)) {
      redactedSet.add('location_details');
      text = text.replace(locRe, '[REDACTED_LOCATION]');
    }
  }

  // 7. Exact known birth coordinates from profile context (including 2-6 decimal representations)
  const rawCoords = [pii.latitude, pii.longitude]
    .map((v) => (v === null || v === undefined ? NaN : Number(v)))
    .filter((n) => Number.isFinite(n));
  const coordVariants = new Set<string>();
  for (const num of rawCoords) {
    const rawStr = String(num);
    if (rawStr.includes('.')) coordVariants.add(rawStr);
    for (const dp of [2, 3, 4, 5, 6]) {
      coordVariants.add(num.toFixed(dp));
    }
  }
  for (const cv of Array.from(coordVariants).sort((a, b) => b.length - a.length)) {
    if (!cv.includes('.') || cv.length < 4) continue;
    const cvRe = new RegExp(`(?<![\\d.])${escapeRegExp(cv)}(?![\\d])`, 'g');
    if (cvRe.test(text)) {
      redactedSet.add('coordinates');
      text = text.replace(cvRe, '[REDACTED_COORD]');
    }
  }

  return text;
}

const COORD_FIELD_KEY_RE = /^(?:lat|latitude|lon|lng|longitude)$/i;

function deepTransformStrings(
  value: unknown,
  transform: (s: string) => string,
  keyName?: string,
  onCoordFieldRedacted?: () => void
): unknown {
  if (value === null || value === undefined) return value;
  if (onCoordFieldRedacted && keyName && COORD_FIELD_KEY_RE.test(keyName)) {
    onCoordFieldRedacted();
    return '[REDACTED_COORD]';
  }
  if (typeof value === 'string') {
    if (keyName === 'profilePiiContext') return '[REDACTED]';
    return transform(value);
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.map((item) => deepTransformStrings(item, transform, undefined, onCoordFieldRedacted));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === 'profilePiiContext') continue;
      out[k] = deepTransformStrings(v, transform, k, onCoordFieldRedacted);
    }
    return out;
  }
  return value;
}

export function prepareInspectorTraceForExport(
  trace: ConsultationInspectorTrace,
  mode: InspectorExportMode
): ConsultationInspectorTrace {
  const pii = trace.privacyMetadata?.profilePiiContext;
  if (mode === 'full_admin') {
    const cleaned = deepTransformStrings(trace, scrubOperationalSecretsFromString) as ConsultationInspectorTrace;
    cleaned.privacyMetadata = {
      exportMode: 'full_admin',
      redactedCategories: ['operational_secrets_only'],
      remainingLimitations: [
        'Full Admin export retains consultation prompts, birth details, memory context, and user messages. Handle and share only with trusted reviewers.',
      ],
      containsSensitiveConsultationData: true,
    };
    return cleaned;
  }

  const redactedSet = new Set<string>();
  const scrubbed = deepTransformStrings(
    trace,
    (s) => redactPiiString(s, pii, redactedSet),
    undefined,
    () => {
      redactedSet.add('coordinates');
    }
  ) as ConsultationInspectorTrace;

  if (scrubbed.overview) {
    if (scrubbed.overview.conversationId) {
      redactedSet.add('account_and_record_ids');
      scrubbed.overview.conversationId = '[REDACTED_CONVERSATION_ID]';
    }
    if (scrubbed.overview.messageId) {
      redactedSet.add('account_and_record_ids');
      scrubbed.overview.messageId = '[REDACTED_MESSAGE_ID]';
    }
  }

  if (scrubbed.expressionAndConfig) {
    if (scrubbed.expressionAndConfig.expressSystemPrompt) {
      redactedSet.add('system_prompts');
      scrubbed.expressionAndConfig.expressSystemPrompt =
        '[REDACTED_SYSTEM_PROMPT_FOR_PRIVACY_SAFE_EXPORT — length/truncation metadata preserved in expressPromptMeta]';
    }
    if (scrubbed.expressionAndConfig.groundedCitations) {
      scrubbed.expressionAndConfig.groundedCitations =
        scrubbed.expressionAndConfig.groundedCitations.map((c) => ({
          ...c,
          uri: c.uri.replace(/profile:[a-z0-9-]+/gi, 'profile:[REDACTED_ID]'),
        }));
    }
    if (scrubbed.expressionAndConfig.configurationProvenance) {
      if (Array.isArray(scrubbed.expressionAndConfig.configurationProvenance.promptSections)) {
        scrubbed.expressionAndConfig.configurationProvenance.promptSections =
          scrubbed.expressionAndConfig.configurationProvenance.promptSections.map((sec) =>
            sec.preview
              ? (() => {
                  redactedSet.add('system_prompts');
                  return { ...sec, preview: '[REDACTED_PROMPT_PREVIEW]' };
                })()
              : sec
          );
      }
      if (scrubbed.expressionAndConfig.configurationProvenance.memoryAndContinuitySummary) {
        const mem = scrubbed.expressionAndConfig.configurationProvenance.memoryAndContinuitySummary;
        mem.contextIncludedNote = `${mem.contextIncludedNote} [Personal memory snippets redacted in privacy-safe export]`;
      }
    }
  }

  if (scrubbed.adaptiveCiDiagnostics?.injectedEvidence) {
    const ie = scrubbed.adaptiveCiDiagnostics.injectedEvidence;
    const redactBlock = (b: AdaptiveCiInjectedEvidenceBlock | null) =>
      b
        ? {
            ...b,
            text: b.text
              ? '[REDACTED_EXACT_INJECTED_EVIDENCE_ADMIN_ONLY — sha256/char counts preserved]'
              : null,
          }
        : null;
    redactedSet.add('injected_evidence_admin_only');
    scrubbed.adaptiveCiDiagnostics.injectedEvidence = {
      ...ie,
      natalMd: redactBlock(ie.natalMd)!,
      temporalMd: redactBlock(ie.temporalMd)!,
      gocharFeed: redactBlock(ie.gocharFeed),
      partnerSupplement: redactBlock(ie.partnerSupplement),
    };
  }

  scrubbed.privacyMetadata = {
    exportMode: 'privacy_safe',
    redactedCategories: Array.from(redactedSet.size > 0 ? redactedSet : ['operational_secrets', 'profile_identifiers', 'system_prompts']),
    remainingLimitations: [
      'Free-text personal anecdotes, third-party names, or indirect identifiers typed manually inside user questions or conversational replies that do not match saved profile fields or standard email/phone patterns may still remain in prose.',
      'Analytical astrological findings (signs, houses, Nakshatras, Dashas, tool results, and K10 verdicts) are intentionally preserved so the bundle remains useful for diagnostic optimization.',
    ],
    containsSensitiveConsultationData: false,
  };

  return scrubbed;
}

export function formatInspectorTraceAsMarkdown(
  rawTrace: ConsultationInspectorTrace,
  mode: InspectorExportMode
): string {
  const t = prepareInspectorTraceForExport(rawTrace, mode);
  const ov = t.overview;
  const qu = t.questionUnderstanding;
  const ip = t.investigationPlanning;
  const ev = t.evidenceAndTools;
  const la = t.lensesAndAdjudication;
  const ex = t.expressionAndConfig;
  const pf = t.performance;

  const lines: string[] = [];
  lines.push(`# CosmicCouncil Consultation Intelligence Diagnostic Bundle`);
  lines.push(`- **Schema**: \`${t.schemaVersion}\` | **Captured At**: \`${t.capturedAt}\` | **Storage**: \`${t.storageSource || 'unknown'}\``);
  lines.push(`- **Trace Completeness**: \`${t.traceCompleteness}\` | **Export Mode**: \`${mode}\`${t.privacyMetadata.containsSensitiveConsultationData ? ' (CONTAINS SENSITIVE CONSULTATION DATA)' : ' (Privacy-Safe Redacted)'}`);
  if (t.privacyMetadata.redactedCategories.length > 0) {
    lines.push(`- **Redacted Categories**: ${t.privacyMetadata.redactedCategories.join(', ')}`);
  }
  if (t.unavailableReasons.length > 0) {
    const noteLabel =
      t.traceCompleteness === 'unavailable'
        ? 'Unavailable / Missing Trace Notes'
        : 'Execution & Completeness Notes';
    lines.push(`- **${noteLabel}**: ${t.unavailableReasons.join(' ; ')}`);
  }
  if (t.truncatedFields.length > 0) {
    lines.push(
      `- **Truncated Content Notice**: ${t.truncatedFields
        .map((tf) => `${tf.field} (${tf.storedChars}/${tf.originalChars} chars — ${tf.reason})`)
        .join(' ; ')}`
    );
  }

  lines.push(`\n## 1. Overview`);
  lines.push(`| Field | Value |`);
  lines.push(`|---|---|`);
  lines.push(`| Pillar / Actor | ${ov.pillar} · ${ov.actorDisplayName} (\`${ov.actorSlug}\`) |`);
  lines.push(`| Tradition / Methodology | ${ov.tradition} · ${ov.activeMethodology || 'n/a'} |`);
  lines.push(`| Execution Mode | \`${ov.executionMode}\` (Orchestration applicable: ${ov.orchestrationApplicable}) |`);
  lines.push(`| Depth / Archetypes | ${ov.depth || 'n/a'} · ${ov.archetypeIds.join(', ') || 'none'} |`);
  lines.push(`| Temporal Scope | ${ov.temporalScope || 'n/a'}${ov.temporalHorizon ? ` (${ov.temporalHorizon.startDateIso} → ${ov.temporalHorizon.endDateIso})` : ''} |`);
  lines.push(`| Tools / Coverage / Passes | ${ov.toolsInvokedCount} tools · ${ov.coverageRatio !== null ? `${Math.round(ov.coverageRatio * 100)}%` : 'n/a'} · ${ov.investigationPasses ?? 'n/a'} pass(es) |`);
  lines.push(`| Adjudication | ${ov.adjudicationStatusLabel} |`);
  lines.push(`| Model / Calls / Tokens | \`${ov.modelUsed || 'n/a'}\` · ${ov.modelCalls} call(s) · ${ov.tokensIn} in / ${ov.tokensOut} out |`);
  lines.push(`| Latency / Est. Cost | ${ov.totalLatencyMs}ms · ${ov.estimatedCostUsd !== null ? `~$${ov.estimatedCostUsd.toFixed(4)} (${ov.costEstimationNote})` : 'unavailable'} |`);
  lines.push(`| Snapshot / Birth Precision | bridge=\`${ov.snapshotStatus.bridgeStatus}\`, legacyFallback=${ov.snapshotStatus.legacyFallbackUsed}, sliceHits=${ov.snapshotStatus.snapshotSliceFallbackCount}, birthTime=\`${ov.snapshotStatus.birthTimePrecision || 'n/a'}\`, ceiling=\`${ov.snapshotStatus.trustCeiling || 'n/a'}\` |`);

  if (t.directCiDiagnostics) {
    const dc = t.directCiDiagnostics;
    lines.push(`\n## 1B. Direct CI Consultation Diagnostics`);
    lines.push(`| Field | Value |`);
    lines.push(`|---|---|`);
    lines.push(`| Execution Path | \`${dc.executionPath}\` |`);
    lines.push(`| Master Prompt | slug=\`${dc.masterPrompt.slug || 'unset'}\`, category=\`${dc.masterPrompt.category || 'n/a'}\`, source=\`${dc.masterPrompt.source}\`, version=\`${dc.masterPrompt.version ?? 'n/a'}\`, chars=${dc.masterPrompt.charCount}, sha256=\`${dc.masterPrompt.contentHash ? `${dc.masterPrompt.contentHash.slice(0, 16)}…` : 'n/a'}\` |`);
    lines.push(`| CI Bundle | mode=\`${dc.ciBundle.representation || 'n/a'}\`${dc.ciBundle.domain ? ` (domain=\`${dc.ciBundle.domain}\`)` : ''}, loadStatus=\`${dc.ciBundle.loadStatus}\`, natalChars=${dc.ciBundle.natalChars}, temporalChars=${dc.ciBundle.temporalChars}, includesTemporal=${dc.ciBundle.includesTemporal} |`);
    lines.push(`| Snapshot Identity | hash=\`${dc.snapshot.natalCacheIdentityHash || 'n/a'}\`, bundle=\`${dc.snapshot.engineBundleVersion || 'n/a'}\`, bridge=\`${dc.snapshot.bridgeStatus || 'n/a'}\`, freshness=\`${dc.snapshot.freshnessStatus}\` |`);
    lines.push(`| Temporal Coverage | source=\`${dc.temporalCoverage.source}\`, targetDate=\`${dc.temporalCoverage.targetDateIso}\`, temporalSheet=${dc.temporalCoverage.temporalSheetIncluded}, gochar=${dc.temporalCoverage.gocharIncluded}, timingWidgets=${dc.temporalCoverage.timingWidgetsCount} |`);
    lines.push(`| Additional Retrieval | used=${dc.additionalRetrieval.used}${dc.additionalRetrieval.items.length ? ` (${dc.additionalRetrieval.items.join('; ')})` : ''} |`);
    lines.push(`| Fallback / Guard | used=${dc.fallback.used}, strictNoLegacyFallback=${dc.fallback.strictNoLegacyFallback}, legacySlicesSubstituted=${dc.fallback.legacySlicesSubstituted}${dc.fallback.reason ? ` — ${dc.fallback.reason}` : ''} |`);
  }

  lines.push(`\n## 2. Question Understanding (O01–O02)`);
  lines.push(`- **Original Question**: ${qu.originalQuestion || '(unavailable)'}`);
  if (qu.resolvedContextNote) lines.push(`- **Context / Follow-Up Resolution**: ${qu.resolvedContextNote}`);
  lines.push(`- **Intent / Domain / Fluency**: intent=\`${qu.classifiedIntent || 'n/a'}\`, domain=\`${qu.classifiedDomain || 'n/a'}\`, fluency=\`${qu.detectedFluency || 'n/a'}\`, decomposition=\`${qu.decompositionSource || 'n/a'}\``);
  if (qu.depthRationale) lines.push(`- **Depth Rationale**: ${qu.depthRationale}`);
  if (qu.analyticalObjectives.length > 0) lines.push(`- **Objectives**: ${qu.analyticalObjectives.join(' | ')}`);
  if (qu.targetedHouses.length || qu.targetedPlanetsOrSubjects.length || qu.targetedDivisions.length) {
    lines.push(`- **Targets**: houses=[${qu.targetedHouses.join(', ')}], subjects=[${qu.targetedPlanetsOrSubjects.join(', ')}], divisions=[${qu.targetedDivisions.join(', ')}]`);
  }
  if (qu.clarificationDecision) {
    lines.push(`- **Clarification Decision**: \`${qu.clarificationDecision.action}\`${qu.clarificationDecision.reason ? ` — ${qu.clarificationDecision.reason}` : ''}`);
  }
  if (qu.propositions.length > 0) {
    lines.push(`- **Propositions (${qu.propositions.length})**:`);
    for (const p of qu.propositions) {
      lines.push(`  - \`${p.propositionId}\` **${p.title}** (${p.domain}): ${p.statement}`);
    }
  }

  lines.push(`\n## 3. Investigation Planning (O03–O04)`);
  lines.push(`- **Methodological Profiles**: ${ip.selectedMethodologicalProfiles.join(', ') || 'none'}`);
  if (ip.focusedLens) lines.push(`- **Focused Lens**: \`${ip.focusedLens}\``);
  if (ip.mandatoryRequirements.length > 0) {
    lines.push(`- **Requirement Coverage (${ip.mandatoryRequirements.length})**:`);
    for (const r of ip.mandatoryRequirements) {
      lines.push(`  - [${r.status}] ${r.label} (${r.category}, minDepth=${r.minDepth}, tools=${r.toolsAttempted.join(',') || 'none'})${r.note ? ` — ${r.note}` : ''}`);
    }
  }
  if (ip.plannedTools.length > 0) {
    lines.push(`- **Planned Tools (${ip.plannedTools.length})**:`);
    for (const pt of ip.plannedTools) {
      lines.push(`  - \`${pt.toolId}\` (${pt.retrievalDepth}): ${pt.reason}`);
    }
  }
  if (ip.excludedRequirementsNotes.length > 0) {
    lines.push(`- **Excluded / Policy Notes**: ${ip.excludedRequirementsNotes.join(' ; ')}`);
  }

  lines.push(`\n## 4. Evidence Retrieval & Tools (O05–O08)`);
  lines.push(`- **MAV Stopping**: stopped=${ev.mavStopped}, reason=\`${ev.mavStoppedReason || 'n/a'}\`, coverage=${ev.coverageRatio !== null ? `${Math.round(ev.coverageRatio * 100)}%` : 'n/a'}`);
  if (ev.deterministicArtifacts) {
    lines.push(`- **Deterministic Runtime Artifacts (\`${ev.deterministicArtifacts.kind}\`)**: ${ev.deterministicArtifacts.note || ''}`);
    if (ev.deterministicArtifacts.tarotSpread?.cards?.length) {
      lines.push(`  - Tarot Spread (${ev.deterministicArtifacts.tarotSpread.spreadType || 'spread'}): ${ev.deterministicArtifacts.tarotSpread.cards.map((c) => `${c.position}: ${c.name}${c.reversed ? ' (Reversed)' : ''}`).join(' | ')}`);
    }
    if (ev.deterministicArtifacts.numerologySummary) {
      lines.push(`  - Numerology Block:\n\`\`\`\n${ev.deterministicArtifacts.numerologySummary}\n\`\`\``);
    }
  }
  if (ev.toolExecutions.length > 0) {
    lines.push(`- **Tool Invocations (${ev.toolExecutions.length})**:`);
    for (const te of ev.toolExecutions) {
      lines.push(`  - #${te.stepIndex} \`${te.toolId}\` (${te.retrievalDepth}) -> \`${te.status}\`, +${te.findingsAdded} findings, cache=\`${te.cacheTier}\`, ${te.latencyMs}ms${te.args ? `, args=\`${JSON.stringify(te.args)}\`` : ''} — ${te.reason}`);
    }
  }
  if (ev.establishedFindings.length > 0) {
    lines.push(`- **Established Findings (${ev.establishedFindings.length})**:`);
    for (const f of ev.establishedFindings) {
      lines.push(`  - \`${f.id}\` [${f.chartFrame} | ${f.direction}/${f.qualificationStatus}] ${f.observation}: ${f.analyticalClaim}${f.limitations.length ? ` (Limit: ${f.limitations[0]})` : ''}`);
    }
  }
  if (ev.excludedEvidence.length > 0) {
    lines.push(`- **Excluded Evidence (${ev.excludedEvidence.length})**:`);
    for (const exEv of ev.excludedEvidence) {
      lines.push(`  - ${exEv.source} [${exEv.status}]: ${exEv.reason}`);
    }
  }

  lines.push(`\n## 5. Specialist Lenses, Contradictions & Adjudication (O07, O09–O10)`);
  if (la.blindLenses.length > 0) {
    lines.push(`- **Blind Lenses (${la.blindLenses.length})**:`);
    for (const bl of la.blindLenses) {
      lines.push(`  - **${bl.lensTitle}** (\`${bl.methodologyFocus}\`, ok=${bl.ok}, ${bl.latencyMs}ms): ${bl.summary || bl.error || '(empty)'}`);
    }
  }
  if (la.contradictionLedger.length > 0) {
    lines.push(`- **Contradictions (${la.contradictionLedger.length})**:`);
    for (const c of la.contradictionLedger) {
      lines.push(`  - ${c.conflictFamily}: ${c.rationale}`);
    }
  }
  if (la.counterAnalysis) {
    lines.push(`- **O09 Counter-Analysis**: executed=${la.counterAnalysis.executed}, challenges=${la.counterAnalysis.challengesCount}, downgrades=${la.counterAnalysis.materialDowngradesTriggered}`);
    if (la.counterAnalysis.llmCritiqueSummary) {
      lines.push(`  - Critique: ${la.counterAnalysis.llmCritiqueSummary}`);
    }
  }
  if (la.k10Verdicts.length > 0) {
    lines.push(`- **K10 REFINE Verdicts (${la.k10Verdicts.length})**:`);
    for (const v of la.k10Verdicts) {
      lines.push(`  - **${v.title}**: \`${v.initialVerdict}\` → \`${v.adjudicatedVerdict}\`${v.constraints.length ? ` | Constraints: ${v.constraints.join('; ')}` : ''}${v.limitations.length ? ` | Limits: ${v.limitations.join('; ')}` : ''}`);
    }
  }

  lines.push(`\n## 6. Expression & Configuration`);
  lines.push(`- **Active Contracts**: language=\`${ex.activeContracts.languageSlug || 'n/a'}\`, output=\`${ex.activeContracts.outputSlug || 'n/a'}\`, length=\`${ex.activeContracts.responseLength || 'n/a'}\`, tone=\`${ex.activeContracts.toneMode || 'n/a'}\`, style=\`${ex.activeContracts.chatStyle || 'n/a'}\``);
  lines.push(`- **Configuration Precedence**: ${ex.configurationProvenance.sourcesPrecedenceNote}`);
  if (ex.isrEvidenceBriefMeta) {
    lines.push(`- **Evidence Brief Selection**: ${ex.isrEvidenceBriefMeta.selectedFindingsCount}/${ex.isrEvidenceBriefMeta.totalEstablishedFindings} findings selected (${ex.isrEvidenceBriefMeta.omittedFindingsCount} omitted by ranking cap), briefTruncated=${ex.isrEvidenceBriefMeta.isTruncated}`);
  }
  if (ex.isrEvidenceBrief) {
    lines.push(`\n### Curated ISR Evidence Brief\n\`\`\`\n${ex.isrEvidenceBrief}\n\`\`\``);
  }
  lines.push(`\n### EXPRESS System Prompt (${ex.expressPromptMeta.label}, ${ex.expressPromptMeta.storedChars}/${ex.expressPromptMeta.originalChars} chars)\n\`\`\`\n${ex.expressSystemPrompt || '(unavailable)'}\n\`\`\``);
  lines.push(`\n### Grounded Citations (${ex.groundedCitations.length})`);
  if (ex.groundedCitations.length > 0) {
    for (const gc of ex.groundedCitations) {
      lines.push(`- ${gc.displayLabel} (\`${gc.uri}\`)`);
    }
  } else {
    lines.push(`- None`);
  }
  lines.push(`\n### Final Assistant Response\n${ex.finalResponse || '(unavailable)'}`);

  lines.push(`\n## 7. Performance & Operational Telemetry`);
  lines.push(`- **Total Latency**: ${pf.totalLatencyMs}ms (Model calls: ${pf.modelLatencyMs !== null ? `${pf.modelLatencyMs}ms` : 'n/a'}, App/Retrieval derived: ${pf.appAndRetrievalLatencyMs !== null ? `${pf.appAndRetrievalLatencyMs}ms` : 'n/a'})`);
  lines.push(`- **Note**: ${pf.cloudflareCpuNote}`);
  if (pf.stageTelemetry.length > 0) {
    lines.push(`| Stage | Status | Latency | Tokens (In/Out) | Model | Notes |`);
    lines.push(`|---|---|---|---|---|---|`);
    for (const st of pf.stageTelemetry) {
      lines.push(`| ${st.stageKey} | ${st.status} | ${st.latencyMs}ms | ${st.tokensIn}/${st.tokensOut} | ${st.modelUsed || 'deterministic'} | ${st.notes || ''} |`);
    }
  }

  if (mode === 'full_admin' && t.adaptiveCiDiagnostics?.injectedEvidence) {
    const ie = t.adaptiveCiDiagnostics.injectedEvidence;
    lines.push(`\n## 8. Admin-Only Verbatim Injected Chart Evidence`);
    lines.push(`- **Captured At**: \`${ie.capturedAtUtcIso}\` (\`${ie.captureKind}\`, mode=\`${ie.mode}\`, source=\`${ie.source}\`, date=\`${ie.targetDateIso}\`)`);
    const emitBlock = (title: string, blk: AdaptiveCiInjectedEvidenceBlock | null) => {
      if (!blk) return;
      lines.push(`\n### ${title} (${blk.storedChars}/${blk.originalChars} chars, sha256=\`${blk.sha256 ? `${blk.sha256.slice(0, 16)}…` : 'n/a'}\`, truncated=${blk.isTruncated})`);
      if (blk.text) lines.push(`\`\`\`markdown\n${blk.text}\n\`\`\``);
    };
    emitBlock('Natal CI Markdown', ie.natalMd);
    emitBlock('Temporal CI Markdown', ie.temporalMd);
    emitBlock('Gochar Transit Feed', ie.gocharFeed);
    emitBlock('Partner Supplement', ie.partnerSupplement);
  }

  lines.push(`\n## ${mode === 'full_admin' && t.adaptiveCiDiagnostics?.injectedEvidence ? '9' : '8'}. Privacy & Limitations Notice`);
  for (const lim of t.privacyMetadata.remainingLimitations) {
    lines.push(`- ${lim}`);
  }

  return lines.join('\n');
}
