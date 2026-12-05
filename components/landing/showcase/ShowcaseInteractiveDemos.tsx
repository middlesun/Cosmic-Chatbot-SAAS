import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Layers,
  Lock,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Target,
  UserCheck,
} from 'lucide-react';
import {
  PREVIEW_INTELLIGENCE_PROFILES,
  getPreviewSlice,
  getPreviewSummary,
} from '../../app/intelligence/intelligencePreviewFixture';
import {
  resolveDynamicEntity,
  type DynamicEntityRole,
} from '../../app/intelligence/dynamicEntityResolver';
import type { ChartIntelligenceSliceKey } from '../../app/intelligence/intelligenceTypes';
import type { ShowcaseInteractiveDemoKey } from './showcaseTypes';

const PREVIEW_TARGET_DATE = '2026-11-17';

/* -------------------------------------------------------------------------- */
/* 1. Role Binding Switcher (Professional Workstation)                        */
/* -------------------------------------------------------------------------- */

interface BoundPanelSpec {
  slot: string;
  panelTitle: string;
  roleLabel: string;
  planet: string;
  detail: string;
}

const ROLE_BINDING_FALLBACKS: Record<
  string,
  {
    ascendantSign: string;
    lagnesh: { planet: string; detail: string };
    tenthLord: { planet: string; detail: string };
    seventhLord: { planet: string; detail: string };
    activeMdAd: { planet: string; detail: string };
    strongestShadbala: { planet: string; detail: string };
  }
> = {
  'preview-prof-1': {
    ascendantSign: 'Virgo',
    lagnesh: { planet: 'Mercury', detail: 'Lagnesh' },
    tenthLord: { planet: 'Mercury', detail: 'H10 Lord · Gemini' },
    seventhLord: { planet: 'Jupiter', detail: 'H7 Lord · Pisces' },
    activeMdAd: { planet: 'Saturn / Jupiter', detail: 'Active MD / AD' },
    strongestShadbala: { planet: 'Saturn', detail: 'Top Shadbala (1.73×)' },
  },
  'preview-prof-2': {
    ascendantSign: 'Taurus',
    lagnesh: { planet: 'Venus', detail: 'Lagnesh' },
    tenthLord: { planet: 'Saturn', detail: 'H10 Lord · Aquarius' },
    seventhLord: { planet: 'Mars', detail: 'H7 Lord · Scorpio' },
    activeMdAd: { planet: 'Venus / Moon', detail: 'Active MD / AD' },
    strongestShadbala: { planet: 'Jupiter', detail: 'Top Shadbala (1.62×)' },
  },
};

function safeResolveRole(
  role: DynamicEntityRole,
  summary: unknown,
  getSlice: (key: ChartIntelligenceSliceKey) => unknown,
  fallback: { planet: string; detail: string }
): { planet: string; detail: string } {
  try {
    const resolved = resolveDynamicEntity(role, summary, getSlice);
    if (resolved?.label && resolved.label !== 'Resolving…') {
      return {
        planet: resolved.label,
        detail: resolved.detail || fallback.detail,
      };
    }
  } catch {
    // Defensive fallback if optional preview slice field is absent
  }
  return fallback;
}

