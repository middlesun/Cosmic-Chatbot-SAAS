import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Layers,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { isRetiredOpenRouterModel } from '../../../lib/modelDefaults';
import { StudioSectionCard } from './ChatbotUiPrimitives';
import type { StudioSection } from './chatbotStudioTypes';

export interface ReadinessApiPayload {
  vedicExecutionMode: string;
  readiness: {
    readyForGeneralConsultations: boolean;
    masterPrompt: { slug: string | null; status: string; charCount: number; message: string };
    generalCartridge: { slug: string | null; status: string; charCount: number; message: string };
    outputFormat: {
      slug: string | null;
      status: string;
      charCount: number;
      source?: string;
      message: string;
    };
    jevConfigured: boolean;
    eligibleSpecialistCount: number;
    specialists: Array<{
      slug: string;
      label: string;
      status: 'eligible' | 'draft_empty' | 'disabled' | 'missing_db' | 'no_description';
      charCount: number;
      reason?: string;
    }>;
    counts: {
      totalSpecialists: number;
      eligibleForRouting: number;
      draft: number;
      disabled: number;
      missing: number;
    };
    warnings: string[];
  };
}

export interface OverviewGuideSummary {
  slug: string;
  displayName: string;
  pillar: 'council' | 'companion' | 'clarity';
  isActive: boolean;
  isCustomized: boolean;
  modelId: string | null;
}

export interface StudioOverviewPanelProps {
  vedicExecutionMode: 'legacy_o01_o12' | 'direct_ci' | 'adaptive_ci';
  directCiMasterPromptSlug?: string;
  directCiDefaultRepresentation?: string;
  adaptiveCiConfig?: Record<string, unknown>;
  selectedGuideSlug: string;
  selectedGuideName: string;
  selectedGuideCustomized: boolean;
  selectedGuideModelId: string | null;
  guides: OverviewGuideSummary[];
  globalConsultationModel: string;
  globalUtilityModel: string;
  jevModel: string;
  pipelineLoggingEnabled: boolean;
  getAccessToken: () => Promise<string | null>;
  onNavigateTarget: (target: { section: StudioSection; guide?: string; tab?: string }) => void;
  onOpenPromptLibrary: (slug: string) => void;
  onNavigateAdminSection?: (path: string) => void;
}

interface DriftAlert {
  id: string;
  severity: 'warn' | 'critical';
  title: string;
  detail: string;
  actionLabel: string;
  onAction: () => void;
}

const VALID_DIRECT_REPS = new Set(['micro', 'domain', 'full']);

function formatReadinessStatus(status: string): string {
  switch (status) {
    case 'ready':
      return 'ready';
    case 'draft':
    case 'draft_empty':
      return 'draft';
    case 'disabled':
      return 'disabled';
    default:
      return 'missing';
  }
}

