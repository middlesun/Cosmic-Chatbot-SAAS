import React, { useMemo } from 'react';
import { Activity, GitBranch } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import AdminJevRouterTester from '../AdminJevRouterTester';
import {
  type AdaptiveCiConfigState,
  normalizeAdaptiveConfig,
} from '../AdaptiveCiControlsSection';
import {
  ScopeBadge,
  SharedScopeWarning,
  StudioSectionCard,
  TactileSwitchCard,
} from './ChatbotUiPrimitives';

export interface RoutingJevPanelProps {
  adaptiveCiConfig?: Record<string, unknown>;
  platformJevModel: string;
  selectedGuideSlug: string;
  getAccessToken: () => Promise<string | null>;
  onChangeAdaptiveCi: (next: AdaptiveCiConfigState) => void;
}

const MAX_SPECIALIST_OPTIONS = ['0', '1', '2', '3', '4', '5', '6'].map((v) => ({
  value: v,
  label:
    v === '0'
      ? '0 (General only — Jev routing bypassed)'
      : v === '2'
        ? '2 specialists (Recommended default)'
        : `${v} specialist${v === '1' ? '' : 's'}`,
}));

export const RoutingJevPanel: React.FC<RoutingJevPanelProps> = ({
  adaptiveCiConfig,
  platformJevModel,
  selectedGuideSlug,
  getAccessToken,
  onChangeAdaptiveCi,
}) => {
  const cfg = useMemo(() => normalizeAdaptiveConfig(adaptiveCiConfig), [adaptiveCiConfig]);
  const updateCfg = (patch: Partial<AdaptiveCiConfigState>) => {
    onChangeAdaptiveCi({ ...cfg, ...patch });
  };

  const effectiveJevModel = cfg.jev_model.trim() || platformJevModel || 'typesafe/jev-1.14';

  return (
    <div className="space-y-5">
      <SharedScopeWarning
        title="Shared Jev routing configuration"
        message={
          <>
            Jev routing limits, timeout, model override, and budget warnings apply across <strong>all Vedic Council guides</strong> (Vedic Astrologer, Parashari, KP, Jaimini) when Adaptive CI is active.
          </>
        }
      />

      <StudioSectionCard
        title="Jev Classifier Controls"
        description="Lightweight classifier that selects eligible specialist cartridges before the primary consultation call."
        icon={GitBranch}
        badge={
          <ScopeBadge
            kind="vedic_mode"
            label={cfg.jev_enabled ? 'Enabled' : 'Disabled'}
          />
        }
      >
        <div className="space-y-4">
          <TactileSwitchCard
            checked={cfg.jev_enabled}
            onChange={(next) => updateCfg({ jev_enabled: next })}
            label="Jev Enabled"
            description="When OFF, Adaptive CI skips Jev classification and runs with General + Mandatory cartridges only."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D3830]">Max Specialists</label>
              <CustomSelect
                value={String(cfg.max_specialists)}
                onChange={(val) => updateCfg({ max_specialists: Number(val) || 0 })}
                ariaLabel="Max specialist cartridges"
                surface="canvas"
                className="w-full"
                options={MAX_SPECIALIST_OPTIONS}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D3830]">Jev Timeout (ms)</label>
              <input
                type="number"
                min={500}
                max={10000}
                step={100}
                value={cfg.jev_timeout_ms}
                onChange={(e) =>
                  updateCfg({
                    jev_timeout_ms: Math.max(
                      500,
                      Math.min(10000, Number(e.target.value) || 2500)
                    ),
                  })
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
              <p className="text-[10px] text-[#8B8275]">Bounds: 500–10,000 ms</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D3830]">Jev Model Override</label>
              <input
                type="text"
                value={cfg.jev_model}
                onChange={(e) => updateCfg({ jev_model: e.target.value })}
                placeholder={`Inherit (${platformJevModel || 'typesafe/jev-1.14'})`}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
              <p className="text-[10px] text-[#5C5449]">
                Effective: <span className="font-mono font-semibold">{effectiveJevModel}</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D3830]">
                Prompt Budget Warn (chars)
              </label>
              <input
                type="number"
                min={4000}
                max={250000}
                step={1000}
                value={cfg.prompt_budget_warn_chars}
                onChange={(e) =>
                  updateCfg({
                    prompt_budget_warn_chars: Math.max(
                      4000,
                      Math.min(250000, Number(e.target.value) || 48000)
                    ),
                  })
                }
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
              <p className="text-[10px] text-[#8B8275]">Bounds: 4,000–250,000 chars</p>
            </div>
          </div>
        </div>
      </StudioSectionCard>

      <StudioSectionCard
        title="Live Jev Router Tester"
        description="Test your unsaved specialist descriptions, timeout, and max specialist limit directly against the Jev classifier."
        icon={Activity}
      >
        <AdminJevRouterTester
          getAccessToken={getAccessToken}
          cartridgeOverrides={cfg.cartridges}
          maxSpecialistsDefault={cfg.max_specialists}
          timeoutMsDefault={cfg.jev_timeout_ms}
          guideSlug={selectedGuideSlug}
        />
      </StudioSectionCard>
    </div>
  );
};

export default RoutingJevPanel;