const RoleBindingSwitcherDemo: React.FC = () => {
  const demoProfiles = useMemo(
    () => PREVIEW_INTELLIGENCE_PROFILES.slice(0, 2),
    []
  );
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    demoProfiles[0]?.id || 'preview-prof-1'
  );

  const activeProfile = useMemo(
    () =>
      demoProfiles.find((p) => p.id === selectedProfileId) || demoProfiles[0],
    [demoProfiles, selectedProfileId]
  );

  const boundSnapshot = useMemo(() => {
    const fallback =
      ROLE_BINDING_FALLBACKS[activeProfile?.id || 'preview-prof-1'] ||
      ROLE_BINDING_FALLBACKS['preview-prof-1'];

    let summary: ReturnType<typeof getPreviewSummary> | null = null;
    const sliceCache = new Map<ChartIntelligenceSliceKey, unknown>();

    if (activeProfile) {
      try {
        summary = getPreviewSummary(
          activeProfile,
          PREVIEW_TARGET_DATE,
          'whole_sign'
        );
      } catch {
        summary = null;
      }
    }

    const getCachedSlice = (sliceKey: ChartIntelligenceSliceKey) => {
      if (!activeProfile) return null;
      if (sliceCache.has(sliceKey)) return sliceCache.get(sliceKey);
      try {
        const res = getPreviewSlice(
          activeProfile,
          sliceKey,
          'whole_sign',
          PREVIEW_TARGET_DATE
        );
        sliceCache.set(sliceKey, res);
        return res;
      } catch {
        return null;
      }
    };

    const rawAsc = (summary as { overview?: { anchors?: { ascendant?: { sign?: string } } } } | null)
      ?.overview?.anchors?.ascendant?.sign;
    const ascendantSign = rawAsc || fallback.ascendantSign;

    const lagnesh = safeResolveRole(
      'ascendant_lord',
      summary,
      getCachedSlice,
      fallback.lagnesh
    );
    const tenthLord = safeResolveRole(
      'house_lord_10',
      summary,
      getCachedSlice,
      fallback.tenthLord
    );
    const seventhLord = safeResolveRole(
      'house_lord_7',
      summary,
      getCachedSlice,
      fallback.seventhLord
    );
    const md = safeResolveRole('active_md_lord', summary, getCachedSlice, {
      planet: fallback.activeMdAd.planet.split(' / ')[0] || 'Saturn',
      detail: 'Active MD Lord',
    });
    const ad = safeResolveRole('active_ad_lord', summary, getCachedSlice, {
      planet: fallback.activeMdAd.planet.split(' / ')[1] || 'Jupiter',
      detail: 'Active AD Lord',
    });
    const strongest = safeResolveRole(
      'strongest_shadbala',
      summary,
      getCachedSlice,
      fallback.strongestShadbala
    );

    const panels: BoundPanelSpec[] = [
      {
        slot: '01',
        panelTitle: 'Identity Anchor',
        roleLabel: 'Lagnesh',
        planet: lagnesh.planet,
        detail: lagnesh.detail,
      },
      {
        slot: '02',
        panelTitle: 'Vocation Dossier',
        roleLabel: '10th Lord',
        planet: tenthLord.planet,
        detail: tenthLord.detail,
      },
      {
        slot: '03',
        panelTitle: 'Partnership Axis',
        roleLabel: '7th Lord',
        planet: seventhLord.planet,
        detail: seventhLord.detail,
      },
      {
        slot: '04',
        panelTitle: 'Running Dasha',
        roleLabel: 'Active MD / AD Lord',
        planet: `${md.planet} / ${ad.planet}`,
        detail: 'Mahadasha / Antardasha',
      },
      {
        slot: '05',
        panelTitle: 'Strength Leader',
        roleLabel: 'Strongest Shadbala',
        planet: strongest.planet,
        detail: strongest.detail,
      },
    ];

    return { ascendantSign, panels };
  }, [activeProfile]);

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#4F473D] to-[#3F3830] p-4 sm:p-6 text-[#FAF7F2] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#2E2822]/40">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#E0C082]">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Interactive Demo · Live Role Re-Binding</span>
          </div>
          <p className="text-xs text-[#E6DFD3]">
            Switch client profiles and watch all five workspace panels re-bind automatically.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sample chart profiles"
          className="inline-flex items-center rounded-xl bg-[#352F28] p-1 gap-1 self-start sm:self-auto shrink-0"
        >
          {demoProfiles.map((profile) => {
            const isSelected = profile.id === activeProfile?.id;
            const lagna =
              profile.id === 'preview-prof-2' ? 'Taurus Lagna' : 'Virgo Lagna';
            const displayName =
              profile.id === 'preview-prof-2'
                ? 'Priya Sharma'
                : profile.short_name || 'Aarav';
            return (
              <button
                key={profile.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedProfileId(profile.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D1AF6F] ${
                  isSelected
                    ? 'bg-[#D1AF6F] text-[#2D2721]'
                    : 'text-[#EAE3D7]/80 hover:text-[#FAF7F2] hover:bg-[#4F473D]/80'
                }`}
              >
                <span className="block text-[11.5px] font-bold leading-tight whitespace-nowrap">
                  {displayName}
                </span>
                <span
                  className={`block font-mono text-[9.5px] leading-tight whitespace-nowrap ${
                    isSelected ? 'text-[#2D2721]/80' : 'text-[#C9BFB0]'
                  }`}
                >
                  {lagna}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {boundSnapshot.panels.map((panel) => (
          <div
            key={panel.slot}
            className="min-w-0 rounded-xl bg-[#3A332B] p-3.5 flex flex-col justify-between gap-2.5 transition-colors duration-200 hover:bg-[#433B32]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-[0.11em] text-[#C9BFB0] truncate">
                {panel.roleLabel}
              </span>
              <span className="font-mono text-[9.5px] text-[#E0C082] tabular-nums shrink-0">
                #{panel.slot}
              </span>
            </div>

            <div className="space-y-0.5 min-w-0">
              <p className="font-cc-display text-[17px] font-semibold tracking-[-0.01em] text-[#FAF7F2] leading-tight truncate">
                {panel.planet}
              </p>
              <p className="font-mono text-[10.5px] text-[#E6DFD3]/90 tabular-nums truncate">
                {panel.detail}
              </p>
            </div>

            <p className="pt-2 border-t border-[#4F473D]/70 text-[10px] text-[#B5AA9A] truncate">
              {panel.panelTitle}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
        <p className="font-['Cormorant_Garamond',Georgia,serif] italic text-[15px] text-[#EDE6DA]">
          Same saved workspace layout. Zero manual re-selection.
        </p>
        <span className="font-mono text-[10px] text-[#C9BFB0] tabular-nums">
          Illustrative sample chart · {boundSnapshot.ascendantSign} Ascendant
        </span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Authority Split Card (Planetary Authority)                              */
/* -------------------------------------------------------------------------- */

interface AuthorityPlanetSample {
  id: 'saturn' | 'mercury' | 'jupiter';
  name: string;
  tag: string;
  placement: string;
  shadbalaRatio: string;
  strengthScore: number;
  authorityScore: number;
  criticalityScore: number;
  leaderAxis: string;
  explanation: string;
}

const AUTHORITY_SAMPLES: AuthorityPlanetSample[] = [
  {
    id: 'saturn',
    name: 'Saturn',
    tag: 'Strongest Raw Strength',
    placement: 'Capricorn H5 · Own Sign (Vakri)',
    shadbalaRatio: '1.73× BPHS min',
    strengthScore: 92,
    authorityScore: 68,
    criticalityScore: 58,
    leaderAxis: 'Leads Classical Strength',
    explanation:
      'Ranks first in raw Shadbala Virupas thanks to own-sign placement and retrograde Cheshta strength—yet carries less executive command over identity and career than Mercury.',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    tag: 'Highest 10D Authority',
    placement: 'Leo H12 · Lagnesh & 10th Lord',
    shadbalaRatio: '1.12× BPHS min',
    strengthScore: 58,
    authorityScore: 94,
    criticalityScore: 86,
    leaderAxis: 'Leads 10D Authority',
    explanation:
      'Carries modest raw Shadbala compared to Saturn, yet governs both the Ascendant and 10th house—steering identity, intellect and vocational agenda across the horoscope.',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    tag: 'Highest Structural Criticality',
    placement: 'Virgo H1 · 4th & 7th Lord',
    shadbalaRatio: '1.20× BPHS min',
    strengthScore: 64,
    authorityScore: 79,
    criticalityScore: 91,
    leaderAxis: 'Leads Criticality Load',
    explanation:
      'Sits angular in the rising sign whilst ruling both domestic foundation (H4) and partnership (H7). Any transit or period pressure here reverberates widest across chart hubs.',
  },
];

const SvgProgressBar: React.FC<{ value: number; tone: 'brass' | 'emerald' | 'sand' }> = ({
  value,
  tone,
}) => {
  const clamped = Math.max(4, Math.min(100, value));
  const fill =
    tone === 'brass' ? '#D1AF6F' : tone === 'emerald' ? '#69C297' : '#D9CFC0';
  return (
    <svg
      viewBox="0 0 100 6"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="w-full h-2 rounded-full overflow-hidden block"
    >
      <rect x="0" y="0" width="100" height="6" rx="3" fill="#5A5146" />
      <rect x="0" y="0" width={clamped} height="6" rx="3" fill={fill} />
    </svg>
  );
};

const AuthoritySplitCardDemo: React.FC = () => {
  const [selectedId, setSelectedId] =
    useState<AuthorityPlanetSample['id']>('mercury');

  const active =
    AUTHORITY_SAMPLES.find((p) => p.id === selectedId) || AUTHORITY_SAMPLES[1];

  const metrics: Array<{
    label: string;
    score: number;
    tone: 'brass' | 'emerald' | 'sand';
    note: string;
  }> = [
    {
      label: 'Classical Strength (Shadbala)',
      score: active.strengthScore,
      tone: 'sand',
      note: active.shadbalaRatio,
    },
    {
      label: '10D Functional Authority',
      score: active.authorityScore,
      tone: 'brass',
      note: 'Relative rank weight',
    },
    {
      label: 'Structural Criticality',
      score: active.criticalityScore,
      tone: 'emerald',
      note: 'Downstream hub load',
    },
  ];

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#4F473D] to-[#3F3830] p-4 sm:p-6 text-[#FAF7F2] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#2E2822]/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#E0C082]">
            <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Interactive Demo · Why Axes Never Collapse</span>
          </div>
          <p className="text-xs text-[#E6DFD3]">
            Compare three planets in one chart: strongest ≠ most authoritative ≠ most critical.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sample planets"
          className="inline-flex items-center rounded-xl bg-[#352F28] p-1 gap-1 self-start sm:self-auto"
        >
          {AUTHORITY_SAMPLES.map((planet) => {
            const isSelected = planet.id === active.id;
            return (
              <button
                key={planet.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(planet.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D1AF6F] ${
                  isSelected
                    ? 'bg-[#D1AF6F] text-[#2D2721]'
                    : 'text-[#EAE3D7]/80 hover:text-[#FAF7F2] hover:bg-[#4F473D]/80'
                }`}
              >
                {planet.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-xl bg-[#3A332B] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-cc-display text-lg font-semibold text-[#FAF7F2] leading-tight">
                {active.name}{' '}
                <span className="text-xs font-sans font-normal text-[#C9BFB0]">
                  · {active.placement}
                </span>
              </p>
            </div>
            <span className="font-mono text-[10.5px] font-medium text-[#E0C082] tabular-nums">
              {active.leaderAxis}
            </span>
          </div>

          <div className="space-y-3">
            {metrics.map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11.5px]">
                  <span className="text-[#EDE6DA] font-medium">{m.label}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#FAF7F2]">
                    {m.score}
                    <span className="text-[#B5AA9A]">/100</span>
                    <span className="text-[#C9BFB0] ml-2 hidden sm:inline">
                      ({m.note})
                    </span>
                  </span>
                </div>
                <SvgProgressBar value={m.score} tone={m.tone} />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-xl bg-[#363028] p-4">
          <div className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#E0C082]">
              {active.tag}
            </p>
            <p className="text-[12.5px] leading-relaxed text-[#E6DFD3]">
              {active.explanation}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#4F473D]/70 text-center">
            <div className="rounded-lg bg-[#4A4239] px-2 py-1.5">
              <p className="text-[9px] uppercase tracking-[0.08em] text-[#C9BFB0]">
                Strongest
              </p>
              <p className="font-mono text-[11px] font-semibold text-[#FAF7F2] mt-0.5">
                Saturn
              </p>
            </div>
            <div className="rounded-lg bg-[#4A4239] px-2 py-1.5">
              <p className="text-[9px] uppercase tracking-[0.08em] text-[#E0C082]">
                Authority
              </p>
              <p className="font-mono text-[11px] font-semibold text-[#FAF7F2] mt-0.5">
                Mercury
              </p>
            </div>
            <div className="rounded-lg bg-[#4A4239] px-2 py-1.5">
              <p className="text-[9px] uppercase tracking-[0.08em] text-[#69C297]">
                Critical
              </p>
              <p className="font-mono text-[11px] font-semibold text-[#FAF7F2] mt-0.5">
                Jupiter
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="text-[10.5px] text-[#C9BFB0] font-mono tabular-nums">
        Illustrative sample chart (Virgo Lagna) · Bars depict relative scaled positions within this horoscope.
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. House Frame Shift Switcher (House Strength & Influence)                 */
/* -------------------------------------------------------------------------- */

type DemoHouseFrame = 'whole_sign' | 'sripati' | 'placidus_kp';

interface FramePlanetRow {
  planet: string;
  sign: string;
  dms: string;
  whole_sign: number;
  sripati: number;
  placidus_kp: number;
  note: string;
}

const HOUSE_FRAME_ROWS: FramePlanetRow[] = [
  {
    planet: 'Moon',
    sign: 'Virgo',
    dms: '18°24′',
    whole_sign: 1,
    sripati: 1,
    placidus_kp: 1,
    note: 'Near Lagna degree — frame invariant',
  },
  {
    planet: 'Jupiter',
    sign: 'Virgo',
    dms: '21°36′',
    whole_sign: 1,
    sripati: 1,
    placidus_kp: 1,
    note: 'Steady angular anchor across all frames',
  },
  {
    planet: 'Sun',
    sign: 'Leo',
    dms: '02°48′',
    whole_sign: 12,
    sripati: 11,
    placidus_kp: 11,
    note: 'Early-sign cusp pulls back into H11',
  },
  {
    planet: 'Mercury',
    sign: 'Leo',
    dms: '12°06′',
    whole_sign: 12,
    sripati: 12,
    placidus_kp: 11,
    note: 'Shifts only under Placidus cusp division',
  },
  {
    planet: 'Rahu',
    sign: 'Sagittarius',
    dms: '03°12′',
    whole_sign: 4,
    sripati: 3,
    placidus_kp: 3,
    note: 'Crosses mid-cusp boundary into H3',
  },
  {
    planet: 'Saturn',
    sign: 'Capricorn',
    dms: '14°42′',
    whole_sign: 5,
    sripati: 5,
    placidus_kp: 5,
    note: 'Deep mid-sign — remains in H5',
  },
];

const FRAME_LABELS: Array<{ id: DemoHouseFrame; label: string; short: string }> = [
  { id: 'whole_sign', label: 'Whole-Sign (Rashi)', short: 'Whole-Sign' },
  { id: 'sripati', label: 'Sripati (Bhava Chalit)', short: 'Sripati' },
  { id: 'placidus_kp', label: 'KP Placidus', short: 'KP Placidus' },
];

const HouseFrameShiftDemo: React.FC = () => {
  const [frame, setFrame] = useState<DemoHouseFrame>('placidus_kp');

  const shiftedCount = useMemo(
    () =>
      HOUSE_FRAME_ROWS.filter((row) => row[frame] !== row.whole_sign).length,
    [frame]
  );

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#4F473D] to-[#3F3830] p-4 sm:p-6 text-[#FAF7F2] space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#2E2822]/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#E0C082]">
            <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Interactive Demo · Isolated 3-Frame Comparison</span>
          </div>
          <p className="text-xs text-[#E6DFD3]">
            Toggle house systems cleanly to highlight exact planets shifting house assignment.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="House calculation frame"
          className="inline-flex flex-wrap items-center rounded-xl bg-[#352F28] p-1 gap-1 self-start md:self-auto"
        >
          {FRAME_LABELS.map((option) => {
            const isSelected = frame === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFrame(option.id)}
                className={`min-h-[36px] rounded-lg px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D1AF6F] ${
                  isSelected
                    ? 'bg-[#D1AF6F] text-[#2D2721]'
                    : 'text-[#EAE3D7]/80 hover:text-[#FAF7F2] hover:bg-[#4F473D]/80'
                }`}
              >
                <span className="sm:hidden">{option.short}</span>
                <span className="hidden sm:inline">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full overflow-x-auto rounded-xl bg-[#3A332B] [scrollbar-width:thin] [scrollbar-color:#6B6155_transparent]">
        <table className="w-full min-w-[460px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#4F473D]/80 text-[10px] font-semibold uppercase tracking-[0.11em] text-[#C9BFB0]">
              <th scope="col" className="px-3.5 py-2.5">Planet</th>
              <th scope="col" className="px-3.5 py-2.5">Sidereal Position</th>
              <th scope="col" className="px-3.5 py-2.5">Baseline (D1)</th>
              <th scope="col" className="px-3.5 py-2.5">Active Frame</th>
              <th scope="col" className="px-3.5 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#4F473D]/50">
            {HOUSE_FRAME_ROWS.map((row) => {
              const activeHouse = row[frame];
              const isShifted = activeHouse !== row.whole_sign;
              return (
                <tr
                  key={row.planet}
                  className={
                    isShifted
                      ? 'bg-[#D1AF6F]/15 transition-colors'
                      : 'transition-colors'
                  }
                >
                  <td className="px-3.5 py-2.5 font-semibold text-[#FAF7F2]">
                    {row.planet}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#E6DFD3] tabular-nums">
                    {row.sign} {row.dms}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#C9BFB0] tabular-nums">
                    H{row.whole_sign}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold tabular-nums">
                    {isShifted ? (
                      <span className="inline-flex items-center gap-1 text-[#E0C082]">
                        <span>H{row.whole_sign}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        <span>H{activeHouse}</span>
                      </span>
                    ) : (
                      <span className="text-[#EDE6DA]">H{activeHouse}</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-[11px]">
                    {isShifted ? (
                      <span className="inline-flex items-center rounded-md bg-[#D1AF6F]/20 px-2 py-0.5 font-mono text-[10px] font-medium text-[#EBD19B]">
                        Shifted
                      </span>
                    ) : (
                      <span className="text-[#B5AA9A]">Steady</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
        <span className="font-mono text-[#E0C082] tabular-nums">
          {shiftedCount === 0
            ? 'Whole-Sign baseline · 0 shifts'
            : `${shiftedCount} ${shiftedCount === 1 ? 'planet shifts' : 'planets shift'} vs Whole-Sign · Sign lordships stay isolated`}
        </span>
        <span className="font-mono text-[#A9A295] tabular-nums">
          Illustrative sample chart (Virgo 19°14′)
        </span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Cross-Divisional Shift Strip (Cross-Divisional Intelligence)            */
/* -------------------------------------------------------------------------- */

type DivisionalFilterKey =
  | 'all'
  | 'vargottama'
  | 'elevation'
  | 'erosion'
  | 'pushkara';

interface DivisionalShiftRow {
  planet: string;
  d1Sign: string;
  d1Dignity: string;
  d9Sign: string;
  d9Dignity: string;
  d10Sign: string;
  d10Dignity: string;
  tags: Array<Exclude<DivisionalFilterKey, 'all'>>;
  directionLabel: string;
  tone: 'emerald' | 'brass' | 'terracotta';
}

const DIVISIONAL_SHIFT_ROWS: DivisionalShiftRow[] = [
  {
    planet: 'Jupiter',
    d1Sign: 'Virgo',
    d1Dignity: 'Enemy',
    d9Sign: 'Cancer',
    d9Dignity: 'Exalted',
    d10Sign: 'Sagittarius',
    d10Dignity: 'Own Sign',
    tags: ['elevation'],
    directionLabel: 'Strong D1→D9 Elevation',
    tone: 'emerald',
  },
  {
    planet: 'Venus',
    d1Sign: 'Cancer',
    d1Dignity: 'Enemy',
    d9Sign: 'Libra',
    d9Dignity: 'Own Sign',
    d10Sign: 'Pisces',
    d10Dignity: 'Exalted',
    tags: ['elevation'],
    directionLabel: 'Rising Harmonic Strength',
    tone: 'emerald',
  },
  {
    planet: 'Mars',
    d1Sign: 'Taurus',
    d1Dignity: 'Neutral',
    d9Sign: 'Taurus',
    d9Dignity: 'Neutral',
    d10Sign: 'Capricorn',
    d10Dignity: 'Exalted',
    tags: ['vargottama', 'pushkara'],
    directionLabel: 'Vargottama · Pushkara Pada',
    tone: 'brass',
  },
  {
    planet: 'Sun',
    d1Sign: 'Leo',
    d1Dignity: 'Own Sign',
    d9Sign: 'Leo',
    d9Dignity: 'Own Sign',
    d10Sign: 'Sagittarius',
    d10Dignity: 'Friendly',
    tags: ['vargottama'],
    directionLabel: 'Vargottama Lock',
    tone: 'brass',
  },
  {
    planet: 'Moon',
    d1Sign: 'Virgo',
    d1Dignity: 'Neutral',
    d9Sign: 'Pisces',
    d9Dignity: 'Friendly',
    d10Sign: 'Taurus',
    d10Dignity: 'Exalted',
    tags: ['pushkara', 'elevation'],
    directionLabel: 'Pushkara · Soft Elevation',
    tone: 'emerald',
  },
  {
    planet: 'Mercury',
    d1Sign: 'Leo',
    d1Dignity: 'Friendly',
    d9Sign: 'Cancer',
    d9Dignity: 'Neutral',
    d10Sign: 'Pisces',
    d10Dignity: 'Debilitated',
    tags: ['erosion'],
    directionLabel: 'Softens in D10',
    tone: 'terracotta',
  },
  {
    planet: 'Saturn',
    d1Sign: 'Capricorn',
    d1Dignity: 'Own Sign',
    d9Sign: 'Leo',
    d9Dignity: 'Enemy',
    d10Sign: 'Aries',
    d10Dignity: 'Debilitated',
    tags: ['erosion'],
    directionLabel: 'D1→D9/D10 Erosion',
    tone: 'terracotta',
  },
];

const DIVISIONAL_FILTERS: Array<{ id: DivisionalFilterKey; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'vargottama', label: 'Vargottama' },
  { id: 'elevation', label: 'Elevation' },
  { id: 'erosion', label: 'Erosion' },
  { id: 'pushkara', label: 'Pushkara' },
];

const DivisionalShiftStripDemo: React.FC = () => {
  const [filter, setFilter] = useState<DivisionalFilterKey>('all');

  const visibleRows = useMemo(() => {
    if (filter === 'all') return DIVISIONAL_SHIFT_ROWS;
    return DIVISIONAL_SHIFT_ROWS.filter((row) => row.tags.includes(filter));
  }, [filter]);

  return (
    <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FDFBF7] p-4 sm:p-6 space-y-4 shadow-[0_10px_28px_-24px_rgba(61,56,48,0.28)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[#3D3830]/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#8B7355]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Interactive Demo · D1 → D9 → D10 Shift Matrix</span>
          </div>
          <p className="text-xs text-[#5C5449]">
            Filter planets gaining dignity, locking Vargottama or softening across finer harmonics.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Divisional dignity filter"
          className="flex flex-wrap items-center gap-1.5"
        >
          {DIVISIONAL_FILTERS.map((f) => {
            const filterId = f.id;
            const isSelected = filterId === filter;
            const count =
              filterId === 'all'
                ? DIVISIONAL_SHIFT_ROWS.length
                : DIVISIONAL_SHIFT_ROWS.filter((r) => r.tags.includes(filterId))
                    .length;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                  isSelected
                    ? 'bg-[#4A433A] text-[#FAF7F2]'
                    : 'border border-[#3D3830]/15 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]/70'
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isSelected ? 'text-[#E0C082]' : 'text-[#8B8275]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#3D3830]/18 bg-[#FAF7F2] px-4 py-8 text-center text-xs text-[#5C5449]">
          No planets in this sample chart match the selected harmonic filter.
        </div>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] [scrollbar-width:thin] [scrollbar-color:#D6CEC2_transparent]">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#3D3830]/10 bg-[#F1ECE3]/80 text-[10px] font-semibold uppercase tracking-[0.11em] text-[#5C5449]">
                <th scope="col" className="px-3.5 py-2.5">Planet</th>
                <th scope="col" className="px-3.5 py-2.5">D1 · Rashi</th>
                <th scope="col" className="px-3.5 py-2.5">D9 · Navamsa</th>
                <th scope="col" className="px-3.5 py-2.5">D10 · Dashamsha</th>
                <th scope="col" className="px-3.5 py-2.5">Transition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/8">
              {visibleRows.map((row) => {
                const badgeClass =
                  row.tone === 'emerald'
                    ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                    : row.tone === 'terracotta'
                      ? 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#7A3E36]'
                      : 'border-[#B8965A]/45 bg-[#B8965A]/15 text-[#7A5B2C]';
                return (
                  <tr key={row.planet} className="hover:bg-[#F5EFE4]/60 transition-colors">
                    <td className="px-3.5 py-2.5 font-bold text-[#3D3830]">
                      {row.planet}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="font-medium text-[#3D3830]">{row.d1Sign}</span>{' '}
                      <span className="font-mono text-[10.5px] text-[#8B8275]">
                        ({row.d1Dignity})
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="font-medium text-[#3D3830]">{row.d9Sign}</span>{' '}
                      <span className="font-mono text-[10.5px] text-[#5C5449]">
                        ({row.d9Dignity})
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="font-medium text-[#3D3830]">{row.d10Sign}</span>{' '}
                      <span className="font-mono text-[10.5px] text-[#5C5449]">
                        ({row.d10Dignity})
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${badgeClass}`}
                      >
                        {row.directionLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[10.5px] text-[#8B8275] font-mono tabular-nums">
        Illustrative sample chart · Exact fine-harmonic charts (D24–D60) remain sensitive to birth-time precision.
      </p>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Deep Council 4-Lens Audit (In-Depth Investigation)                      */
/* -------------------------------------------------------------------------- */

type CouncilMode = 'vedic' | 'western';

interface CouncilLensCard {
  pass: string;
  name: string;
  stance: string;
  summary: string;
  isContrarian?: boolean;
}

const COUNCIL_MODES: Record<
  CouncilMode,
  {
    label: string;
    question: string;
    lenses: CouncilLensCard[];
    convergenceBadge: string;
    verdict: string;
  }
> = {
  vedic: {
    label: 'Vedic Council',
    question:
      'Should I shift from senior employment into independent advisory over the next 12–18 months?',
    lenses: [
      {
        pass: 'Pass 01',
        name: 'Parashari & Divisional',
        stance: 'Supports phased autonomy',
        summary:
          '10th lord Mercury with exalted D9 Jupiter & own-sign D10 echo supports specialist advisory authority built on reputation.',
      },
      {
        pass: 'Pass 02',
        name: 'KP & Nadi',
        stance: 'Conditional support',
        summary:
          '10th cuspal sub-lord signifies 2–10–11 earnings, yet active 6th-house tie favours structured client retainers over erratic gig work.',
      },
      {
        pass: 'Pass 03',
        name: 'Multi-Clock Timing',
        stance: 'Aligned preparation window',
        summary:
          'Running Saturn–Jupiter sub-period overlaps supportive slow transit activation across natal 10th and 1st axes over the coming year.',
      },
      {
        pass: 'Pass 04',
        name: 'Contrarian Auditor',
        stance: 'Pushes back on abrupt exit',
        summary:
          'Challenges premature resignation: Lagnesh sits in H12 (expense exposure), D1 Jupiter holds enemy dignity and cashflow buffer matters first.',
        isContrarian: true,
      },
    ],
    convergenceBadge: '4 / 5 Pillars Aligned · High Convergence',
    verdict:
      'Build a dual-track retainer runway over the next two quarters before leaving salaried security—honouring both strong advisory promise and the Contrarian Auditor’s cashflow safeguard.',
  },
  western: {
    label: 'Western Council',
    question:
      'Should I shift from senior employment into independent advisory over the next 12–18 months?',
    lenses: [
      {
        pass: 'Pass 01',
        name: 'Sect, Dignity & Rulers',
        stance: 'Constructive leadership base',
        summary:
          'Diurnal benefics retain angular reception and the Midheaven ruler holds clear house testimony for independent consulting scope.',
      },
      {
        pass: 'Pass 02',
        name: 'Tight Aspects & Patterns',
        stance: 'Support with brisk friction',
        summary:
          'Applying Saturn trine rewards methodical systems; tight Mars square flags impatience if timelines feel artificially compressed.',
      },
      {
        pass: 'Pass 03',
        name: 'Western Multi-Clock Timing',
        stance: 'Threshold transition year',
        summary:
          '10th-house Annual Profection spotlights the vocational ruler alongside a constructive progressed lunar cycle favouring visible launches.',
      },
      {
        pass: 'Pass 04',
        name: 'Western Contrarian Auditor',
        stance: 'Questions optimistic pipeline',
        summary:
          'Flags retrograde ruler pacing and wide Neptune haze around unverified verbal offers—urging signed agreements prior to resigning.',
        isContrarian: true,
      },
    ],
    convergenceBadge: '4 / 5 Pillars Aligned · High Convergence',
    verdict:
      'Timing strongly favours staking out visible advisory positioning, provided contracts are written and tested rather than relying on informal verbal promises.',
  },
};

const DeepCouncilAuditDemo: React.FC = () => {
  const [mode, setMode] = useState<CouncilMode>('vedic');
  const current = COUNCIL_MODES[mode];

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#4F473D] to-[#3F3830] p-4 sm:p-6 text-[#FAF7F2] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#2E2822]/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.13em] text-[#E0C082]">
            <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Interactive Demo · 4-Lens Isolated Deep Council</span>
          </div>
          <p className="text-xs text-[#E6DFD3]">
            Four independent specialist passes—zero cross-lens peeking—reconciled by an Adjudicator.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Deep Council tradition"
          className="inline-flex items-center rounded-xl bg-[#352F28] p-1 gap-1 self-start sm:self-auto shrink-0"
        >
          {(['vedic', 'western'] as const).map((key) => {
            const isSelected = mode === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setMode(key)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D1AF6F] ${
                  isSelected
                    ? 'bg-[#D1AF6F] text-[#2D2721]'
                    : 'text-[#EAE3D7]/80 hover:text-[#FAF7F2] hover:bg-[#4F473D]/80'
                }`}
              >
                {COUNCIL_MODES[key].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sample Question Strip */}
      <div className="rounded-xl bg-[#352F28] px-4 py-2.5 flex items-start gap-2.5">
        <UserCheck className="h-4 w-4 text-[#E0C082] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="font-['Cormorant_Garamond',Georgia,serif] italic text-[15.5px] leading-snug text-[#EDE6DA]">
          &ldquo;{current.question}&rdquo;
        </p>
      </div>

      {/* 4 Parallel Isolated Specialist Lenses */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {current.lenses.map((lens) => (
          <div
            key={lens.name}
            className={`rounded-xl p-3.5 space-y-2 ${
              lens.isContrarian ? 'bg-[#5A3F39]' : 'bg-[#3A332B]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.09em] ${
                  lens.isContrarian ? 'text-[#F0B8AC]' : 'text-[#C9BFB0]'
                }`}
              >
                {lens.isContrarian ? (
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{lens.pass} · Isolated</span>
              </span>
              <span
                className={`text-[10px] font-semibold truncate ${
                  lens.isContrarian ? 'text-[#F0B8AC]' : 'text-[#E0C082]'
                }`}
              >
                {lens.stance}
              </span>
            </div>

            <h4 className="font-cc-display text-[15px] font-semibold text-[#FAF7F2] leading-snug">
              {lens.name}
            </h4>
            <p className="text-[12px] leading-[1.48] text-[#E6DFD3]">
              {lens.summary}
            </p>
          </div>
        ))}
      </div>

      {/* Connector */}
      <div className="flex items-center justify-center gap-2 text-[10px] font-mono uppercase tracking-[0.12em] text-[#C9BFB0]">
        <span className="h-px flex-1 bg-[#2E2822]/40" aria-hidden="true" />
        <ArrowDown className="h-3.5 w-3.5 text-[#E0C082]" aria-hidden="true" />
        <span>Adjudicated Synthesis</span>
        <span className="h-px flex-1 bg-[#2E2822]/40" aria-hidden="true" />
      </div>

      {/* Independent Adjudicator Verdict Footer */}
      <div className="rounded-xl bg-[#FAF7F2] p-4 text-[#3D3830] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6A4F]/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#2D6A4F] tabular-nums">
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{current.convergenceBadge}</span>
          </span>
          <span className="font-mono text-[10px] text-[#8B8275]">
            Illustrative sample chart
          </span>
        </div>

        <p className="text-[12.5px] leading-[1.52] text-[#3D3830] font-medium">
          {current.verdict}
        </p>

        <p className="text-[10.5px] leading-snug text-[#8B8275] border-t border-[#3D3830]/10 pt-2">
          Measures internal cross-pillar methodological agreement across isolated lenses—not a statistical real-world event probability.
        </p>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Public Slot Dispatcher                                                     */
/* -------------------------------------------------------------------------- */

export const ShowcaseInteractiveDemoSlot: React.FC<{
  demoKey?: ShowcaseInteractiveDemoKey;
}> = ({ demoKey }) => {
  switch (demoKey) {
    case 'role_binding_switcher':
      return <RoleBindingSwitcherDemo />;
    case 'authority_split_card':
      return <AuthoritySplitCardDemo />;
    case 'house_frame_shift':
      return <HouseFrameShiftDemo />;
    case 'divisional_shift_strip':
      return <DivisionalShiftStripDemo />;
    case 'deep_council_audit':
      return <DeepCouncilAuditDemo />;
    case 'temporal_convergence_toggle':
    default:
      return null;
  }
};

export default ShowcaseInteractiveDemoSlot;