export const StudioOverviewPanel: React.FC<StudioOverviewPanelProps> = ({
  vedicExecutionMode,
  directCiMasterPromptSlug,
  directCiDefaultRepresentation,
  adaptiveCiConfig,
  selectedGuideSlug,
  selectedGuideName,
  selectedGuideCustomized,
  selectedGuideModelId,
  guides,
  globalConsultationModel,
  globalUtilityModel,
  jevModel,
  pipelineLoggingEnabled,
  getAccessToken,
  onNavigateTarget,
  onOpenPromptLibrary,
  onNavigateAdminSection,
}) => {
  const [readiness, setReadiness] = useState<ReadinessApiPayload | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [readinessError, setReadinessError] = useState<string | null>(null);

  const aci = adaptiveCiConfig && typeof adaptiveCiConfig === 'object' ? adaptiveCiConfig : {};
  const aciMasterSlug =
    typeof aci.master_prompt_slug === 'string' ? aci.master_prompt_slug.trim() : '';
  const aciGeneralSlug =
    typeof aci.general_cartridge_slug === 'string' ? aci.general_cartridge_slug.trim() : '';
  const aciJevModel = typeof aci.jev_model === 'string' ? aci.jev_model.trim() : '';
  const cartridges = Array.isArray(aci.cartridges)
    ? (aci.cartridges as Array<Record<string, unknown>>)
    : [];
  const localEligibleSpecialists = cartridges.filter(
    (c) => c.mandatory !== true && c.enabled !== false && c.published === true
  ).length;
  const localDraftSpecialists = cartridges.filter(
    (c) => c.mandatory !== true && c.enabled !== false && c.published !== true
  ).length;
  const localDisabledSpecialists = cartridges.filter(
    (c) => c.mandatory !== true && c.enabled === false
  ).length;

  const loadReadiness = useCallback(async () => {
    setReadinessLoading(true);
    setReadinessError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session token unavailable.');
      const res = await fetch(
        `/api/admin/adaptive-ci/readiness?guideSlug=${encodeURIComponent(selectedGuideSlug)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = (await res.json()) as ReadinessApiPayload & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReadiness(data);
    } catch (err) {
      setReadinessError(err instanceof Error ? err.message : 'Unable to fetch readiness.');
    } finally {
      setReadinessLoading(false);
    }
  }, [getAccessToken, selectedGuideSlug]);

  useEffect(() => {
    void loadReadiness();
  }, [loadReadiness]);

  const effectivePrimaryModel = selectedGuideModelId?.trim() || globalConsultationModel || '—';

  const modeLabel =
    vedicExecutionMode === 'adaptive_ci'
      ? 'Adaptive CI'
      : vedicExecutionMode === 'direct_ci'
        ? 'Direct CI'
        : 'Legacy O01–O12';

  const driftAlerts = useMemo<DriftAlert[]>(() => {
    const list: DriftAlert[] = [];

    // 1. Missing Master Prompt in Adaptive CI
    if (vedicExecutionMode === 'adaptive_ci' && !aciMasterSlug) {
      list.push({
        id: 'missing-aci-master',
        severity: 'critical',
        title: 'Adaptive CI Master Prompt unassigned',
        detail:
          'Adaptive CI is active without a master_prompt_slug configured. Vedic Council consultations require a published master prompt.',
        actionLabel: 'Assign in Core & Execution',
        onAction: () => onNavigateTarget({ section: 'core_execution' }),
      });
    }

    // 2. Missing General Cartridge in Adaptive CI
    if (vedicExecutionMode === 'adaptive_ci' && !aciGeneralSlug) {
      list.push({
        id: 'missing-aci-general',
        severity: 'warn',
        title: 'Adaptive CI General Cartridge unassigned',
        detail:
          'All Vedic Council guides share the general baseline cartridge. Assign one before running live consultations.',
        actionLabel: 'Assign in Core & Execution',
        onAction: () => onNavigateTarget({ section: 'core_execution' }),
      });
    }

    // 3. Adaptive CI active with 0 eligible specialists
    if (vedicExecutionMode === 'adaptive_ci' && localEligibleSpecialists === 0) {
      list.push({
        id: 'zero-specialists',
        severity: 'warn',
        title: '0 eligible specialist cartridges',
        detail:
          'Adaptive CI is active, but no non-mandatory specialist cartridges are currently both enabled and published.',
        actionLabel: 'Configure Specialists',
        onAction: () => onNavigateTarget({ section: 'specialists' }),
      });
    }

    // 4. Direct CI missing master prompt or invalid representation
    if (vedicExecutionMode === 'direct_ci') {
      if (!directCiMasterPromptSlug?.trim()) {
        list.push({
          id: 'missing-direct-master',
          severity: 'critical',
          title: 'Direct CI Master Prompt unassigned',
          detail: 'Direct CI is active without a direct_ci_master_prompt_slug selected.',
          actionLabel: 'Open Core & Execution',
          onAction: () => onNavigateTarget({ section: 'core_execution' }),
        });
      }
      if (
        !directCiDefaultRepresentation ||
        !VALID_DIRECT_REPS.has(directCiDefaultRepresentation)
      ) {
        list.push({
          id: 'direct-rep-mismatch',
          severity: 'warn',
          title: 'Direct CI representation unset or non-standard',
          detail: `Expected micro, domain, or full representation; current value is "${directCiDefaultRepresentation || 'empty'}".`,
          actionLabel: 'Fix Representation',
          onAction: () => onNavigateTarget({ section: 'core_execution' }),
        });
      }
    }

    // 5. Retired OpenRouter models (global, Jev, and per-guide overrides)
    if (globalConsultationModel && isRetiredOpenRouterModel(globalConsultationModel)) {
      list.push({
        id: 'retired-global-consultation',
        severity: 'critical',
        title: 'Retired global consultation model',
        detail: `${globalConsultationModel} is marked retired and should be replaced in AI Settings.`,
        actionLabel: 'Open AI Settings',
        onAction: () => onNavigateAdminSection?.('/app/admin/ai-settings'),
      });
    }
    if (globalUtilityModel && isRetiredOpenRouterModel(globalUtilityModel)) {
      list.push({
        id: 'retired-global-utility',
        severity: 'warn',
        title: 'Retired global utility model',
        detail: `${globalUtilityModel} is marked retired for Discover, Expand, Refine, and Suggestions.`,
        actionLabel: 'Open AI Settings',
        onAction: () => onNavigateAdminSection?.('/app/admin/ai-settings'),
      });
    }
    const effectiveJev = aciJevModel || jevModel;
    if (effectiveJev && isRetiredOpenRouterModel(effectiveJev)) {
      list.push({
        id: 'retired-jev-model',
        severity: 'warn',
        title: 'Retired Jev routing model',
        detail: `${effectiveJev} is marked retired. Select a current routing model.`,
        actionLabel: 'Open Routing & Jev',
        onAction: () => onNavigateTarget({ section: 'routing' }),
      });
    }
    for (const g of guides) {
      if (g.modelId && isRetiredOpenRouterModel(g.modelId)) {
        list.push({
          id: `retired-guide-${g.slug}`,
          severity: 'critical',
          title: `Retired model override on ${g.displayName}`,
          detail: `Guide "${g.slug}" overrides the model with retired ID ${g.modelId}.`,
          actionLabel: `Fix ${g.displayName}`,
          onAction: () => onNavigateTarget({ section: 'guides', guide: g.slug, tab: 'prompt' }),
        });
      }
    }

    // 6. Customized guides that are currently hidden
    for (const g of guides) {
      if (g.isCustomized && !g.isActive) {
        list.push({
          id: `hidden-custom-${g.slug}`,
          severity: 'warn',
          title: `${g.displayName} is customized but hidden`,
          detail: `Custom overrides are saved for "${g.slug}", but is_active is false so members cannot select it in Chat.`,
          actionLabel: 'Inspect Guide',
          onAction: () => onNavigateTarget({ section: 'guides', guide: g.slug, tab: 'effective' }),
        });
      }
    }

    return list;
  }, [
    vedicExecutionMode,
    aciMasterSlug,
    aciGeneralSlug,
    aciJevModel,
    localEligibleSpecialists,
    directCiMasterPromptSlug,
    directCiDefaultRepresentation,
    globalConsultationModel,
    globalUtilityModel,
    jevModel,
    guides,
    onNavigateTarget,
    onNavigateAdminSection,
  ]);

  const hiddenCount = guides.filter((g) => !g.isActive).length;
  const customizedCount = guides.filter((g) => g.isCustomized).length;

  return (
    <div className="space-y-5">
      {/* Top 4-Card Command Summary Strip */}
      <StudioSectionCard
        title="Chatbot Command Overview"
        description="Live summary of active Vedic execution mode, selected guide scope, OpenRouter models, and pipeline diagnostics."
        icon={ShieldCheck}
        badge={
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              vedicExecutionMode === 'adaptive_ci'
                ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/12 text-[#2D6A4F]'
                : 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#3D3830]'
            }`}
          >
            {modeLabel}
          </span>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Card 1: Execution Mode */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Vedic Execution Mode
                </span>
                <Layers className="h-3.5 w-3.5 text-[#B8965A]" />
              </div>
              <p className="text-base font-bold text-[#3D3830]">{modeLabel}</p>
              <p className="text-[11px] text-[#5C5449] leading-snug">
                {vedicExecutionMode === 'adaptive_ci'
                  ? 'Shared across all 4 Vedic Council guides.'
                  : vedicExecutionMode === 'direct_ci'
                    ? `Baseline (${(directCiDefaultRepresentation || 'micro').toUpperCase()} CI).`
                    : 'Orchestrated legacy O01–O12 pipeline.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTarget({ section: 'core_execution' })}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
            >
              <span>Change Mode</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Card 2: Selected Guide */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Selected Guide
                </span>
                <UserCheck className="h-3.5 w-3.5 text-[#5C5449]" />
              </div>
              <p className="text-base font-bold text-[#3D3830] truncate">{selectedGuideName}</p>
              <p className="text-[11px] text-[#5C5449] leading-snug">
                {selectedGuideCustomized ? 'Overrides active' : 'Using defaults'} · {customizedCount}/{guides.length} customized
                {hiddenCount > 0 ? ` · ${hiddenCount} hidden` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigateTarget({
                  section: 'guides',
                  guide: selectedGuideSlug,
                  tab: 'effective',
                })
              }
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
            >
              <span>Open Guide Workspace</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Card 3: Primary & Utility Models */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Primary &amp; Utility Models
                </span>
                <Cpu className="h-3.5 w-3.5 text-[#5C5449]" />
              </div>
              <p className="font-mono text-xs font-bold text-[#3D3830] truncate" title={effectivePrimaryModel}>
                {effectivePrimaryModel}
              </p>
              <p className="font-mono text-[10px] text-[#5C5449] truncate" title={globalUtilityModel}>
                Utility: {globalUtilityModel || '—'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTarget({ section: 'models' })}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
            >
              <span>Edit Models</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Card 4: Pipeline Logging */}
          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Pipeline Logging
                </span>
                <Activity
                  className={`h-3.5 w-3.5 ${
                    pipelineLoggingEnabled ? 'text-[#2D6A4F]' : 'text-[#8B8275]'
                  }`}
                />
              </div>
              <p
                className={`text-base font-bold ${
                  pipelineLoggingEnabled ? 'text-[#2D6A4F]' : 'text-[#5C5449]'
                }`}
              >
                {pipelineLoggingEnabled ? 'Recording' : 'Disabled'}
              </p>
              <p className="text-[11px] text-[#5C5449] leading-snug">
                {pipelineLoggingEnabled
                  ? 'Full traces saved for Chatbot Logs.'
                  : 'Turn on temporarily to inspect live stacks.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTarget({ section: 'diagnostics' })}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
            >
              <span>Open Diagnostics</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </StudioSectionCard>

      {/* Saved Adaptive CI Readiness Checklist */}
      <StudioSectionCard
        title="Adaptive CI Readiness Checklist"
        description={
          <>
            Saved server checks for <span className="font-mono">{selectedGuideSlug}</span>. Save edits before refreshing to reflect new values. Local specialist counts: <span className="font-mono font-semibold text-[#3D3830]">{localEligibleSpecialists}</span> ready · <span className="font-mono font-semibold text-[#3D3830]">{localDraftSpecialists}</span> draft · <span className="font-mono font-semibold text-[#3D3830]">{localDisabledSpecialists}</span> disabled.
          </>
        }
        badge={
          readiness ? (
            <span
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                readiness.readiness.readyForGeneralConsultations
                  ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/12 text-[#2D6A4F]'
                  : 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]'
              }`}
            >
              {readiness.readiness.readyForGeneralConsultations ? 'Ready' : 'Needs Attention'}
            </span>
          ) : undefined
        }
        actions={
          <button
            type="button"
            onClick={() => void loadReadiness()}
            disabled={readinessLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/20 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#FAF7F2] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${readinessLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Readiness</span>
          </button>
        }
      >
        {readinessError && (
          <div className="rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36]">
            {readinessError}
          </div>
        )}

        {!readiness && !readinessError && (
          <p className="text-xs text-[#8B8275]">
            {readinessLoading ? 'Checking saved server readiness…' : 'Click Refresh Readiness to inspect saved server assets.'}
          </p>
        )}

        {readiness && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                {
                  label: 'Master Prompt',
                  status: formatReadinessStatus(readiness.readiness.masterPrompt.status),
                  ok: readiness.readiness.masterPrompt.status === 'ready',
                  slug: readiness.readiness.masterPrompt.slug,
                  detail: readiness.readiness.masterPrompt.slug
                    ? `${readiness.readiness.masterPrompt.slug} (${readiness.readiness.masterPrompt.charCount} chars)`
                    : 'Unassigned',
                  fixLabel: 'Core & Execution',
                  onFix: () => onNavigateTarget({ section: 'core_execution' }),
                },
                {
                  label: 'General Cartridge',
                  status: formatReadinessStatus(readiness.readiness.generalCartridge.status),
                  ok: readiness.readiness.generalCartridge.status === 'ready',
                  slug: readiness.readiness.generalCartridge.slug,
                  detail: readiness.readiness.generalCartridge.slug
                    ? `${readiness.readiness.generalCartridge.slug} (${readiness.readiness.generalCartridge.charCount} chars)`
                    : 'Unassigned',
                  fixLabel: 'Core & Execution',
                  onFix: () => onNavigateTarget({ section: 'core_execution' }),
                },
                {
                  label: 'Output Format',
                  status: formatReadinessStatus(readiness.readiness.outputFormat.status),
                  ok: readiness.readiness.outputFormat.status === 'ready',
                  slug: readiness.readiness.outputFormat.slug,
                  detail: readiness.readiness.outputFormat.slug
                    ? `${readiness.readiness.outputFormat.slug} (${readiness.readiness.outputFormat.source || 'global'})`
                    : 'Unassigned',
                  fixLabel: 'Guide Prompt',
                  onFix: () =>
                    onNavigateTarget({
                      section: 'guides',
                      guide: selectedGuideSlug,
                      tab: 'prompt',
                    }),
                },
                {
                  label: 'Jev Specialist Catalogue',
                  status:
                    readiness.readiness.jevConfigured &&
                    readiness.readiness.counts.eligibleForRouting > 0
                      ? 'ready'
                      : readiness.readiness.counts.draft > 0
                        ? 'draft'
                        : readiness.readiness.counts.disabled > 0
                          ? 'disabled'
                          : 'missing',
                  ok:
                    readiness.readiness.jevConfigured &&
                    readiness.readiness.counts.eligibleForRouting > 0,
                  slug: null,
                  detail: `${readiness.readiness.counts.eligibleForRouting} ready · ${readiness.readiness.counts.draft} draft · ${readiness.readiness.counts.disabled} disabled · ${readiness.readiness.counts.missing} missing`,
                  fixLabel: 'Specialists',
                  onFix: () => onNavigateTarget({ section: 'specialists' }),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                    item.ok
                      ? 'border-[#2D6A4F]/25 bg-[#2D6A4F]/6'
                      : 'border-[#7A3E36]/25 bg-[#7A3E36]/6'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {item.ok ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F] shrink-0" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-[#7A3E36] shrink-0" />
                        )}
                        <p className="text-xs font-bold text-[#3D3830] truncate">{item.label}</p>
                      </div>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0 ${
                          item.ok
                            ? 'border-[#2D6A4F]/30 bg-[#FDFBF7] text-[#2D6A4F]'
                            : 'border-[#7A3E36]/30 bg-[#FDFBF7] text-[#7A3E36]'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="font-mono text-[10px] text-[#5C5449] break-all leading-snug">
                      {item.detail}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#3D3830]/10">
                    <button
                      type="button"
                      onClick={item.onFix}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-1 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                    >
                      <ArrowUpRight className="h-2.5 w-2.5" />
                      <span>{item.fixLabel}</span>
                    </button>
                    {item.slug && (
                      <button
                        type="button"
                        onClick={() => onOpenPromptLibrary(item.slug!)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-1 text-[10px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] cursor-pointer"
                      >
                        <BookOpen className="h-2.5 w-2.5" />
                        <span>Library</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {readiness.readiness.warnings.length > 0 && (
              <div className="rounded-xl border border-[#B8965A]/40 bg-[#B8965A]/10 px-4 py-3 space-y-1.5">
                <p className="text-[11px] font-bold text-[#3D3830]">Server Readiness Warnings</p>
                <ul className="space-y-1 text-[11px] text-[#5C5449]">
                  {readiness.readiness.warnings.map((w, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle className="h-3 w-3 text-[#8B6A2F] shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </StudioSectionCard>

      {/* Configuration Drift & Attention Alerts */}
      <StudioSectionCard
        title="Configuration Drift & Attention Alerts"
        description="Client-side checks derived live from your loaded settings — zero extra server calls."
        badge={
          driftAlerts.length === 0 ? (
            <span className="rounded-md border border-[#2D6A4F]/35 bg-[#2D6A4F]/12 px-2 py-0.5 text-[10px] font-bold text-[#2D6A4F]">
              All Clear
            </span>
          ) : (
            <span className="rounded-md border border-[#7A3E36]/30 bg-[#7A3E36]/10 px-2 py-0.5 text-[10px] font-bold text-[#7A3E36]">
              {driftAlerts.length} Issue{driftAlerts.length === 1 ? '' : 's'}
            </span>
          )
        }
      >
        {driftAlerts.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/6 px-4 py-3 text-xs text-[#2D6A4F]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              No configuration drift detected across guides, models, or active execution mode.
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {driftAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                  alert.severity === 'critical'
                    ? 'border-[#7A3E36]/35 bg-[#7A3E36]/8'
                    : 'border-[#B8965A]/45 bg-[#B8965A]/10'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      alert.severity === 'critical' ? 'text-[#7A3E36]' : 'text-[#8B6A2F]'
                    }`}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-bold text-[#3D3830]">{alert.title}</p>
                    <p className="text-[11px] text-[#5C5449] leading-snug">{alert.detail}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={alert.onAction}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-[11px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] transition-colors shrink-0 cursor-pointer"
                >
                  <span>{alert.actionLabel}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </StudioSectionCard>
    </div>
  );
};

export default StudioOverviewPanel;
