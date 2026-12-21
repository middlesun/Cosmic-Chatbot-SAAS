import React from 'react';
import { ArrowUpRight, RotateCcw, Users } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  approxTokens,
  type EnginePromptBundle,
  type EnginePromptOverridesState,
  type ResolvedGuideConfigState,
} from './chatbotControlTypes';
import { ScopeBadge, StudioSectionCard } from './ChatbotUiPrimitives';

export interface GuideSpecialPromptsSlotProps {
  selectedGuide: string;
  activeGuide: ResolvedGuideConfigState;
  engineDefaults: EnginePromptBundle;
  engineOverrides: EnginePromptOverridesState;
  resetting: boolean;
  guideModelDropdownOptions: Array<{ value: string; label: string; description?: string }>;
  onUpdateActiveGuide: (
    updater: (prev: ResolvedGuideConfigState) => ResolvedGuideConfigState
  ) => void;
  onChangeEngineOverrides: (
    updater: (prev: EnginePromptOverridesState) => EnginePromptOverridesState
  ) => void;
  onResetSystemPrompt: () => void;
  onNavigateAdminSection?: (path: string) => void;
}

const COMPANION_EDITOR_FIELDS = [
  { key: 'companion_constitution' as const, label: 'COMPANION_CONSTITUTION', rows: 7 },
  { key: 'companion_realism_baseline' as const, label: 'COMPANION_REALISM_BASELINE', rows: 5 },
  {
    key: 'companion_chart_presence_prompt' as const,
    label: 'COMPANION_CHART_PRESENCE_PROMPT',
    rows: 5,
  },
  {
    key: 'companion_return_greeting_prompt' as const,
    label: 'COMPANION_RETURN_GREETING_PROMPT',
    rows: 7,
  },
  {
    key: 'companion_bond_extractor_prompt' as const,
    label: 'COMPANION_BOND_EXTRACTOR_PROMPT',
    rows: 8,
  },
  {
    key: 'profile_memory_extractor_prompt' as const,
    label: 'PROFILE_MEMORY_EXTRACTOR_PROMPT (Shared Council + Companion)',
    rows: 9,
  },
  {
    key: 'companion_matcher_instructions' as const,
    label: 'COMPANION_MATCHER_INSTRUCTIONS',
    rows: 6,
  },
] as const;

