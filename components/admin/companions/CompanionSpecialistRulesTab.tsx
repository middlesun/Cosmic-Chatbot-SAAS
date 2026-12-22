import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, Compass, Shield } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  COMPANION_ADVISORY_MODE_OPTIONS,
  EMPTY_COMPANION_CHART_ACCESS,
  type CompanionAdvisoryMode,
  type CompanionChartAccess,
  type CompanionSkillLevel,
} from '../../app/chatTypes';
import {
  DEFAULT_COMPANION_PERSONALITY_V2,
  DEFAULT_COMPANION_VEDIC_CI_CONFIG,
  isEligibleSharedModifierSlug,
  normalizeCompanionVedicCiConfig,
  normalizePersonalityV2,
  type AiIdentityDisclosureMode,
  type AstrologyEntryRule,
  type CompanionAnalyticalDepth,
  type CompanionAnalyticalExecutionMode,
  type CompanionAstrologicalMemoryMode,
  type CompanionPersonalityV2,
  type CompanionVedicCiConfig,
  type CompanionVedicCiExecutionMode,
  type CompanionVedicCiJevFallbackPolicy,
  type CompanionVedicCiRepresentation,
  type CompanionVerificationMode,
} from '../../../lib/companionV2Schema';
import {
  ACTIVE_SKILL_LEVEL_OPTIONS,
  AI_DISCLOSURE_OPTIONS,
  ANALYTICAL_DEPTH_OPTIONS,
  ANALYTICAL_EXECUTION_MODE_OPTIONS,
  ASTROLOGICAL_MEMORY_MODE_OPTIONS,
  ASTROLOGY_ENTRY_RULE_OPTIONS,
  CHART_ACCESS_TOGGLES,
  SKILL_LEVEL_OPTIONS,
  VERIFICATION_MODE_OPTIONS,
  type AdminCompanionRecord,
  type FormulaCartridgeOption,
} from './companionStudioTypes';

interface PromptCatalogItem {
  slug: string;
  category: string;
  display_name: string;
  is_active?: boolean;
  prompt_body?: string;
}

interface CompanionSpecialistRulesTabProps {
  draft: AdminCompanionRecord;
  setDraft: React.Dispatch<React.SetStateAction<AdminCompanionRecord | null>>;
  formulaCartridges: FormulaCartridgeOption[];
  getAccessToken?: () => Promise<string | null>;
}

const DOMAIN_INTELLIGENCE_MAX_CHARS = 12000;

