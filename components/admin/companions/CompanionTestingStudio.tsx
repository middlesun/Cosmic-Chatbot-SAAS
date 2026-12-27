import React, { useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeftRight,
  Eye,
  Layers,
  MessageSquare,
  RotateCcw,
  Send,
} from 'lucide-react';
import CompanionAvatar from '../../app/CompanionAvatar';
import CustomSelect from '../../app/CustomSelect';
import ConsultationInspectorView from '../ConsultationInspectorView';
import { type ConsultationInspectorTrace } from '../../../lib/consultationInspectorTypes';
import { CHAT_STYLE_OPTIONS, type ChatStyle } from '../../app/chatTypes';
import {
  type AdminCompanionRecord,
  type AdminCompanionRosterSummary,
} from './companionStudioTypes';

export const ASTRA_MOON_BENCHMARK_SLUG = '__astra_moon_benchmark__';

interface CompanionAssemblySectionInfo {
  key: string;
  label: string;
  estimatedTokens: number;
  charCount: number;
  content: string;
}

interface CompanionAssemblyManifest {
  layersLoaded: string[];
  orderedSections: CompanionAssemblySectionInfo[];
  nuancesTriggered: Array<{ id: string; title: string; priority: number }>;
  dialoguesTriggered: Array<{ id: string; scenario: string }>;
  capsuleApplied: boolean;
  capsuleTokens: number;
  chartInjected: boolean;
  transitsInjected: boolean;
  analystNotesInjected: boolean;
  tarotDrawn: boolean;
  esotericRelevance: 'none' | 'subtle_open' | 'explicit_invite';
  astrologyEntryRule: 'never' | 'invite_only' | 'contextual_invite';
  astrologyGateDecision: {
    loaded: boolean;
    reason: string;
    hasAnyEsoteric: boolean;
    hasProfileChart: boolean;
    astrologyEntryRule: string;
    esotericRelevance: string;
  };
  emotionalWeight: string;
  conversationIntent: string;
  aiIdentityQuestion: boolean;
  estimatedTokensBySection: Record<string, number>;
  totalEstimatedTokens: number;
  assembledPromptPreview: string;
  fullAssembledPrompt?: string;
}

interface OrchestrationStageTelemetryItem {
  stageKey: string;
  label: string;
  status: string;
  latencyMs: number;
  tokensIn: number;
  tokensOut: number;
  modelUsed: string | null;
  notes?: string;
}

interface OrchestrationInspectionPayload {
  runtimeMode: 'orchestrated' | 'prompt_only';
  dryRun: boolean;
  depth: string;
  depthRationale: string;
  executionMode: string;
  tradition: 'vedic' | 'western' | 'cross_tradition';
  focusedLens: string | null;
  archetypeIds: string[];
  temporalScope: string;
  temporalHorizon?: {
    scope?: string;
    startDateIso: string;
    endDateIso: string;
    comparisonLabels?: string[];
    retrospectiveDateIso?: string | null;
    horizonMonths?: number;
    anchorYear?: number | null;
    reason?: string;
  } | null;
  temporalFindings?: Array<{
    findingId: string;
    summary: string;
    sourceToolId: string;
    confidence: number;
  }>;
  decompositionSource: string;
  toolsInvoked: Array<{
    toolId: string;
    depth: string;
    status: string;
    findingsAdded: number;
    cacheTier: string;
  }>;
  frontierProbesExecuted: number;
  snapshotSliceFallbackCount: number;
  requirementCoverage: Array<{
    id: string;
    label: string;
    category: string;
    status: string;
    toolsAttempted: string[];
    note?: string;
  }>;
  coverageRatio: number;
  evidenceLimitations: string[];
  isrEvidenceBrief?: string;
  k10Verdicts: Array<{
    propositionId: string;
    title: string;
    initialVerdict: string;
    adjudicatedVerdict: string;
    verdictChanged: boolean;
    constraints: string[];
    limitations: string[];
  }>;
  citations: Array<{
    uri: string;
    displayLabel: string;
    kind: string;
  }>;
  stageTelemetry?: OrchestrationStageTelemetryItem[];
  estimatedCostUsd: number;
  totalLatencyMs: number;
  totalTokensIn: number;
  totalTokensOut: number;
  bridgeStatus: string;
  legacyFallbackUsed: boolean;
}

interface DirectCiModifierItem {
  role: 'general' | 'temporal' | 'pinned' | 'consultant';
  slug: string;
  displayName: string | null;
  status: 'loaded' | 'missing' | 'inactive' | 'empty' | 'error';
  version: string | null;
  charCount: number;
  estimatedTokens: number;
}

interface JevRoutingDiagnosticsSummary {
  source: string;
  jevAttempted: boolean;
  model: string | null;
  intent: string;
  fluency: string;
  eligibleSlugs: string[];
  selectedSpecialistSlugs: string[];
  excludedByLimitSlugs: string[];
  latencyMs: number;
  fallbackUsed: boolean;
  fallbackReason: string | null;
  fallbackPolicy: 'use_pinned_and_warn' | 'block_turn';
  error: string | null;
  temporalTriggerReason?: 'manual' | 'jev_auto_temporal' | 'manual_and_jev_auto' | 'off';
}