export const GuideSpecialPromptsSlot: React.FC<GuideSpecialPromptsSlotProps> = ({
  selectedGuide,
  activeGuide,
  engineDefaults,
  engineOverrides,
  resetting,
  guideModelDropdownOptions,
  onUpdateActiveGuide,
  onChangeEngineOverrides,
  onResetSystemPrompt,
  onNavigateAdminSection,
}) => {
  if (selectedGuide === 'clarity') {
    const val =
      engineOverrides.clarity_helper_system_prompt ??
      engineDefaults.clarity_helper_system_prompt;
    const customized = Boolean(engineOverrides.clarity_helper_system_prompt?.trim());

    return (
      <StudioSectionCard
        title="Clarity — Off-Record Helper Prompt"
        description={
          <>
            Controls Clarity&apos;s off-record helper persona in{' '}
            <span className="font-mono">server/services/companionEngine.ts</span>.
          </>
        }
        badge={
          <ScopeBadge
            kind={customized ? 'vedic_mode' : 'inherited'}
            label={customized ? 'Customized' : 'Code Default'}
          />
        }
        actions={
          <button
            type="button"
            disabled={resetting}
            onClick={onResetSystemPrompt}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset to Code Default</span>
          </button>
        }
      >
        <div className="max-w-sm space-y-1.5">
          <span className="text-xs font-bold text-[#3D3830]">OpenRouter Model Override</span>
          <CustomSelect
            value={activeGuide.model_id || '__inherit__'}
            onChange={(nextVal) =>
              onUpdateActiveGuide((g) => ({
                ...g,
                model_id: nextVal === '__inherit__' ? null : nextVal,
              }))
            }
            ariaLabel="Clarity OpenRouter model override"
            surface="canvas"
            className="w-full"
            options={guideModelDropdownOptions}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#3D3830]">CLARITY_HELPER_SYSTEM_PROMPT</span>
            <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
              {val.length} chars · ~{approxTokens(val)} tokens
            </span>
          </div>
          <textarea
            rows={10}
            value={val}
            onChange={(e) =>
              onChangeEngineOverrides((prev) => ({
                ...prev,
                clarity_helper_system_prompt: e.target.value,
              }))
            }
            className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </div>
      </StudioSectionCard>
    );
  }

  if (selectedGuide === 'companion') {
    const customized = Boolean(
      engineOverrides.companion_constitution?.trim() ||
        engineOverrides.companion_matcher_instructions?.trim() ||
        (engineOverrides.companion_archetypes && engineOverrides.companion_archetypes.length > 0)
    );
    const archetypesList =
      engineOverrides.companion_archetypes && engineOverrides.companion_archetypes.length > 0
        ? engineOverrides.companion_archetypes
        : engineDefaults.companion_archetypes;

    return (
      <StudioSectionCard
        title="Companion — Constitution, Matcher & Archetypes"
        description="Controls Companion safety/boundaries, 4-person matching rules, and the 6 Companion archetype setup cards."
        badge={
          <ScopeBadge
            kind={customized ? 'vedic_mode' : 'inherited'}
            label={customized ? 'Customized' : 'Code Default'}
          />
        }
        actions={
          <button
            type="button"
            disabled={resetting}
            onClick={onResetSystemPrompt}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7] px-3 py-1.5 text-xs font-semibold text-[#5C5449] hover:text-[#3D3830] disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Companion Prompts</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-[#3D3830]">OpenRouter Model Override</span>
            <CustomSelect
              value={activeGuide.model_id || '__inherit__'}
              onChange={(nextVal) =>
                onUpdateActiveGuide((g) => ({
                  ...g,
                  model_id: nextVal === '__inherit__' ? null : nextVal,
                }))
              }
              ariaLabel="Companion OpenRouter model override"
              surface="canvas"
              className="w-full"
              options={guideModelDropdownOptions}
            />
          </div>

          <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5449]">
            <span>Preset personas, portraits &amp; Hard/Soft rules live in Companions.</span>
            {onNavigateAdminSection && (
              <button
                type="button"
                onClick={() => onNavigateAdminSection('/app/admin/companions')}
                className="inline-flex items-center gap-1 font-bold text-[#3D3830] hover:underline cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Open Studio</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {COMPANION_EDITOR_FIELDS.map((field) => {
            const val = engineOverrides[field.key] ?? engineDefaults[field.key];
            return (
              <div key={field.key} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#3D3830]">{field.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#8B8275]">
                    {val.length} chars · ~{approxTokens(val)} tokens
                  </span>
                </div>
                <textarea
                  rows={field.rows}
                  value={val}
                  onChange={(e) =>
                    onChangeEngineOverrides((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
                />
              </div>
            );
          })}
        </div>

        <div className="space-y-3 pt-2 border-t border-[#3D3830]/10">
          <p className="text-xs font-bold text-[#3D3830]">
            Companion Archetype Cards &amp; Intake Questions (COMPANION_ARCHETYPES)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {archetypesList.map((arch, aIdx) => (
              <div
                key={arch.slug}
                className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-2"
              >
                <span className="font-mono text-[11px] text-[#8B8275]">{arch.slug}</span>
                <input
                  type="text"
                  value={arch.label}
                  onChange={(e) => {
                    const next = archetypesList.map((item, i) =>
                      i === aIdx ? { ...item, label: e.target.value } : item
                    );
                    onChangeEngineOverrides((prev) => ({
                      ...prev,
                      companion_archetypes: next,
                    }));
                  }}
                  placeholder="Label"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={arch.shortDesc}
                  onChange={(e) => {
                    const next = archetypesList.map((item, i) =>
                      i === aIdx ? { ...item, shortDesc: e.target.value } : item
                    );
                    onChangeEngineOverrides((prev) => ({
                      ...prev,
                      companion_archetypes: next,
                    }));
                  }}
                  placeholder="Card summary"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#5C5449] focus:outline-none resize-none"
                />
                <input
                  type="text"
                  value={arch.questionOne}
                  onChange={(e) => {
                    const next = archetypesList.map((item, i) =>
                      i === aIdx ? { ...item, questionOne: e.target.value } : item
                    );
                    onChangeEngineOverrides((prev) => ({
                      ...prev,
                      companion_archetypes: next,
                    }));
                  }}
                  placeholder="Question 1"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449] focus:outline-none"
                />
                {!arch.isSpiritual && (
                  <input
                    type="text"
                    value={arch.questionTwo}
                    onChange={(e) => {
                      const next = archetypesList.map((item, i) =>
                        i === aIdx ? { ...item, questionTwo: e.target.value } : item
                      );
                      onChangeEngineOverrides((prev) => ({
                        ...prev,
                        companion_archetypes: next,
                      }));
                    }}
                    placeholder="Question 2"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-[11px] text-[#5C5449] focus:outline-none"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </StudioSectionCard>
    );
  }

  return null;
};

export default GuideSpecialPromptsSlot;