const CompanionSpecialistRulesTab: React.FC<CompanionSpecialistRulesTabProps> = ({
  draft,
  setDraft,
  formulaCartridges,
  getAccessToken,
}) => {
  const [cartridgeSearch, setCartridgeSearch] = useState('');
  const [modifierSearch, setModifierSearch] = useState('');
  const [jevWhitelistSearch, setJevWhitelistSearch] = useState('');
  const [promptCatalog, setPromptCatalog] = useState<PromptCatalogItem[]>([]);
  const [councilSpecialistSlugs, setCouncilSpecialistSlugs] = useState<Array<{ slug: string; label: string; status: string }>>([]);
  const [councilCatalogueError, setCouncilCatalogueError] = useState<string | null>(null);
  const [promptsLoaded, setPromptsLoaded] = useState(false);
  const [promptsError, setPromptsError] = useState<string | null>(null);

  const v2 = normalizePersonalityV2(
    draft.personality_v2_json || DEFAULT_COMPANION_PERSONALITY_V2
  );

  const vedicCi: CompanionVedicCiConfig = normalizeCompanionVedicCiConfig(
    v2.vedic_ci_config || DEFAULT_COMPANION_VEDIC_CI_CONFIG
  );

  const updateV2 = (
    updater: (prevV2: CompanionPersonalityV2) => CompanionPersonalityV2
  ) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const baseV2 = normalizePersonalityV2(
        prev.personality_v2_json || DEFAULT_COMPANION_PERSONALITY_V2
      );
      return {
        ...prev,
        personality_v2_json: updater(baseV2),
      };
    });
  };

  const updateVedicCi = (
    updater: (prevCi: CompanionVedicCiConfig) => CompanionVedicCiConfig
  ) => {
    updateV2((prevV2) => {
      const currentCi = normalizeCompanionVedicCiConfig(
        prevV2.vedic_ci_config || DEFAULT_COMPANION_VEDIC_CI_CONFIG
      );
      return {
        ...prevV2,
        vedic_ci_config: normalizeCompanionVedicCiConfig(updater(currentCi)),
      };
    });
  };

  const chartAccess: CompanionChartAccess = {
    ...EMPTY_COMPANION_CHART_ACCESS,
    ...(draft.chart_access || {}),
  };

  useEffect(() => {
    if (!getAccessToken || !chartAccess.vedic) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token || cancelled) return;
        const res = await fetch('/api/admin/prompts', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (!cancelled) {
            setPromptsError('Unable to load Prompt Library catalog.');
            setPromptsLoaded(true);
          }
          return;
        }
        const data = await res.json();
        const items: PromptCatalogItem[] = Array.isArray(data?.prompts)
          ? data.prompts.map((row: Record<string, unknown>) => ({
              slug: String(row.slug || '').trim().toLowerCase(),
              category: String(row.category || '').trim().toLowerCase(),
              display_name: String(row.display_name || row.slug || '').trim(),
              is_active: row.is_active !== false,
              prompt_body: typeof row.prompt_body === 'string' ? row.prompt_body : undefined,
            }))
          : [];
        if (!cancelled) {
          setPromptCatalog(items.filter((i) => Boolean(i.slug)));
          setPromptsError(null);
          setPromptsLoaded(true);
        }

        // Load Council's eligible aci_* specialist catalogue for Adaptive CI whitelist picker
        try {
          const readinessRes = await fetch('/api/admin/adaptive-ci/readiness', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (readinessRes.ok && !cancelled) {
            const rd = await readinessRes.json();
            const list = Array.isArray(rd?.readiness?.specialists)
              ? rd.readiness.specialists
              : [];
            const cleaned = list
              .map((s: Record<string, unknown>) => ({
                slug: String(s.slug || '').trim().toLowerCase(),
                label: String(s.label || s.slug || '').trim(),
                status: String(s.status || 'unknown').trim(),
              }))
              .filter(
                (s: { slug: string; label: string; status: string }) =>
                  Boolean(s.slug) &&
                  !s.slug.startsWith('consultant_') &&
                  s.slug !== 'aci_master' &&
                  !s.slug.startsWith('aci_format_') &&
                  isEligibleSharedModifierSlug(s.slug)
              );
            setCouncilSpecialistSlugs(cleaned);
            setCouncilCatalogueError(null);
          } else if (!cancelled) {
            setCouncilCatalogueError('Could not load Council Adaptive CI catalogue.');
          }
        } catch {
          if (!cancelled) {
            setCouncilCatalogueError('Could not load Council Adaptive CI catalogue.');
          }
        }
      } catch {
        if (!cancelled) {
          setPromptsError('Unable to load Prompt Library catalog.');
          setPromptsLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken, chartAccess.vedic]);

  const promptBySlug = useMemo(() => {
    const map = new Map<string, PromptCatalogItem>();
    for (const item of promptCatalog) {
      map.set(item.slug.toLowerCase(), item);
    }
    return map;
  }, [promptCatalog]);

  // Shared aci_* Master Modifiers (excludes aci_master, aci_format_*, consultant_*)
  const sharedModifierOptions = useMemo(() => {
    return promptCatalog
      .filter(
        (p) =>
          p.category === 'master_prompts' &&
          !p.slug.startsWith('consultant_') &&
          isEligibleSharedModifierSlug(p.slug)
      )
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
  }, [promptCatalog]);

  const generalModifierSelectOptions = useMemo(() => {
    const aciMatches = promptCatalog.filter(
      (p) => p.category === 'master_prompts' && p.slug.startsWith('aci_') && !p.slug.startsWith('aci_format_') && p.slug !== 'aci_master'
    );
    const list = aciMatches.map((p) => ({
      value: p.slug,
      label: `${p.display_name} (${p.slug})${p.is_active === false ? ' [Inactive]' : ''}`,
    }));
    const current = vedicCi.general_modifier_slug || 'aci_general';
    if (!list.some((o) => o.value === current)) {
      list.unshift({
        value: current,
        label: `${current} (Not found in catalog)`,
      });
    }
    return list;
  }, [promptCatalog, vedicCi.general_modifier_slug]);

  const temporalModifierSelectOptions = useMemo(() => {
    const aciMatches = promptCatalog.filter(
      (p) => p.category === 'master_prompts' && p.slug.startsWith('aci_') && !p.slug.startsWith('aci_format_') && p.slug !== 'aci_master'
    );
    const list = aciMatches.map((p) => ({
      value: p.slug,
      label: `${p.display_name} (${p.slug})${p.is_active === false ? ' [Inactive]' : ''}`,
    }));
    const current = vedicCi.temporal_modifier_slug || 'aci_temporal';
    if (!list.some((o) => o.value === current)) {
      list.unshift({
        value: current,
        label: `${current} (Not found in catalog)`,
      });
    }
    return list;
  }, [promptCatalog, vedicCi.temporal_modifier_slug]);

  const consultantModifierSelectOptions = useMemo(() => {
    const consultantPrompts = promptCatalog
      .filter((p) => p.category === 'master_prompts' && p.slug.startsWith('consultant_'))
      .sort((a, b) => a.display_name.localeCompare(b.display_name));
    const list = [
      { value: '', label: 'None (Use shared modifiers & Domain Intelligence only)' },
      ...consultantPrompts.map((p) => ({
        value: p.slug,
        label: `${p.display_name} (${p.slug})${p.is_active === false ? ' [Inactive]' : ''}`,
      })),
    ];
    if (
      vedicCi.consultant_master_modifier_slug &&
      !list.some((o) => o.value === vedicCi.consultant_master_modifier_slug)
    ) {
      list.push({
        value: vedicCi.consultant_master_modifier_slug,
        label: `${vedicCi.consultant_master_modifier_slug} (Not found in catalog)`,
      });
    }
    return list;
  }, [promptCatalog, vedicCi.consultant_master_modifier_slug]);

  const modifierWarnings = useMemo(() => {
    if (!chartAccess.vedic || !promptsLoaded || promptsError) return [];
    const warnings: string[] = [];
    const checkSlug = (slug: string | null | undefined, label: string) => {
      const normalized = String(slug || '').trim().toLowerCase();
      if (!normalized) return;
      const found = promptBySlug.get(normalized);
      if (!found) {
        warnings.push(`${label} "${normalized}" is missing from Prompt Library.`);
      } else if (found.is_active === false) {
        warnings.push(`${label} "${normalized}" is currently inactive.`);
      } else if (found.prompt_body !== undefined && !found.prompt_body.trim()) {
        warnings.push(`${label} "${normalized}" is empty.`);
      }
    };

    if (vedicCi.execution_mode === 'direct_ci' || vedicCi.execution_mode === 'adaptive_ci') {
      checkSlug(vedicCi.general_modifier_slug || 'aci_general', 'Mandatory General Modifier');
      if (vedicCi.include_temporal_modifier) {
        checkSlug(vedicCi.temporal_modifier_slug || 'aci_temporal', 'Temporal Modifier');
      }
      for (const slug of vedicCi.pinned_modifier_slugs) {
        checkSlug(slug, 'Pinned Shared Modifier');
      }
      if (vedicCi.execution_mode === 'adaptive_ci') {
        for (const slug of vedicCi.jev_allowed_specialist_slugs || []) {
          checkSlug(slug, 'JEV Allowed Specialist');
        }
      }
      if (vedicCi.consultant_master_modifier_slug) {
        checkSlug(vedicCi.consultant_master_modifier_slug, 'Consultant Master Modifier');
      }
    }
    return warnings;
  }, [chartAccess.vedic, promptsLoaded, promptsError, promptBySlug, vedicCi]);

  const toggleJevAllowedSpecialist = (slug: string) => {
    const clean = slug.trim().toLowerCase();
    if (!clean || !isEligibleSharedModifierSlug(clean)) return;
    updateVedicCi((prevCi) => {
      const current = Array.isArray(prevCi.jev_allowed_specialist_slugs)
        ? prevCi.jev_allowed_specialist_slugs
        : [];
      const exists = current.includes(clean);
      const next = exists
        ? current.filter((s) => s !== clean)
        : current.length < 24
        ? [...current, clean]
        : current;
      return { ...prevCi, jev_allowed_specialist_slugs: next };
    });
  };

  const togglePinnedModifier = (slug: string) => {
    const clean = slug.trim().toLowerCase();
    if (!clean || clean === 'consultant_' || clean.startsWith('consultant_')) return;
    updateVedicCi((prevCi) => {
      const exists = prevCi.pinned_modifier_slugs.includes(clean);
      const next = exists
        ? prevCi.pinned_modifier_slugs.filter((s) => s !== clean)
        : prevCi.pinned_modifier_slugs.length < 16
        ? [...prevCi.pinned_modifier_slugs, clean]
        : prevCi.pinned_modifier_slugs;
      return { ...prevCi, pinned_modifier_slugs: next };
    });
  };

  const filteredSharedModifiers = sharedModifierOptions.filter((m) => {
    if (m.slug === (vedicCi.general_modifier_slug || 'aci_general')) return false;
    if (vedicCi.include_temporal_modifier && m.slug === (vedicCi.temporal_modifier_slug || 'aci_temporal')) {
      return false;
    }
    const q = modifierSearch.trim().toLowerCase();
    if (!q) return true;
    return m.display_name.toLowerCase().includes(q) || m.slug.toLowerCase().includes(q);
  });

  const jevWhitelistOptions = useMemo(() => {
    const generalSlug = (vedicCi.general_modifier_slug || 'aci_general').toLowerCase();
    const temporalSlug = (vedicCi.temporal_modifier_slug || 'aci_temporal').toLowerCase();
    const source =
      councilSpecialistSlugs.length > 0
        ? councilSpecialistSlugs.map((s) => ({
            slug: s.slug,
            label: s.label,
            status: s.status,
          }))
        : sharedModifierOptions.map((m) => ({
            slug: m.slug,
            label: m.display_name,
            status: m.is_active === false ? 'inactive' : 'ready',
          }));
    return source.filter((item) => {
      if (item.slug === generalSlug || item.slug === temporalSlug) return false;
      const q = jevWhitelistSearch.trim().toLowerCase();
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.slug.toLowerCase().includes(q);
    });
  }, [
    councilSpecialistSlugs,
    sharedModifierOptions,
    vedicCi.general_modifier_slug,
    vedicCi.temporal_modifier_slug,
    jevWhitelistSearch,
  ]);

  const selectedCartridges = Array.isArray(draft.formula_cartridge_slugs)
    ? draft.formula_cartridge_slugs
    : [];

  const toggleCartridge = (slug: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const current = Array.isArray(prev.formula_cartridge_slugs)
        ? prev.formula_cartridge_slugs
        : [];
      const exists = current.includes(slug);
      const next = exists
        ? current.filter((s) => s !== slug)
        : current.length < 24
        ? [...current, slug]
        : current;
      return { ...prev, formula_cartridge_slugs: next };
    });
  };

  const filteredCartridges = formulaCartridges.filter((fc) => {
    const q = cartridgeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      fc.display_name.toLowerCase().includes(q) ||
      fc.slug.toLowerCase().includes(q) ||
      fc.subtitle.toLowerCase().includes(q) ||
      fc.system.toLowerCase().includes(q)
    );
  });

  const selectedSkillMeta =
    SKILL_LEVEL_OPTIONS.find((s) => s.value === (draft.skill_level || 'none_emotional')) ||
    SKILL_LEVEL_OPTIONS[0];
  const selectedAdvisoryMeta =
    COMPANION_ADVISORY_MODE_OPTIONS.find(
      (a) => a.value === (draft.advisory_mode || 'friend')
    ) || COMPANION_ADVISORY_MODE_OPTIONS[1];

  const domainIntelligenceText = v2.domain_intelligence || '';

  return (
    <div className="space-y-5">
      {/* Domain Expertise, Contemporary Domain Intelligence & Signature Methodology */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-3.5 w-3.5 text-[#8B7355]" />
          <span className="text-xs font-semibold text-[#3D3830]">
            Domain Craft, Entry Rules &amp; AI Disclosure
          </span>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Specialist Expertise (Astrological Lineage / Core Specialisation)
          </span>
          <textarea
            rows={3}
            value={v2.specialist_expertise}
            onChange={(e) => {
              const val = e.target.value;
              updateV2((prevV2) => ({ ...prevV2, specialist_expertise: val }));
            }}
            placeholder="Which traditions, techniques, or specific areas of study this consultant handles with mastery (e.g., Parashari, Jaimini, KP, Navamsa)..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5C5449]">
              Domain Intelligence (Contemporary Real-World Literacy)
            </span>
            <span className="font-mono text-[10px] tabular-nums text-[#8B8275]">
              {domainIntelligenceText.length.toLocaleString()} / {DOMAIN_INTELLIGENCE_MAX_CHARS.toLocaleString()} chars
            </span>
          </div>
          <p className="text-[11px] text-[#8B8275]">
            Distinct from astrological doctrine and personality. Describe practical, real-world fluency (e.g., modern dating, corporate leadership, startup founder dynamics, family transitions). Non-clinical, non-legal, non-financial guidance.
          </p>
          <textarea
            rows={5}
            maxLength={DOMAIN_INTELLIGENCE_MAX_CHARS}
            value={domainIntelligenceText}
            onChange={(e) => {
              const val = e.target.value.slice(0, DOMAIN_INTELLIGENCE_MAX_CHARS);
              updateV2((prevV2) => ({ ...prevV2, domain_intelligence: val }));
            }}
            placeholder="Modern domain reasoning, practical frameworks, blind spots to notice, and grounded real-world nuance this consultant brings alongside any chart work..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Signature Methodology (How They Unpack Problems)
          </span>
          <textarea
            rows={3}
            value={v2.signature_methodology}
            onChange={(e) => {
              const val = e.target.value;
              updateV2((prevV2) => ({ ...prevV2, signature_methodology: val }));
            }}
            placeholder="Step-by-step conversational instinct (e.g., mirror tension -> name pattern -> 1 grounded shift)..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Astrology &amp; Esoteric Entry Rule
            </span>
            <CustomSelect
              value={v2.astrology_entry_rule}
              onChange={(val) =>
                updateV2((prevV2) => ({
                  ...prevV2,
                  astrology_entry_rule: val as AstrologyEntryRule,
                }))
              }
              ariaLabel="Astrology entry rule"
              surface="elevated"
              className="w-full"
              options={ASTROLOGY_ENTRY_RULE_OPTIONS}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              AI Identity Disclosure Posture
            </span>
            <CustomSelect
              value={v2.ai_identity_disclosure}
              onChange={(val) =>
                updateV2((prevV2) => ({
                  ...prevV2,
                  ai_identity_disclosure: val as AiIdentityDisclosureMode,
                }))
              }
              ariaLabel="AI identity disclosure"
              surface="elevated"
              className="w-full"
              options={AI_DISCLOSURE_OPTIONS}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">Advisory Mode</span>
            <CustomSelect
              value={draft.advisory_mode || 'friend'}
              onChange={(val) =>
                setDraft((prev) =>
                  prev ? { ...prev, advisory_mode: val as CompanionAdvisoryMode } : prev
                )
              }
              ariaLabel="Companion advisory mode"
              surface="elevated"
              className="w-full"
              options={COMPANION_ADVISORY_MODE_OPTIONS}
            />
            <p className="text-[11px] text-[#8B8275]">{selectedAdvisoryMeta.description}</p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Legacy Skill Classification
            </span>
            <CustomSelect
              value={draft.skill_level}
              onChange={(val) =>
                setDraft((prev) =>
                  prev ? { ...prev, skill_level: val as CompanionSkillLevel } : prev
                )
              }
              ariaLabel="Companion skill level"
              surface="elevated"
              className="w-full"
              options={(() => {
                const base = ACTIVE_SKILL_LEVEL_OPTIONS;
                if (
                  draft.skill_level &&
                  !base.some((s) => s.value === draft.skill_level)
                ) {
                  const legacy = SKILL_LEVEL_OPTIONS.find(
                    (s) => s.value === draft.skill_level
                  );
                  if (legacy) return [...base, legacy];
                }
                return base;
              })()}
            />
            <p className="text-[11px] text-[#8B8275]">{selectedSkillMeta.description}</p>
          </div>
        </div>
      </div>

      {/* Analytical Investigation, Verification & Memory Isolation */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-[#8B7355]" />
            <span className="text-xs font-semibold text-[#3D3830]">
              Analytical Investigation, Verification &amp; Memory Isolation
            </span>
          </div>
          <p className="text-[11px] text-[#8B8275] mt-0.5">
            Authors this character&apos;s chart-inspection instincts, epistemic verification discipline, and case-memory boundary (stored in V2 snapshot; runtime enforcement wires in subsequent phases).
          </p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Analytical Investigation Strategy
          </span>
          <textarea
            rows={3}
            value={v2.investigation_strategy || ''}
            onChange={(e) => {
              const val = e.target.value;
              updateV2((prevV2) => ({ ...prevV2, investigation_strategy: val }));
            }}
            placeholder="Which placements, houses, Dashas, Nakshatras, aspects, or transits this practitioner checks first before forming a reading..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Epistemic Refinement &amp; Contradiction Testing (Not Stylistic Polishing)
          </span>
          <textarea
            rows={3}
            value={v2.refinement_philosophy || ''}
            onChange={(e) => {
              const val = e.target.value;
              updateV2((prevV2) => ({ ...prevV2, refinement_philosophy: val }));
            }}
            placeholder="How this character stress-tests hypotheses for conflicting chart signals, avoids forced certainty, and separates confirmed indicators from speculation..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">Verification Mode</span>
            <CustomSelect
              value={v2.verification_mode || 'neutral'}
              onChange={(val) =>
                updateV2((prevV2) => ({
                  ...prevV2,
                  verification_mode: val as CompanionVerificationMode,
                }))
              }
              ariaLabel="Companion verification mode"
              surface="elevated"
              className="w-full"
              options={VERIFICATION_MODE_OPTIONS}
            />
            <p className="text-[11px] text-[#8B8275]">
              {(
                VERIFICATION_MODE_OPTIONS.find(
                  (o) => o.value === (v2.verification_mode || 'neutral')
                ) || VERIFICATION_MODE_OPTIONS[0]
              ).description}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Astrological Memory Mode
            </span>
            <CustomSelect
              value={v2.astrological_memory_mode || 'independent'}
              onChange={(val) =>
                updateV2((prevV2) => ({
                  ...prevV2,
                  astrological_memory_mode: val as CompanionAstrologicalMemoryMode,
                }))
              }
              ariaLabel="Companion astrological memory mode"
              surface="elevated"
              className="w-full"
              options={ASTROLOGICAL_MEMORY_MODE_OPTIONS}
            />
            <p className="text-[11px] text-[#8B8275]">
              {(
                ASTROLOGICAL_MEMORY_MODE_OPTIONS.find(
                  (o) => o.value === (v2.astrological_memory_mode || 'independent')
                ) || ASTROLOGICAL_MEMORY_MODE_OPTIONS[0]
              ).description}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Analytical Execution Mode (O01–O12)
            </span>
            <CustomSelect
              value={v2.analytical_execution?.mode || 'single_pass'}
              onChange={(val) =>
                updateV2((prevV2) => ({
                  ...prevV2,
                  analytical_execution: {
                    ...(prevV2.analytical_execution || {}),
                    mode: val as CompanionAnalyticalExecutionMode,
                  },
                }))
              }
              ariaLabel="Companion analytical execution mode"
              surface="elevated"
              className="w-full"
              options={ANALYTICAL_EXECUTION_MODE_OPTIONS}
            />
            <p className="text-[11px] text-[#8B8275]">
              {(
                ANALYTICAL_EXECUTION_MODE_OPTIONS.find(
                  (o) => o.value === (v2.analytical_execution?.mode || 'single_pass')
                ) || ANALYTICAL_EXECUTION_MODE_OPTIONS[0]
              ).description}
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Default Investigation Depth Ceiling (D0–D5)
            </span>
            <CustomSelect
              value={v2.analytical_execution?.default_depth || ''}
              onChange={(val) =>
                updateV2((prevV2) => ({
                  ...prevV2,
                  analytical_execution: {
                    ...(prevV2.analytical_execution || {}),
                    default_depth: val ? (val as CompanionAnalyticalDepth) : undefined,
                  },
                }))
              }
              ariaLabel="Companion default investigation depth"
              surface="elevated"
              className="w-full"
              options={ANALYTICAL_DEPTH_OPTIONS}
            />
            <p className="text-[11px] text-[#8B8275]">
              {(
                ANALYTICAL_DEPTH_OPTIONS.find(
                  (o) => o.value === (v2.analytical_execution?.default_depth || '')
                ) || ANALYTICAL_DEPTH_OPTIONS[0]
              ).description}
            </p>
          </div>
        </div>
      </div>

      {/* Granular Chart Access 6 Toggles */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
        <div>
          <span className="text-xs font-semibold text-[#3D3830]">
            Granular Chart &amp; Context Data Access (6 Context Channels)
          </span>
          <p className="text-[11px] text-[#8B8275] mt-0.5">
            Controls which deterministic ephemeris / reading payloads are unlocked for this companion at runtime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {CHART_ACCESS_TOGGLES.map((item) => {
            const enabled = Boolean(chartAccess[item.key]);
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#3D3830]">{item.label}</p>
                  <p className="text-[11px] text-[#8B8275] truncate">{item.description}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  aria-label={item.label}
                  onClick={() =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            chart_access: {
                              ...EMPTY_COMPANION_CHART_ACCESS,
                              ...(prev.chart_access || {}),
                              [item.key]: !enabled,
                            },
                          }
                        : prev
                    )
                  }
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                    enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                      enabled ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vedic-Only Chart Intelligence & Modifiers (Phase 1: Direct CI) */}
      {chartAccess.vedic && (
        <div className="rounded-2xl border border-[#B8965A]/35 bg-[#FAF7F2] p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Compass className="h-3.5 w-3.5 text-[#8B7355]" />
                <span className="text-xs font-semibold text-[#3D3830]">
                  Vedic Chart Intelligence &amp; Modifiers
                </span>
              </div>
              <p className="text-[11px] text-[#8B8275] mt-0.5">
                Configure single-pass Direct CI using verified Migration 044 sheets and Prompt Library modifiers. Flagship Council, O01–O12, and non-Vedic consultants remain untouched.
              </p>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8B7355] shrink-0">
              Vedic Only
            </span>
          </div>

          {promptsError && (
            <div className="flex items-start gap-2 rounded-xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-3 py-2 text-[11px] text-[#7A3E36]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{promptsError}</span>
            </div>
          )}

          {modifierWarnings.length > 0 && (
            <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3 py-2.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#7A3E36]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {vedicCi.execution_mode === 'adaptive_ci' ? 'Adaptive CI' : 'Direct CI'} Blocked Until Resolved (No Silent Degradation)
                </span>
              </div>
              <ul className="list-disc pl-5 text-[11px] text-[#7A3E36] space-y-0.5">
                {modifierWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#5C5449]">
                Vedic Execution Mode
              </span>
              <CustomSelect
                value={vedicCi.execution_mode}
                onChange={(val) =>
                  updateVedicCi((prevCi) => ({
                    ...prevCi,
                    execution_mode: val as CompanionVedicCiExecutionMode,
                    require_general_modifier: true,
                  }))
                }
                ariaLabel="Vedic CI execution mode"
                surface="elevated"
                className="w-full"
                options={[
                  {
                    value: 'legacy_o01_o12',
                    label: 'Legacy O01–O12 (Unchanged)',
                  },
                  {
                    value: 'direct_ci',
                    label: 'Direct CI (Single Pass + Pinned Modifiers)',
                  },
                  {
                    value: 'adaptive_ci',
                    label: 'Adaptive CI (JEV Routing + Modifiers)',
                  },
                ]}
              />
              <p className="text-[11px] text-[#8B8275]">
                {vedicCi.execution_mode === 'adaptive_ci'
                  ? 'Single inference pass with JEV dynamic specialist routing over Council’s eligible aci_* catalogue + pinned/individual modifiers.'
                  : vedicCi.execution_mode === 'direct_ci'
                  ? 'Single inference pass with verified CI sheet + pinned Prompt Library modifiers. Zero legacy chart dump.'
                  : 'Retains the existing O01–O12 multi-pass pipeline unchanged.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#5C5449]">
                CI Representation
              </span>
              <CustomSelect
                value={vedicCi.representation}
                onChange={(val) =>
                  updateVedicCi((prevCi) => ({
                    ...prevCi,
                    representation: val as CompanionVedicCiRepresentation,
                  }))
                }
                ariaLabel="Vedic CI representation"
                surface="elevated"
                className="w-full"
                options={[
                  { value: 'micro', label: 'Micro (Compact Core Sheet)' },
                  { value: 'domain', label: 'Domain (Focused K08 Domain Sheet)' },
                  { value: 'full', label: 'Full (Complete Natal Sheet)' },
                ]}
              />
              <p className="text-[11px] text-[#8B8275]">
                Domain resolves to a K08 domain sheet from the user question; broad questions transparently load Micro.
              </p>
            </div>
          </div>

          {/* Data Sheet Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'include_temporal_ci',
                  label: 'Include Temporal CI',
                  description: 'Attach date-scoped Dasha/Gochar sheet (separate from Temporal Modifier).',
                },
                {
                  key: 'generate_temporal_if_missing',
                  label: 'Generate Temporal If Missing',
                  description: 'Rebuild missing date-scoped Temporal CI sheet on demand.',
                },
                {
                  key: 'strict_ci_only',
                  label: 'Strict CI Only',
                  description: 'Block explicitly if Natal CI is unavailable. Turning off permits legacy fallback with an Inspector warning.',
                },
              ] as const
            ).map((item) => {
              const enabled = Boolean(vedicCi[item.key]);
              return (
                <div
                  key={item.key}
                  className="flex items-start justify-between gap-2.5 rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#3D3830]">{item.label}</p>
                    <p className="text-[10px] leading-snug text-[#8B8275] mt-0.5">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={item.label}
                    onClick={() =>
                      updateVedicCi((prevCi) => ({
                        ...prevCi,
                        [item.key]: !enabled,
                        ...(item.key === 'strict_ci_only'
                          ? { allow_legacy_fallback: enabled }
                          : {}),
                      }))
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer mt-0.5 ${
                      enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                        enabled ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {(vedicCi.execution_mode === 'direct_ci' || vedicCi.execution_mode === 'adaptive_ci') && (
            <div className="space-y-4 pt-3 border-t border-[#3D3830]/10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Mandatory General Modifier */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#5C5449]">
                      Mandatory General Modifier
                    </span>
                    <span className="font-mono text-[10px] text-[#2D6A4F]">Required</span>
                  </div>
                  <CustomSelect
                    value={vedicCi.general_modifier_slug || 'aci_general'}
                    onChange={(val) =>
                      updateVedicCi((prevCi) => ({
                        ...prevCi,
                        require_general_modifier: true,
                        general_modifier_slug: val || 'aci_general',
                      }))
                    }
                    ariaLabel="Mandatory General Modifier"
                    surface="elevated"
                    className="w-full"
                    options={generalModifierSelectOptions}
                  />
                  <p className="text-[11px] text-[#8B8275]">
                    Shared investigation standards, factual integrity, and adjudication rules. Always required in Direct CI &amp; Adaptive CI.
                  </p>
                </div>

                {/* Individual Consultant Master Modifier */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#5C5449]">
                      Individual Consultant Master Modifier
                    </span>
                    <span className="font-mono text-[10px] text-[#8B8275]">consultant_*</span>
                  </div>
                  <CustomSelect
                    value={vedicCi.consultant_master_modifier_slug || ''}
                    onChange={(val) =>
                      updateVedicCi((prevCi) => ({
                        ...prevCi,
                        consultant_master_modifier_slug: val ? val : null,
                      }))
                    }
                    ariaLabel="Individual Consultant Master Modifier"
                    surface="elevated"
                    className="w-full"
                    options={consultantModifierSelectOptions}
                  />
                  <p className="text-[11px] text-[#8B8275]">
                    Loaded from Prompt Library&apos;s Consultant Prompts group. Framed as this practitioner&apos;s lens within shared integrity.
                  </p>
                </div>
              </div>

              {/* Independent Temporal Modifier (Separate from Temporal CI sheet) */}
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#3D3830]">
                      Inject Temporal Modifier Instructions
                    </p>
                    <p className="text-[11px] text-[#8B8275]">
                      Independent from Include Temporal CI above. Controls whether predictive timing instructions are injected into the prompt.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(vedicCi.include_temporal_modifier)}
                    aria-label="Inject Temporal Modifier Instructions"
                    onClick={() =>
                      updateVedicCi((prevCi) => ({
                        ...prevCi,
                        include_temporal_modifier: !prevCi.include_temporal_modifier,
                      }))
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                      vedicCi.include_temporal_modifier ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                        vedicCi.include_temporal_modifier ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {vedicCi.include_temporal_modifier && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#5C5449]">
                      Temporal Modifier Prompt
                    </span>
                    <CustomSelect
                      value={vedicCi.temporal_modifier_slug || 'aci_temporal'}
                      onChange={(val) =>
                        updateVedicCi((prevCi) => ({
                          ...prevCi,
                          temporal_modifier_slug: val || 'aci_temporal',
                        }))
                      }
                      ariaLabel="Temporal Modifier Prompt"
                      surface="elevated"
                      className="w-full"
                      options={temporalModifierSelectOptions}
                    />
                  </div>
                )}
              </div>

              {/* Pinned Shared Modifiers Multi-Select */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-medium text-[#5C5449]">
                      Pinned Shared Modifiers ({vedicCi.pinned_modifier_slugs.length}/16)
                    </span>
                    <p className="text-[11px] text-[#8B8275]">
                      Select shared <span className="font-mono">aci_*</span> Master Modifiers (excludes <span className="font-mono">aci_master</span>, <span className="font-mono">aci_format_*</span>, and <span className="font-mono">consultant_*</span>).
                    </p>
                  </div>
                  <input
                    type="text"
                    value={modifierSearch}
                    onChange={(e) => setModifierSearch(e.target.value)}
                    placeholder="Filter shared modifiers..."
                    className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
                  />
                </div>

                {!promptsLoaded ? (
                  <p className="text-[11px] text-[#8B8275]">Loading Prompt Library modifiers...</p>
                ) : filteredSharedModifiers.length === 0 ? (
                  <p className="text-[11px] text-[#8B8275]">
                    No matching shared <span className="font-mono">aci_*</span> modifiers found in Prompt Library.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                    {filteredSharedModifiers.map((mod) => {
                      const active = vedicCi.pinned_modifier_slugs.includes(mod.slug);
                      return (
                        <button
                          key={mod.slug}
                          type="button"
                          onClick={() => togglePinnedModifier(mod.slug)}
                          className={`text-left rounded-xl border px-3 py-2 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                              : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#3D3830] hover:border-[#3D3830]/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium truncate">
                              {mod.display_name}
                            </span>
                            {mod.is_active === false && (
                              <span
                                className={`font-mono text-[10px] shrink-0 ${
                                  active ? 'text-[#EAE3D7]' : 'text-[#7A3E36]'
                                }`}
                              >
                                Inactive
                              </span>
                            )}
                          </div>
                          <p
                            className={`font-mono text-[10px] truncate mt-0.5 ${
                              active ? 'text-[#EAE3D7]' : 'text-[#8B8275]'
                            }`}
                          >
                            {mod.slug}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Surface any pinned slug that is no longer in the catalog */}
                {vedicCi.pinned_modifier_slugs
                  .filter((slug) => !sharedModifierOptions.some((o) => o.slug === slug))
                  .map((missingSlug) => (
                    <div
                      key={missingSlug}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3 py-1.5 text-[11px] text-[#7A3E36]"
                    >
                      <span>
                        Missing pinned modifier: <span className="font-mono">{missingSlug}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => togglePinnedModifier(missingSlug)}
                        className="underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
              </div>
              {/* Phase 2: Adaptive CI (JEV Dynamic Routing) Controls */}
              {vedicCi.execution_mode === 'adaptive_ci' && (
                <div className="rounded-xl border border-[#B8965A]/35 bg-[#FDFBF7] p-3.5 space-y-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#3D3830]">
                        Adaptive CI · JEV Dynamic Routing
                      </p>
                      <p className="text-[11px] text-[#8B8275] mt-0.5">
                        Dynamically selects relevant <span className="font-mono">aci_*</span> specialist modifiers per turn using Council&apos;s existing JEV classifier. <span className="font-mono">consultant_*</span> prompts are strictly excluded.
                      </p>
                    </div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#8B7355] shrink-0">
                      Phase 2
                    </span>
                  </div>

                  {councilCatalogueError && (
                    <p className="text-[11px] text-[#7A3E36]">{councilCatalogueError}</p>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          key: 'jev_use_council_catalogue',
                          label: 'Use Council Catalogue',
                          description: 'Pull enabled/published aci_* specialists from Council Adaptive CI config.',
                          defaultValue: true,
                        },
                        {
                          key: 'jev_always_include_pinned',
                          label: 'Always Include Pinned',
                          description: 'Merge pinned modifiers alongside JEV-selected specialists (deduped).',
                          defaultValue: true,
                        },
                        {
                          key: 'jev_auto_temporal_modifier',
                          label: 'Auto Temporal Modifier',
                          description: 'Load Temporal Modifier automatically when JEV detects timing intent.',
                          defaultValue: true,
                        },
                      ] as const
                    ).map((item) => {
                      const enabled =
                        typeof vedicCi[item.key] === 'boolean'
                          ? Boolean(vedicCi[item.key])
                          : item.defaultValue;
                      return (
                        <div
                          key={item.key}
                          className="flex items-start justify-between gap-2.5 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#3D3830]">{item.label}</p>
                            <p className="text-[10px] leading-snug text-[#8B8275] mt-0.5">
                              {item.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={item.label}
                            onClick={() =>
                              updateVedicCi((prevCi) => ({
                                ...prevCi,
                                [item.key]: !enabled,
                              }))
                            }
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer mt-0.5 ${
                              enabled ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
                            }`}
                          >
                            <span
                              className={`h-4 w-4 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                                enabled ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-[#5C5449]">
                        Max JEV Specialists
                      </span>
                      <CustomSelect
                        value={
                          typeof vedicCi.jev_max_specialists === 'number'
                            ? String(vedicCi.jev_max_specialists)
                            : 'inherit'
                        }
                        onChange={(val) =>
                          updateVedicCi((prevCi) => ({
                            ...prevCi,
                            jev_max_specialists:
                              val === 'inherit' ? null : Math.max(0, Math.min(6, Number(val))),
                          }))
                        }
                        ariaLabel="Max JEV specialists"
                        surface="elevated"
                        className="w-full"
                        options={[
                          { value: 'inherit', label: 'Inherit Council Default' },
                          { value: '0', label: '0 (Classify Intent / Fluency Only)' },
                          { value: '1', label: '1 Specialist' },
                          { value: '2', label: '2 Specialists' },
                          { value: '3', label: '3 Specialists' },
                          { value: '4', label: '4 Specialists' },
                          { value: '5', label: '5 Specialists' },
                          { value: '6', label: '6 Specialists' },
                        ]}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-medium text-[#5C5449]">
                        JEV Failure / Timeout Policy
                      </span>
                      <CustomSelect
                        value={vedicCi.jev_fallback_policy || 'use_pinned_and_warn'}
                        onChange={(val) =>
                          updateVedicCi((prevCi) => ({
                            ...prevCi,
                            jev_fallback_policy: val as CompanionVedicCiJevFallbackPolicy,
                          }))
                        }
                        ariaLabel="JEV failure policy"
                        surface="elevated"
                        className="w-full"
                        options={[
                          {
                            value: 'use_pinned_and_warn',
                            label: 'Use Pinned Modifiers & Warn in Inspector',
                          },
                          {
                            value: 'block_turn',
                            label: 'Block Turn Explicitly (0 Credits)',
                          },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Optional Whitelist of Allowed Specialists */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium text-[#5C5449]">
                          Allowed Specialist Whitelist ({(vedicCi.jev_allowed_specialist_slugs || []).length} selected)
                        </span>
                        <p className="text-[11px] text-[#8B8275]">
                          Leave empty to allow the full eligible Council catalogue. Select items to constrain JEV for semi-specialized consultants.
                        </p>
                      </div>
                      <input
                        type="text"
                        value={jevWhitelistSearch}
                        onChange={(e) => setJevWhitelistSearch(e.target.value)}
                        placeholder="Filter whitelist..."
                        className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
                      />
                    </div>
                    {jevWhitelistOptions.length === 0 ? (
                      <p className="text-[11px] text-[#8B8275]">
                        No eligible <span className="font-mono">aci_*</span> specialists found for filtering.
                      </p>
                    ) : (
                      <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                        {jevWhitelistOptions.map((opt) => {
                          const selected = (vedicCi.jev_allowed_specialist_slugs || []).includes(opt.slug);
                          return (
                            <button
                              key={opt.slug}
                              type="button"
                              onClick={() => toggleJevAllowedSpecialist(opt.slug)}
                              className={`text-left rounded-xl border px-3 py-1.5 transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                                  : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830] hover:border-[#3D3830]/30'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium truncate">{opt.label}</span>
                                <span
                                  className={`font-mono text-[10px] shrink-0 ${
                                    selected ? 'text-[#EAE3D7]' : 'text-[#8B8275]'
                                  }`}
                                >
                                  {opt.status}
                                </span>
                              </div>
                              <p
                                className={`font-mono text-[10px] truncate ${
                                  selected ? 'text-[#EAE3D7]' : 'text-[#8B8275]'
                                }`}
                              >
                                {opt.slug}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <p className="text-[10px] text-[#8B8275]">
            Note: Formula Cartridges below remain reserved for Western (<span className="font-mono">w_*</span>) cartridges.
          </p>
        </div>
      )}

      {/* Formula Cartridges Multi-Select */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-[#3D3830]">
              Formula Cartridges ({selectedCartridges.length}/24)
            </span>
            <p className="text-[11px] text-[#8B8275] mt-0.5">
              Optional legacy Western (<span className="font-mono">w_*</span>) formula cartridges injected only when Western chart access applies.
            </p>
          </div>
          <input
            type="text"
            value={cartridgeSearch}
            onChange={(e) => setCartridgeSearch(e.target.value)}
            placeholder="Filter cartridges..."
            className="rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none"
          />
        </div>

        <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
          {filteredCartridges.map((fc) => {
            const active = selectedCartridges.includes(fc.slug);
            return (
              <button
                key={fc.slug}
                type="button"
                onClick={() => toggleCartridge(fc.slug)}
                className={`text-left rounded-xl border px-3 py-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                    : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#3D3830] hover:border-[#3D3830]/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium truncate">{fc.display_name}</span>
                  <span
                    className={`font-mono text-[10px] uppercase shrink-0 ${
                      active ? 'text-[#EAE3D7]' : 'text-[#8B8275]'
                    }`}
                  >
                    {fc.system}
                  </span>
                </div>
                <p
                  className={`text-[10px] truncate mt-0.5 ${
                    active ? 'text-[#EAE3D7]' : 'text-[#8B8275]'
                  }`}
                >
                  {fc.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Guardrails, Rule Precedence & Visibility */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-3.5 w-3.5 text-[#8B7355]" />
          <span className="text-xs font-semibold text-[#3D3830]">
            Esoteric Guardrails, Rule Inheritance &amp; Hub Visibility
          </span>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            V2 Esoteric / Boundary Guardrails
          </span>
          <textarea
            rows={3}
            value={v2.esoteric_guardrails}
            onChange={(e) => {
              const val = e.target.value;
              updateV2((prevV2) => ({ ...prevV2, esoteric_guardrails: val }));
            }}
            placeholder="Non-fatalism, no medical/legal advice, no fabricated placements..."
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Layer 1: Hard Rules (Strict Companion Guardrails)
          </span>
          <textarea
            rows={4}
            value={draft.hard_rules}
            onChange={(e) =>
              setDraft((prev) => (prev ? { ...prev, hard_rules: e.target.value } : prev))
            }
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Layer 2: Soft Rules (Default Conversational Instincts)
          </span>
          <textarea
            rows={3}
            value={draft.soft_rules}
            onChange={(e) =>
              setDraft((prev) => (prev ? { ...prev, soft_rules: e.target.value } : prev))
            }
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] p-3 font-mono text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
          />
        </label>

        <div className="divide-y divide-[#3D3830]/10 rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5">
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#3D3830]">
                Override Pillar Group Rules
              </p>
              <p className="text-[11px] text-[#8B8275] mt-0.5">
                When ON, skips inherited pillar group posture instructions so this companion runs purely on individual configuration.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(draft.override_group_rules)}
              aria-label="Override pillar group rules"
              onClick={() =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, override_group_rules: !prev.override_group_rules }
                    : prev
                )
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                draft.override_group_rules ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                  draft.override_group_rules ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#3D3830]">
                Override Global Companion Rules
              </p>
              <p className="text-[11px] text-[#8B8275] mt-0.5">
                When ON, this companion&apos;s own Hard &amp; Soft Rules take precedence over Global Constitution Layer 1.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.override_global_rules}
              aria-label="Override global companion rules"
              onClick={() =>
                setDraft((prev) =>
                  prev
                    ? { ...prev, override_global_rules: !prev.override_global_rules }
                    : prev
                )
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                draft.override_global_rules ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                  draft.override_global_rules ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-xs font-semibold text-[#3D3830]">Active in Companion Hub</p>
              <p className="text-[11px] text-[#8B8275] mt-0.5">
                Hidden companions stay preserved for existing threads without appearing in public matching.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.is_active}
              aria-label="Companion active in hub"
              onClick={() =>
                setDraft((prev) =>
                  prev ? { ...prev, is_active: !prev.is_active } : prev
                )
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors cursor-pointer ${
                draft.is_active ? 'bg-[#4A453D]' : 'bg-[#D6CEC0]'
              }`}
            >
              <span
                className={`h-5 w-5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform ${
                  draft.is_active ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanionSpecialistRulesTab;