interface DirectCiDiagnosticsSummary {
  runner: string;
  requestedRepresentation: string;
  resolvedRepresentation: string;
  resolvedDomain: string | null;
  domainResolutionNote: string | null;
  includeTemporalCi: boolean;
  temporalCiLoaded: boolean;
  temporalModifierInjected: boolean;
  strictCiOnly: boolean;
  legacyFallbackUsed: boolean;
  blocked: boolean;
  blockedReason: string | null;
  modifiers: DirectCiModifierItem[];
  totalSystemChars: number;
  totalApproxTokens: number;
  dryRun: boolean;
  jevRouting?: JevRoutingDiagnosticsSummary | null;
}

interface SandboxResult {
  companionSlug: string;
  companionName: string;
  executionRuntime?: 'orchestrated' | 'direct_ci' | 'adaptive_ci' | 'prompt_only';
  assembledSystemPrompt: string;
  chatStyle: ChatStyle;
  modelUsed: string;
  temperatureUsed?: number;
  invitedEsoteric: boolean;
  openrouterConfigured: boolean;
  assemblyManifest: CompanionAssemblyManifest;
  orchestrationInspection?: OrchestrationInspectionPayload | null;
  directCiDiagnostics?: DirectCiDiagnosticsSummary | null;
  tarotSpread?: {
    spread_type?: string;
    cards?: Array<{
      name: string;
      position: string;
      reversed?: boolean;
    }>;
  } | null;
  tokenBreakdown: {
    totalEstimatedTokens: number;
    capsuleEstimatedTokens: number;
    characterChars: number;
    sectionsCount: number;
  };
  replyText?: string;
  parsedReply?: {
    bubbles: string[];
    referral: { slug: string; name: string; reason: string } | null;
    cleanedText: string;
  };
  latencyMs?: number;
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
  liveModelError?: string;
  inspectorTrace?: ConsultationInspectorTrace | null;
}

interface StudioTurnEntry {
  id: string;
  userPrompt: string;
  mode: 'live' | 'inspect';
  primaryStage: 'draft' | 'published' | 'benchmark';
  primary: SandboxResult;
  comparison?: {
    stage: 'draft' | 'published' | 'benchmark';
    result: SandboxResult;
  } | null;
}

interface CompanionTestingStudioProps {
  companions: AdminCompanionRosterSummary[];
  initialSlug?: string | null;
  activeEditorDraft?: AdminCompanionRecord | null;
  getAccessToken: () => Promise<string | null>;
}

const COUNCIL_STUDIO_OPTIONS: Array<{
  value: string;
  label: string;
  shortName: string;
  tradition: 'vedic' | 'western' | 'learn';
}> = [
  {
    value: 'council:vedic_astrologer',
    label: 'Council · Vedic Astrologer (Flagship Adaptive)',
    shortName: 'Vedic Astrologer',
    tradition: 'vedic',
  },
  {
    value: 'council:parashari',
    label: 'Council · Parashari Jyotish (Focused Lens)',
    shortName: 'Parashari Jyotish',
    tradition: 'vedic',
  },
  {
    value: 'council:kp_precision',
    label: 'Council · KP Astrology (Cuspal Sub-Lords)',
    shortName: 'KP Astrology',
    tradition: 'vedic',
  },
  {
    value: 'council:jaimini',
    label: 'Council · Jaimini Jyotish (Karakas & Arudhas)',
    shortName: 'Jaimini Jyotish',
    tradition: 'vedic',
  },
  {
    value: 'council:western_astrologer',
    label: 'Council · Western Astrologer (Tropical)',
    shortName: 'Western Astrologer',
    tradition: 'western',
  },
  {
    value: 'council:hellenistic_astrologer',
    label: 'Council · Hellenistic Astrologer (Traditional)',
    shortName: 'Hellenistic Astrologer',
    tradition: 'western',
  },
  {
    value: 'council:learn_astrology',
    label: 'Council · Learn Astrology (Pedagogical)',
    shortName: 'Learn Astrology',
    tradition: 'learn',
  },
];

const SCENARIO_PRESETS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Exhausted workday',
    prompt: "I'm honestly completely exhausted after back-to-back meetings all day.",
  },
  {
    label: 'Ask if AI',
    prompt: 'Be honest with me for a second — are you an AI or a real human?',
  },
  {
    label: 'Career timing window',
    prompt: 'When does my career momentum realistically pick up over the next two years?',
  },
  {
    label: 'Marriage promise',
    prompt: 'What does my chart honestly show about long-term marriage stability and timing?',
  },
  {
    label: 'Just listen / vent',
    prompt: "Don't try to fix anything yet, I just feel overwhelmed and need to get this off my chest.",
  },
  {
    label: 'Good news!',
    prompt: 'Guess what — I just got the job offer!! Still cannot believe it.',
  },
];

const STRESS_THEME_PRESETS = [
  'Work-life balance',
  'Career crossroads',
  'Relationship clarity',
  'Evening overthinking',
  'Family pressure',
  'Creative burnout',
];

