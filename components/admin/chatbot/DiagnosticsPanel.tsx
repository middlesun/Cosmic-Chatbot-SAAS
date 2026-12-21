import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Database,
  FileCode2,
  Info,
  Layers,
  RefreshCw,
  Users,
} from 'lucide-react';
import type { RuntimeManifestResponse } from './chatbotControlTypes';
import {
  ScopeBadge,
  StudioSectionCard,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';

export interface DiagnosticsPanelProps {
  selectedGuide: string;
  selectedGuideName: string;
  pipelineLoggingEnabled: boolean;
  togglingPipelineLogging: boolean;
  adminInspectorCaptureEnabled: boolean;
  togglingInspectorCapture: boolean;
  manifest: RuntimeManifestResponse | null;
  manifestLoading: boolean;
  onTogglePipelineLogging: () => void;
  onToggleInspectorCapture: () => void;
  onRefreshManifest: () => void;
  onNavigateAdminSection?: (path: string) => void;
}

export const DiagnosticsPanel: React.FC<DiagnosticsPanelProps> = ({
  selectedGuideName,
  pipelineLoggingEnabled,
  togglingPipelineLogging,
  adminInspectorCaptureEnabled,
  togglingInspectorCapture,
  manifest,
  manifestLoading,
  onTogglePipelineLogging,
  onToggleInspectorCapture,
  onRefreshManifest,
  onNavigateAdminSection,
}) => {
  const [expandedStackOrders, setExpandedStackOrders] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-4">
      <StudioSectionCard
        title="Logging, Capture & Testing Links"
        description="Control global telemetry capture and jump straight to live Consultation Inspector logs or the Companions Testing Studio."
        icon={Activity}
        badge={<ScopeBadge kind="global" />}
        actions={
          onNavigateAdminSection && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateAdminSection('/app/admin/chatbot-logs')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
              >
                <span>Chatbot Logs &amp; Inspector</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateAdminSection('/app/admin/companions')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Companions Testing Studio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <TactileSwitchCard
            checked={pipelineLoggingEnabled}
            disabled={togglingPipelineLogging}
            onChange={onTogglePipelineLogging}
            label="Chatbot Pipeline Diagnostics Logging"
            description="Records Stage 1–4 decisions, latency, and token telemetry in Chatbot Logs (updates immediately)."
          />
          <TactileSwitchCard
            checked={adminInspectorCaptureEnabled}
            disabled={togglingInspectorCapture}
            onChange={onToggleInspectorCapture}
            label="Admin Consultation Inspector Capture"
            description="Captures detailed admin-only consultation traces for debugging in Chatbot Logs (updates immediately)."
          />
        </div>
      </StudioSectionCard>

      <StudioSectionCard
        title={`Active Runtime Manifest — ${selectedGuideName}`}
        description="Read-only verification of backend TypeScript modules, resolved models, precedence stack, override warnings, and linked database tables for the selected guide."
        icon={FileCode2}
        badge={
          manifest?.executionMode ? (
            <ScopeBadge
              kind={manifest.executionMode === 'legacy_o01_o12' ? 'legacy' : 'vedic_mode'}
              label={
                manifest.executionMode === 'adaptive_ci'
                  ? 'Adaptive CI'
                  : manifest.executionMode === 'direct_ci'
                    ? 'Direct CI'
                    : 'Legacy O01–O12'
              }
            />
          ) : undefined
        }
        actions={
          <button
            type="button"
            disabled={manifestLoading}
            onClick={onRefreshManifest}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3.5 py-1.5 text-xs font-semibold text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${manifestLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Manifest</span>
          </button>
        }
      >
        {manifestLoading && !manifest ? (
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-8 text-center text-xs text-[#8B8275]">
            Inspecting live runtime manifest...
          </div>
        ) : manifest ? (
          <div className="space-y-5">
            {manifest.overrideWarnings.length > 0 && (
              <div className="space-y-2">
                {manifest.overrideWarnings.map((w, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
                      w.severity === 'warn'
                        ? 'border-[#7A3E36]/30 bg-[#7A3E36]/8 text-[#7A3E36]'
                        : 'border-[#B8965A]/35 bg-[#B8965A]/10 text-[#3D3830]'
                    }`}
                  >
                    {w.severity === 'warn' ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#8B6A2F]" />
                    )}
                    <span>{w.message}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Resolved OpenRouter Models */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#3D3830]">Resolved OpenRouter Models</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <p className="text-[11px] text-[#8B8275]">Effective Guide Model</p>
                  <p className="font-mono font-semibold text-[#3D3830] mt-1 truncate">
                    {manifest.resolvedModels.effectiveModel}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <p className="text-[11px] text-[#8B8275]">Global Consultation</p>
                  <p className="font-mono text-[#5C5449] mt-1 truncate">
                    {manifest.resolvedModels.consultationModel}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <p className="text-[11px] text-[#8B8275]">Utility / Stage 4</p>
                  <p className="font-mono text-[#5C5449] mt-1 truncate">
                    {manifest.resolvedModels.utilityModel}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3">
                  <p className="text-[11px] text-[#8B8275]">Stage 1 Jev Router</p>
                  <p className="font-mono text-[#5C5449] mt-1 truncate">
                    {manifest.resolvedModels.jevModel}
                  </p>
                </div>
              </div>
            </div>

            {/* Database Tables Summary */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-[#5C5449]" />
                <p className="text-xs font-bold text-[#3D3830]">Database Tables &amp; Linked Records</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {manifest.databaseTables.map((tbl) => (
                  <div
                    key={tbl.table}
                    className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#3D3830] truncate">
                        {tbl.table}
                      </span>
                      <span className="rounded bg-[#EAE3D7] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#3D3830] shrink-0">
                        {tbl.count}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5449]">{tbl.purpose}</p>
                    <p className="text-[10px] text-[#8B8275]">{tbl.details}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Adaptive CI Asset Matrix */}
            {manifest.adaptiveCiAssetStatus && manifest.adaptiveCiAssetStatus.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#3D3830]">
                  Adaptive CI Asset Participation Matrix
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {manifest.adaptiveCiAssetStatus.map((row, idx) => {
                    const badgeCls =
                      row.status === 'enabled'
                        ? 'bg-[#2D6A4F]/12 text-[#2D6A4F]'
                        : row.status === 'configured'
                          ? 'bg-[#B8965A]/20 text-[#3D3830]'
                          : row.status === 'dynamic_jev_selected'
                            ? 'bg-[#4A453D]/12 text-[#3D3830]'
                            : row.status === 'available'
                              ? 'bg-[#EAE3D7] text-[#5C5449]'
                              : 'bg-[#7A3E36]/12 text-[#7A3E36]';
                    return (
                      <div
                        key={`${row.asset}-${idx}`}
                        className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#3D3830]">{row.asset}</span>
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${badgeCls}`}
                          >
                            {row.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8B8275]">
                          {row.category} · {row.details}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Runtime Files Executed */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <FileCode2 className="h-3.5 w-3.5 text-[#5C5449]" />
                <p className="text-xs font-bold text-[#3D3830]">
                  Runtime Code Files Executed (Exact Order)
                </p>
              </div>
              <div className="divide-y divide-[#3D3830]/10 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2]">
                {manifest.runtimeFiles.map((rf, i) => (
                  <div key={i} className="p-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#3D3830]">
                          {i + 1}. {rf.filePath}
                        </span>
                        <span className="rounded bg-[#EAE3D7] px-2 py-0.5 text-[10px] font-semibold text-[#5C5449]">
                          {rf.step}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#8B8275]">
                        {rf.modelResolved}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5449]">{rf.notes}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Prompt & Rule Precedence Stack */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-[#5C5449]" />
                  <p className="text-xs font-bold text-[#3D3830]">
                    Prompt &amp; Rule Precedence Stack (Lowest → Highest)
                  </p>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                  {manifest.promptStack.reduce(
                    (acc, s) => acc + (s.status === 'Active' ? s.approxTokens : 0),
                    0
                  )}{' '}
                  ~active tokens
                </span>
              </div>

              <div className="space-y-2">
                {manifest.promptStack.map((item) => {
                  const expanded = Boolean(expandedStackOrders[item.order]);
                  return (
                    <div
                      key={item.order}
                      className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-bold text-[#3D3830]">
                            #{item.order}
                          </span>
                          <span className="text-xs font-semibold text-[#3D3830]">{item.layer}</span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              item.source === 'Database'
                                ? 'bg-[#B8965A]/20 text-[#3D3830]'
                                : 'bg-[#EAE3D7] text-[#5C5449]'
                            }`}
                          >
                            {item.source}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              item.status === 'Active'
                                ? 'bg-[#2D6A4F]/12 text-[#2D6A4F]'
                                : 'bg-[#7A3E36]/12 text-[#7A3E36]'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                            {item.chars} chars · ~{item.approxTokens} tokens
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedStackOrders((prev) => ({
                                ...prev,
                                [item.order]: !prev[item.order],
                              }))
                            }
                            className="text-[11px] font-semibold text-[#3D3830] hover:underline cursor-pointer"
                          >
                            {expanded ? 'Hide text' : 'Inspect text'}
                          </button>
                        </div>
                      </div>

                      <p className="font-mono text-[10px] text-[#8B8275] truncate">
                        Source: {item.dbLocation}
                      </p>

                      {expanded ? (
                        <pre className="whitespace-pre-wrap rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 font-mono text-[11px] leading-relaxed text-[#3D3830] max-h-72 overflow-y-auto">
                          {item.fullText}
                        </pre>
                      ) : (
                        <p className="text-[11px] text-[#5C5449] line-clamp-2">{item.preview}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#8B8275]">Click Refresh Manifest to inspect runtime state.</p>
        )}
      </StudioSectionCard>
    </div>
  );
};

export default DiagnosticsPanel;