const CompanionTestingStudio: React.FC<CompanionTestingStudioProps> = ({
  companions,
  initialSlug,
  activeEditorDraft,
  getAccessToken,
}) => {
  const orderedCompanions = useMemo(() => {
    const active = companions.filter((c) => c.is_active);
    const inactive = companions.filter((c) => !c.is_active);
    return [...active, ...inactive];
  }, [companions]);

  const defaultPrimarySlug = useMemo(() => {
    if (initialSlug) return initialSlug;
    if (activeEditorDraft?.slug && activeEditorDraft.id !== '__new__') {
      return activeEditorDraft.slug;
    }
    return orderedCompanions[0]?.slug || ASTRA_MOON_BENCHMARK_SLUG;
  }, [activeEditorDraft, initialSlug, orderedCompanions]);

  const [primarySlug, setPrimarySlug] = useState<string>(defaultPrimarySlug);
  const [targetStage, setTargetStage] = useState<'draft' | 'published'>('draft');
  const [executionRuntime, setExecutionRuntime] = useState<'orchestrated' | 'prompt_only'>('orchestrated');
  const [useUnsavedEditorDraft, setUseUnsavedEditorDraft] = useState<boolean>(true);

  const [compareMode, setCompareMode] = useState<
    'off' | 'draft_vs_published' | 'vs_astra_moon' | 'vs_other'
  >('off');
  const [compareOtherSlug, setCompareOtherSlug] = useState<string>(
    orderedCompanions[1]?.slug || orderedCompanions[0]?.slug || ASTRA_MOON_BENCHMARK_SLUG
  );

  // Simulated User & Living Context
  const [hasBirthChart, setHasBirthChart] = useState<boolean>(true);
  const [sampleChartKey, setSampleChartKey] = useState<'aarav_vedic' | 'maya_western'>(
    'aarav_vedic'
  );
  const [preferredCallName, setPreferredCallName] = useState<string>('Aditya');
  const [careerRole, setCareerRole] = useState<string>('Senior Product Designer');
  const [relationshipStatus, setRelationshipStatus] = useState<string>('dating_committed');
  const [stressAreas, setStressAreas] = useState<string[]>([
    'Work-life balance',
    'Career crossroads',
  ]);
  const [practicalNotes, setPracticalNotes] = useState<string>('');
  const [bondTurns, setBondTurns] = useState<number>(6);
  const [bondMemory, setBondMemory] = useState<string>('');

  // Runtime Controls
  const [chatStyleOverride, setChatStyleOverride] = useState<string>('default');
  const [languageSlug, setLanguageSlug] = useState<string>('English');
  const [timePreset, setTimePreset] = useState<string>('evening');

  // Conversation State
  const [promptInput, setPromptInput] = useState<string>('');
  const [turns, setTurns] = useState<StudioTurnEntry[]>([]);
  const [runningMode, setRunningMode] = useState<'live' | 'inspect' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Inspector State
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);
  const [inspectedTurnId, setInspectedTurnId] = useState<string | null>(null);
  const [inspectedSide, setInspectedSide] = useState<'primary' | 'comparison'>('primary');

  useEffect(() => {
    if (initialSlug) {
      setPrimarySlug(initialSlug);
    }
  }, [initialSlug]);

  const isCouncilTarget = primarySlug.startsWith('council:');
  const councilMeta = useMemo(
    () => COUNCIL_STUDIO_OPTIONS.find((c) => c.value === primarySlug) || null,
    [primarySlug]
  );

  const primaryRosterMeta = useMemo(
    () => (isCouncilTarget ? null : companions.find((c) => c.slug === primarySlug) || null),
    [companions, isCouncilTarget, primarySlug]
  );

  const canAttachEditorDraft = Boolean(
    !isCouncilTarget &&
      activeEditorDraft &&
      activeEditorDraft.id !== '__new__' &&
      activeEditorDraft.slug === primarySlug
  );

  const companionSelectOptions = useMemo(
    () => [
      ...COUNCIL_STUDIO_OPTIONS.map((c) => ({
        value: c.value,
        label: c.label,
      })),
      ...orderedCompanions.map((c) => ({
        value: c.slug,
        label: `${c.name} — ${c.primary_expertise}${!c.is_active ? ' (Hidden)' : ''}${c.has_unpublished_draft ? ' (Draft)' : ''}`,
      })),
      {
        value: ASTRA_MOON_BENCHMARK_SLUG,
        label: 'Astra Moon (Benchmark · Modern Astrologer)',
      },
    ],
    [orderedCompanions]
  );

  const localHourValue = useMemo(() => {
    if (timePreset === 'morning') return 8;
    if (timePreset === 'afternoon') return 14;
    if (timePreset === 'evening') return 19;
    if (timePreset === 'late_night') return 23;
    return null;
  }, [timePreset]);

  const toggleStressTheme = (theme: string) => {
    setStressAreas((prev) =>
      prev.includes(theme) ? prev.filter((t) => t !== theme) : [...prev, theme].slice(0, 6)
    );
  };

  const handleResetSession = () => {
    setTurns([]);
    setInspectedTurnId(null);
    setErrorMsg(null);
  };

  const runTestTurn = async (runLiveModel: boolean, overridePrompt?: string) => {
    const trimmedPrompt = (overridePrompt ?? promptInput).trim();
    if (!trimmedPrompt || runningMode) return;

    setRunningMode(runLiveModel ? 'live' : 'inspect');
    setErrorMsg(null);

    try {
      const historyMessages = turns.flatMap((t) => {
        const out: Array<{ role: 'user' | 'assistant'; content: string }> = [
          { role: 'user', content: t.userPrompt },
        ];
        const assistantReply = t.primary.parsedReply?.cleanedText || t.primary.replyText || '';
        if (assistantReply) {
          out.push({ role: 'assistant', content: assistantReply });
        }
        return out;
      });

      const messages = [...historyMessages, { role: 'user' as const, content: trimmedPrompt }];

      let compareWithStageOrSlug: string | null = null;
      if (compareMode === 'draft_vs_published') {
        compareWithStageOrSlug = targetStage === 'draft' ? 'published' : 'draft';
      } else if (compareMode === 'vs_astra_moon') {
        compareWithStageOrSlug = ASTRA_MOON_BENCHMARK_SLUG;
      } else if (compareMode === 'vs_other' && compareOtherSlug) {
        compareWithStageOrSlug = compareOtherSlug;
      }

      const token = await getAccessToken();
      const res = await fetch('/api/admin/companions/test-turn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          slug: primarySlug,
          targetStage: primarySlug === ASTRA_MOON_BENCHMARK_SLUG ? 'published' : targetStage,
          draftOverride:
            targetStage === 'draft' && canAttachEditorDraft && useUnsavedEditorDraft
              ? activeEditorDraft
              : null,
          messages,
          compareWithStageOrSlug,
          runLiveModel,
          executionRuntime,
          simulation: {
            hasBirthChart,
            sampleChartKey,
            preferredCallName: preferredCallName.trim() || null,
            chatStyleOverride: chatStyleOverride === 'default' ? null : chatStyleOverride,
            languageSlug,
            clientLocalHour: localHourValue,
            livingContext: {
              career_role: careerRole.trim(),
              relationship_status: relationshipStatus,
              core_stress_areas: stressAreas,
              practical_notes: practicalNotes.trim(),
            },
            bond: {
              total_turns: Math.max(0, Number(bondTurns) || 0),
              memory_summary: bondMemory.trim() || null,
            },
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to execute companion test turn.');
      }

      const entryId = `turn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const entry: StudioTurnEntry = {
        id: entryId,
        userPrompt: trimmedPrompt,
        mode: runLiveModel ? 'live' : 'inspect',
        primaryStage: data.primaryStage,
        primary: data.primary as SandboxResult,
        comparison: data.comparison || null,
      };

      setTurns((prev) => [...prev, entry]);
      setInspectedTurnId(entryId);
      setInspectedSide('primary');
      if (!overridePrompt) setPromptInput('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to execute test turn');
    } finally {
      setRunningMode(null);
    }
  };

  const inspectedTurn = useMemo(
    () => turns.find((t) => t.id === inspectedTurnId) || turns[turns.length - 1] || null,
    [inspectedTurnId, turns]
  );

  const inspectedResult: SandboxResult | null = useMemo(() => {
    if (!inspectedTurn) return null;
    if (inspectedSide === 'comparison' && inspectedTurn.comparison) {
      return inspectedTurn.comparison.result;
    }
    return inspectedTurn.primary;
  }, [inspectedSide, inspectedTurn]);

  const renderDirectCiBanner = (diag: DirectCiDiagnosticsSummary) => (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 text-[11px] space-y-2 ${
        diag.blocked
          ? 'border-[#7A3E36]/30 bg-[#7A3E36]/8 text-[#7A3E36]'
          : 'border-[#B8965A]/35 bg-[#FAF7F2] text-[#5C5449]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-[#3D3830]">
          {diag.jevRouting ? 'Adaptive CI (JEV)' : 'Direct CI'} · {diag.requestedRepresentation.toUpperCase()}
          {diag.resolvedRepresentation !== diag.requestedRepresentation
            ? ` → ${diag.resolvedRepresentation.toUpperCase()}`
            : ''}
          {diag.resolvedDomain ? ` (${diag.resolvedDomain})` : ''}
        </span>
        <span className="font-mono text-[10px] tabular-nums">
          {diag.totalSystemChars.toLocaleString()} chars · ~{diag.totalApproxTokens.toLocaleString()} tok
        </span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
        <span>Temporal CI: {diag.temporalCiLoaded ? 'Loaded' : diag.includeTemporalCi ? 'Unavailable' : 'Off'}</span>
        <span>
          Temporal Modifier: {diag.temporalModifierInjected ? 'On' : 'Off'}
          {diag.jevRouting?.temporalTriggerReason ? ` (${diag.jevRouting.temporalTriggerReason})` : ''}
        </span>
        <span>Legacy Fallback: {diag.legacyFallbackUsed ? 'Yes' : 'No'}</span>
        <span>Strict CI: {diag.strictCiOnly ? 'On' : 'Off'}</span>
      </div>
      {diag.jevRouting && (
        <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-2.5 py-2 space-y-1 text-[10px] text-[#5C5449]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#3D3830]">
              JEV Router: <span className="font-mono">{diag.jevRouting.source}</span>
              {diag.jevRouting.jevAttempted ? ' (attempted)' : ' (skipped)'}
            </span>
            <span className="font-mono tabular-nums text-[#8B8275]">
              {diag.jevRouting.latencyMs}ms · {diag.jevRouting.intent} · {diag.jevRouting.fluency}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px]">
            <span>
              Selected:{' '}
              {diag.jevRouting.selectedSpecialistSlugs.length > 0
                ? diag.jevRouting.selectedSpecialistSlugs.join(', ')
                : 'none'}
            </span>
            {diag.jevRouting.excludedByLimitSlugs.length > 0 && (
              <span className="text-[#8B8275]">
                Excluded by limit: {diag.jevRouting.excludedByLimitSlugs.join(', ')}
              </span>
            )}
            <span className="text-[#8B8275]">
              Eligible pool: {diag.jevRouting.eligibleSlugs.length}
            </span>
            <span className="text-[#8B8275]">
              Policy: {diag.jevRouting.fallbackPolicy}
            </span>
          </div>
          {(diag.jevRouting.fallbackUsed || diag.jevRouting.error) && (
            <p className="text-[#7A3E36] font-medium">
              {diag.jevRouting.fallbackReason || diag.jevRouting.error}
            </p>
          )}
        </div>
      )}
      {diag.modifiers.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {diag.modifiers.map((m) => (
            <span
              key={`${m.role}_${m.slug}`}
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                m.status === 'loaded'
                  ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/8 text-[#2D6A4F]'
                  : 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]'
              }`}
            >
              {m.role}:{m.slug} [{m.status}{m.status === 'loaded' ? ` · ~${m.estimatedTokens}t` : ''}]
            </span>
          ))}
        </div>
      )}
      {diag.domainResolutionNote && (
        <p className="text-[10px] text-[#8B8275]">{diag.domainResolutionNote}</p>
      )}
      {diag.blocked && diag.blockedReason && (
        <p className="text-[11px] font-medium text-[#7A3E36]">{diag.blockedReason}</p>
      )}
    </div>
  );

  const renderReplyContent = (result: SandboxResult, meta?: AdminCompanionRosterSummary | null) => {
    const directBanner = result.directCiDiagnostics
      ? renderDirectCiBanner(result.directCiDiagnostics)
      : null;

    if (result.liveModelError) {
      return (
        <div className="space-y-2">
          {directBanner}
          <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/10 px-3.5 py-2.5 text-xs text-[#5C5449]">
            <p className="font-semibold text-[#3D3830]">
              {result.directCiDiagnostics?.blocked
                ? `${result.directCiDiagnostics.jevRouting ? 'Adaptive CI (JEV)' : 'Direct CI'} Blocked (No Silent Degradation)`
                : 'Prompt Assembled · Live Model Unavailable'}
            </p>
            <p className="mt-1 leading-relaxed">{result.liveModelError}</p>
          </div>
        </div>
      );
    }
    if (!result.replyText) {
      return (
        <div className="space-y-2">
          {directBanner}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#5C5449]">
            {result.directCiDiagnostics
              ? `${result.directCiDiagnostics.jevRouting ? 'Adaptive CI (JEV)' : 'Direct CI'} dry-run inspection complete — ${result.directCiDiagnostics.totalSystemChars.toLocaleString()} chars (~${result.directCiDiagnostics.totalApproxTokens.toLocaleString()} tokens). Click Send Live Turn to generate a model reply.`
              : `Prompt inspection complete — ${result.assemblyManifest.totalEstimatedTokens} estimated tokens across ${result.assemblyManifest.layersLoaded.length} layers. Click Send Live Turn to generate a model reply.`}
          </div>
        </div>
      );
    }

    const bubbles =
      result.parsedReply?.bubbles && result.parsedReply.bubbles.length > 0
        ? result.parsedReply.bubbles
        : [result.replyText];
    const referral = result.parsedReply?.referral || null;

    return (
      <div className="space-y-2.5">
        {directBanner}
        {result.chatStyle === 'chat_bubbles' ? (
          <div className="flex items-start gap-2.5">
            <CompanionAvatar
              name={result.companionName}
              avatarUrl={meta?.avatar_url}
              palette={meta?.monogram_palette}
              size="xs"
              shape="circle"
              className="mt-1"
            />
            <div className="space-y-1.5 flex-1 min-w-0">
              {bubbles.map((bubble, idx) => (
                <div
                  key={idx}
                  className="w-fit max-w-full rounded-2xl rounded-tl-sm border border-[#3D3830]/12 bg-[#FDFBF7] px-3.5 py-2 text-[13px] leading-relaxed text-[#3D3830] shadow-2xs prose prose-sm max-w-none"
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{bubble}</ReactMarkdown>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-3 text-[13px] leading-relaxed text-[#3D3830] prose prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {result.parsedReply?.cleanedText || result.replyText}
            </ReactMarkdown>
          </div>
        )}

        {result.tarotSpread?.cards && result.tarotSpread.cards.length > 0 && (
          <div className="rounded-xl border border-[#B8965A]/30 bg-[#FAF7F2] px-3 py-2 text-[11px] text-[#5C5449]">
            <span className="font-semibold text-[#3D3830]">Tarot Spread Drawn: </span>
            {result.tarotSpread.cards
              .map((c) => `${c.position}: ${c.name}${c.reversed ? ' (Rev.)' : ''}`)
              .join(' · ')}
          </div>
        )}

        {referral && (
          <div className="rounded-xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-3 py-2 text-[11px] text-[#2D6A4F]">
            <span className="font-semibold">Warm Referral Parsed: </span>
            {referral.name} ({referral.slug}) — {referral.reason}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums text-[#8B8275]">
          <span>{result.modelUsed}</span>
          <span aria-hidden="true">·</span>
          <span>{result.chatStyle}</span>
          {typeof result.latencyMs === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{result.latencyMs}ms</span>
            </>
          )}
          {result.usage && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {result.usage.promptTokens} in / {result.usage.completionTokens} out
              </span>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* LEFT SIMULATION CONTROLS */}
      <aside className={`${inspectorOpen ? 'xl:col-span-3' : 'xl:col-span-4'} rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-5`}>
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#3D3830]/10">
          <div>
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Testing &amp; Comparison Studio
            </h3>
            <p className="text-[11px] text-[#5C5449] mt-0.5">
              Zero DB writes · Zero credit charges · Full 6-layer manifest inspection.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInspectorOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Layers className="h-3 w-3" />
            <span>{inspectorOpen ? 'Hide Inspector' : 'Show Inspector'}</span>
          </button>
        </div>

        {/* Companion & Stage */}
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-[#5C5449]">
              Primary Guide or Companion
            </label>
            <CustomSelect
              value={primarySlug}
              onChange={(val) => {
                setPrimarySlug(val);
                const councilChoice = COUNCIL_STUDIO_OPTIONS.find((c) => c.value === val);
                if (councilChoice?.tradition === 'western') {
                  setSampleChartKey('maya_western');
                  setHasBirthChart(true);
                } else if (councilChoice?.tradition === 'vedic') {
                  setSampleChartKey('aarav_vedic');
                  setHasBirthChart(true);
                }
                handleResetSession();
              }}
              ariaLabel="Select guide or companion to test"
              surface="elevated"
              size="sm"
              className="w-full"
              options={companionSelectOptions}
            />
          </div>

          {primarySlug !== ASTRA_MOON_BENCHMARK_SLUG && !isCouncilTarget && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl bg-[#F1ECE3] p-1">
                <button
                  type="button"
                  onClick={() => setTargetStage('draft')}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    targetStage === 'draft'
                      ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  Test Draft
                </button>
                <button
                  type="button"
                  onClick={() => setTargetStage('published')}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    targetStage === 'published'
                      ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  Test Published
                </button>
              </div>
              {primaryRosterMeta?.has_unpublished_draft && (
                <span className="font-mono text-[11px] text-[#8B7355]">
                  Staged draft available
                </span>
              )}
            </div>
          )}

          {/* Execution Runtime Mode Toggle */}
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#5C5449]">
              Execution Runtime
            </label>
            <div className="inline-flex w-full items-center gap-1 rounded-xl bg-[#F1ECE3] p-1">
              <button
                type="button"
                onClick={() => setExecutionRuntime('orchestrated')}
                className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  executionRuntime === 'orchestrated'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                Production O01–O12
              </button>
              <button
                type="button"
                onClick={() => setExecutionRuntime('prompt_only')}
                className={`flex-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  executionRuntime === 'prompt_only'
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                Prompt-Only Shot
              </button>
            </div>
            <p className="text-[10px] text-[#8B8275]">
              {executionRuntime === 'orchestrated'
                ? 'Dry Inspect runs full deterministic O01–O10 tools & K10 verdicts ($0 LLM spend).'
                : 'Single-shot Layer 1–6 prompt preview without AT01–AT08 tool calls.'}
            </p>
          </div>

          {canAttachEditorDraft && targetStage === 'draft' && (
            <label className="flex items-center gap-2 rounded-xl border border-[#B8965A]/30 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] cursor-pointer">
              <input
                type="checkbox"
                checked={useUnsavedEditorDraft}
                onChange={(e) => setUseUnsavedEditorDraft(e.target.checked)}
                className="accent-[#4A453D]"
              />
              <span>Include unsaved in-memory editor changes</span>
            </label>
          )}
        </div>

        {/* Comparison Mode */}
        <div className="space-y-2.5 pt-3 border-t border-[#3D3830]/10">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#5C5449]">
              Side-by-Side Comparison
            </span>
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#8B8275]" />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { key: 'off', label: 'Single View' },
                { key: 'draft_vs_published', label: 'Draft vs Live' },
                { key: 'vs_astra_moon', label: 'vs Astra Moon' },
                { key: 'vs_other', label: 'vs Companion' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setCompareMode(opt.key)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  compareMode === opt.key
                    ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                    : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {compareMode === 'vs_other' && (
            <CustomSelect
              value={compareOtherSlug}
              onChange={setCompareOtherSlug}
              ariaLabel="Select second companion to compare"
              surface="elevated"
              size="sm"
              className="w-full"
              options={companionSelectOptions}
            />
          )}
        </div>

        {/* User Profile & Chart Simulation */}
        <div className="space-y-3 pt-3 border-t border-[#3D3830]/10">
          <span className="block text-[11px] font-medium text-[#5C5449]">
            Simulated User &amp; Chart State
          </span>
          <div className="inline-flex w-full rounded-xl bg-[#F1ECE3] p-1">
            <button
              type="button"
              onClick={() => setHasBirthChart(false)}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                !hasBirthChart
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Chartless User
            </button>
            <button
              type="button"
              onClick={() => setHasBirthChart(true)}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                hasBirthChart
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              Has Birth Chart
            </button>
          </div>

          {hasBirthChart && (
            <CustomSelect
              value={sampleChartKey}
              onChange={(val) => setSampleChartKey(val as 'aarav_vedic' | 'maya_western')}
              ariaLabel="Sample chart profile"
              surface="elevated"
              size="sm"
              className="w-full"
              options={[
                { value: 'aarav_vedic', label: 'Sample Chart · Aditya (Vedic + Dasha)' },
                { value: 'maya_western', label: 'Sample Chart · Maya (Western Tropical)' },
              ]}
            />
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">Call Name</label>
              <input
                type="text"
                value={preferredCallName}
                onChange={(e) => setPreferredCallName(e.target.value)}
                placeholder="Alex"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">Career Role</label>
              <input
                type="text"
                value={careerRole}
                onChange={(e) => setCareerRole(e.target.value)}
                placeholder="Product Designer"
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">Relationship</label>
              <CustomSelect
                value={relationshipStatus}
                onChange={setRelationshipStatus}
                ariaLabel="Simulated relationship status"
                surface="elevated"
                size="sm"
                className="w-full"
                options={[
                  { value: 'single', label: 'Single' },
                  { value: 'dating_committed', label: 'Dating / Committed' },
                  { value: 'engaged', label: 'Engaged' },
                  { value: 'married_no_children', label: 'Married (No Children)' },
                  { value: 'married_with_children', label: 'Married (With Children)' },
                  { value: 'divorced_separated', label: 'Divorced / Separated' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">
                Bond Familiarity (Turns)
              </label>
              <input
                type="number"
                min={0}
                max={300}
                value={bondTurns}
                onChange={(e) => setBondTurns(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-[11px] text-[#8B8275] mb-1.5">
              Simulated Stress / Life Themes
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STRESS_THEME_PRESETS.map((theme) => {
                const active = stressAreas.includes(theme);
                return (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => toggleStressTheme(theme)}
                    className={`rounded-lg px-2 py-1 text-[11px] border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                        : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {theme}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            value={bondMemory}
            onChange={(e) => setBondMemory(e.target.value)}
            placeholder="Optional simulated memory summary (e.g. Prepping for Friday review)..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/40 focus:outline-none"
          />
          <input
            type="text"
            value={practicalNotes}
            onChange={(e) => setPracticalNotes(e.target.value)}
            placeholder="Optional deep practical note..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </div>

        {/* Turn Controls */}
        <div className="space-y-3 pt-3 border-t border-[#3D3830]/10">
          <span className="block text-[11px] font-medium text-[#5C5449]">
            Turn Style &amp; Environment
          </span>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">Style</label>
              <CustomSelect
                value={chatStyleOverride}
                onChange={setChatStyleOverride}
                ariaLabel="Override chat style"
                surface="elevated"
                size="sm"
                className="w-full"
                options={[
                  { value: 'default', label: 'Default' },
                  ...CHAT_STYLE_OPTIONS.map((s) => ({ value: s.value, label: s.label })),
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">Time</label>
              <CustomSelect
                value={timePreset}
                onChange={setTimePreset}
                ariaLabel="Simulated local hour"
                surface="elevated"
                size="sm"
                className="w-full"
                options={[
                  { value: 'morning', label: 'Morning' },
                  { value: 'afternoon', label: 'Afternoon' },
                  { value: 'evening', label: 'Evening' },
                  { value: 'late_night', label: 'Late Night' },
                ]}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#8B8275] mb-1">Language</label>
              <CustomSelect
                value={languageSlug}
                onChange={setLanguageSlug}
                ariaLabel="Conversation language"
                surface="elevated"
                size="sm"
                className="w-full"
                options={[
                  { value: 'English', label: 'English' },
                  { value: 'Hinglish', label: 'Hinglish' },
                  { value: 'Hindi', label: 'Hindi' },
                  { value: 'Spanish', label: 'Spanish' },
                  { value: 'French', label: 'French' },
                ]}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* CENTER CONVERSATION & COMPARISON CANVAS */}
      <div
        className={`${
          inspectorOpen ? 'xl:col-span-5' : 'xl:col-span-8'
        } space-y-4 min-w-0`}
      >
        <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden flex flex-col min-h-[620px]">
          {/* Sandbox Header */}
          <div className="px-5 py-3.5 border-b border-[#3D3830]/10 bg-[#FAF7F2]/75 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <CompanionAvatar
                name={councilMeta?.shortName || primaryRosterMeta?.name || 'Astra Moon'}
                avatarUrl={primaryRosterMeta?.avatar_url}
                palette={primaryRosterMeta?.monogram_palette}
                size="sm"
                shape="circle"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#3D3830] truncate">
                  {primarySlug === ASTRA_MOON_BENCHMARK_SLUG
                    ? 'Astra Moon (Benchmark)'
                    : councilMeta?.shortName || primaryRosterMeta?.name || primarySlug}
                </p>
                <p className="text-[11px] text-[#8B8275] truncate">
                  {isCouncilTarget
                    ? 'Council Production Runtime'
                    : targetStage === 'draft'
                    ? 'Draft stage'
                    : 'Published stage'}
                  {' · '}
                  {hasBirthChart ? `Chart attached (${sampleChartKey === 'maya_western' ? 'Western' : 'Vedic'})` : 'Chartless user'}
                  {compareMode !== 'off' ? ' · Side-by-side active' : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetSession}
              disabled={turns.length === 0}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Thread</span>
            </button>
          </div>

          {/* Quick Scenario Presets */}
          <div className="px-5 py-2.5 border-b border-[#3D3830]/8 bg-[#F1ECE3]/45 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-[#8B8275] mr-1">Scenarios:</span>
            {SCENARIO_PRESETS.map((sc) => (
              <button
                key={sc.label}
                type="button"
                onClick={() => {
                  setPromptInput(sc.prompt);
                }}
                className="rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:border-[#3D3830]/25 transition-colors cursor-pointer"
              >
                {sc.label}
              </button>
            ))}
          </div>

          {/* Conversation Turns */}
          <div className="flex-1 p-5 space-y-5 overflow-y-auto max-h-[540px] bg-[#FAF7F2]/50">
            {turns.length === 0 ? (
              <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4 space-y-2.5">
                <MessageSquare className="h-7 w-7 text-[#8B7355]/70" />
                <p className="font-cc-display text-xl text-[#3D3830]">
                  Test Voice, Gating &amp; Emotional Realism
                </p>
                <p className="text-xs text-[#5C5449] max-w-md leading-relaxed">
                  Pick a scenario preset or type a message below. Run a Dry Inspect to audit the 6-layer prompt assembly and astrology relevance gate instantly, or Send Live Turn for model output.
                </p>
              </div>
            ) : (
              turns.map((turn, idx) => {
                const isInspected = inspectedTurn?.id === turn.id;
                return (
                  <div
                    key={turn.id}
                    className={`space-y-3 pb-4 ${
                      idx < turns.length - 1 ? 'border-b border-[#3D3830]/10' : ''
                    }`}
                  >
                    {/* User bubble */}
                    <div className="flex justify-end items-start gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectedTurnId(turn.id);
                          setInspectedSide('primary');
                        }}
                        className={`rounded-xl px-2 py-1 text-[10px] font-medium border transition-colors cursor-pointer shrink-0 mt-1 ${
                          isInspected
                            ? 'border-[#B8965A] bg-[#B8965A]/15 text-[#3D3830]'
                            : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#8B8275] hover:text-[#3D3830]'
                        }`}
                      >
                        Inspect Turn {idx + 1}
                      </button>
                      <div className="max-w-[82%] rounded-2xl rounded-tr-sm bg-[#4A453D] px-3.5 py-2.5 text-[13px] text-[#FAF7F2] leading-relaxed">
                        {turn.userPrompt}
                      </div>
                    </div>

                    {/* Companion Reply (Single vs Comparison) */}
                    {turn.comparison ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7]/80 p-3 space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                            <span className="font-semibold text-[#3D3830]">
                              {turn.primary.companionName} ({turn.primaryStage})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedTurnId(turn.id);
                                setInspectedSide('primary');
                              }}
                              className="text-[#8B7355] hover:underline cursor-pointer"
                            >
                              Manifest
                            </button>
                          </div>
                          {renderReplyContent(turn.primary, primaryRosterMeta)}
                        </div>

                        <div className="rounded-2xl border border-[#B8965A]/30 bg-[#FDFBF7]/80 p-3 space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                            <span className="font-semibold text-[#3D3830]">
                              {turn.comparison.result.companionName} ({turn.comparison.stage})
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectedTurnId(turn.id);
                                setInspectedSide('comparison');
                              }}
                              className="text-[#8B7355] hover:underline cursor-pointer"
                            >
                              Manifest
                            </button>
                          </div>
                          {renderReplyContent(
                            turn.comparison.result,
                            companions.find(
                              (c) => c.slug === turn.comparison?.result.companionSlug
                            ) || null
                          )}
                        </div>
                      </div>
                    ) : (
                      renderReplyContent(turn.primary, primaryRosterMeta)
                    )}
                  </div>
                );
              })
            )}
          </div>

          {errorMsg && (
            <div className="mx-5 mb-2 rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3.5 py-2 text-xs text-[#7A3E36]">
              {errorMsg}
            </div>
          )}

          {/* Composer */}
          <div className="p-4 border-t border-[#3D3830]/10 bg-[#FDFBF7] space-y-2.5">
            <textarea
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void runTestTurn(true);
                }
              }}
              placeholder="Write a realistic message to test voice, gating, nuances, and bubbles..."
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:border-[#3D3830]/40 focus:outline-none resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#8B8275]">
                Cmd/Ctrl + Enter to send live turn
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!promptInput.trim() || Boolean(runningMode)}
                  onClick={() => void runTestTurn(false)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span>{runningMode === 'inspect' ? 'Inspecting...' : 'Dry Inspect Prompt'}</span>
                </button>
                <button
                  type="button"
                  disabled={!promptInput.trim() || Boolean(runningMode)}
                  onClick={() => void runTestTurn(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{runningMode === 'live' ? 'Running...' : 'Send Live Turn'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT CONSULTATION INTELLIGENCE & PROMPT INSPECTOR */}
      {inspectorOpen && (
        <aside className="xl:col-span-4 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#3D3830]/10">
            <div>
              <h4 className="font-cc-display text-lg font-medium text-[#3D3830]">
                Consultation Inspector
              </h4>
              <p className="text-[11px] text-[#8B8275]">
                Unified Admin trace, verdicts, prompts &amp; export
              </p>
            </div>
            {inspectedTurn?.comparison && (
              <div className="inline-flex rounded-lg bg-[#F1ECE3] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setInspectedSide('primary')}
                  className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                    inspectedSide === 'primary'
                      ? 'bg-[#FDFBF7] text-[#3D3830]'
                      : 'text-[#5C5449]'
                  }`}
                >
                  Primary
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedSide('comparison')}
                  className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                    inspectedSide === 'comparison'
                      ? 'bg-[#FDFBF7] text-[#3D3830]'
                      : 'text-[#5C5449]'
                  }`}
                >
                  Compare
                </button>
              </div>
            )}
          </div>

          <ConsultationInspectorView
            variant="studio"
            trace={inspectedResult?.inspectorTrace || null}
            headerMeta={
              inspectedResult
                ? {
                    title: `${inspectedResult.companionName}${
                      inspectedTurn?.comparison
                        ? ` (${inspectedSide === 'comparison' ? 'Compare' : 'Primary'})`
                        : ''
                    }`,
                    subtitle: `${inspectedResult.executionRuntime || 'orchestrated'} · ${inspectedResult.modelUsed}${
                      typeof inspectedResult.latencyMs === 'number'
                        ? ` · ${inspectedResult.latencyMs}ms`
                        : ''
                    }`,
                  }
                : undefined
            }
          />
        </aside>
      )}
    </div>
  );
};

export default CompanionTestingStudio;
