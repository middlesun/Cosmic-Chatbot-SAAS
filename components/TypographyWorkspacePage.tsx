import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Columns2,
  Compass,
  Eye,
  LayoutGrid,
  MessageSquare,
  Orbit,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from './app/CustomSelect';
import {
  BRAND_BODY_FONT_OPTIONS,
  BRAND_DISPLAY_FONT_OPTIONS,
  BRAND_NUMERIC_FONT_OPTIONS,
  type BrandWeightOption,
  DEFAULT_DISPLAY_PRESET_ID,
  getActiveBrandTypography,
  getPresetById,
  LEGACY_SERIF_PRESET,
  resetBrandTypographyToDefault,
  saveBrandPresetSelection,
  saveCustomBrandTypography,
  TYPOGRAPHY_PRESETS,
} from '../lib/typographyPresets';

type WorkspaceViewMode = 'specimen' | 'compare';
type TrackingOption = '-0.035em' | '-0.025em' | '-0.022em' | '-0.015em' | '0em';
type SurfacePolarity = 'light' | 'dark';
type PreviewSurfaceTab = 'all' | 'landing' | 'dashboard' | 'intelligence_chat';

const WEIGHT_OPTIONS: Array<{ value: BrandWeightOption; label: string }> = [
  { value: 400, label: '400 Regular' },
  { value: 500, label: '500 Medium' },
  { value: 600, label: '600 SemiBold' },
  { value: 700, label: '700 Bold' },
];

const TRACKING_OPTIONS: Array<{ value: TrackingOption; label: string }> = [
  { value: '-0.035em', label: 'Tight' },
  { value: '-0.025em', label: 'Crisp' },
  { value: '-0.022em', label: 'Brand' },
  { value: '-0.015em', label: 'Balanced' },
  { value: '0em', label: 'Open' },
];

const MONO_OPTIONS = [
  { id: 'jetbrains_mono', label: 'JetBrains Mono', cssFamily: "'JetBrains Mono', monospace" },
  { id: 'ibm_plex_mono', label: 'IBM Plex Mono', cssFamily: "'IBM Plex Mono', monospace" },
  { id: 'plus_jakarta_dm', label: 'Sans Tabular (No Slashed Zeros)', cssFamily: "'Plus Jakarta Sans', 'DM Sans', sans-serif" },
];

const TypographyWorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const initialActive = useMemo(() => getActiveBrandTypography(), []);

  const [appliedConfig, setAppliedConfig] = useState(initialActive);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialActive.mode === 'custom' ? DEFAULT_DISPLAY_PRESET_ID : initialActive.presetId
  );
  const [draftDisplayFont, setDraftDisplayFont] = useState<string>(initialActive.displayFontFamily);
  const [draftBodyFont, setDraftBodyFont] = useState<string>(initialActive.bodyFontFamily);
  const [draftNumericFont, setDraftNumericFont] = useState<string>(initialActive.numericFontFamily);
  const [draftMonoFont, setDraftMonoFont] = useState<string>(initialActive.monoFontFamily);
  const [draftWeight, setDraftWeight] = useState<BrandWeightOption>(initialActive.displayWeight);
  const [draftTracking, setDraftTracking] = useState<string>(initialActive.displayTracking);

  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('specimen');
  const [surface, setSurface] = useState<SurfacePolarity>('light');
  const [surfaceTab, setSurfaceTab] = useState<PreviewSurfaceTab>('all');
  const [customHeadline, setCustomHeadline] = useState<string>(
    'Explore the deeper patterns of your life.'
  );
  const [compareBaseline, setCompareBaseline] = useState<boolean>(false);

  const matchedPreset = useMemo(() => {
    return (
      TYPOGRAPHY_PRESETS.find(
        (p) =>
          p.displayFontFamily === draftDisplayFont &&
          p.bodyFontFamily === draftBodyFont &&
          p.numericFontFamily === draftNumericFont &&
          p.monoFontFamily === draftMonoFont &&
          p.recommendedWeight === draftWeight &&
          p.recommendedTracking === draftTracking
      ) || null
    );
  }, [draftDisplayFont, draftBodyFont, draftMonoFont, draftNumericFont, draftTracking, draftWeight]);

  const isDraftApplied =
    appliedConfig.displayFontFamily === draftDisplayFont &&
    appliedConfig.bodyFontFamily === draftBodyFont &&
    appliedConfig.numericFontFamily === draftNumericFont &&
    appliedConfig.monoFontFamily === draftMonoFont &&
    appliedConfig.displayWeight === draftWeight &&
    appliedConfig.displayTracking === draftTracking;

  const handleSelectPresetCard = (presetId: string) => {
    const preset = getPresetById(presetId);
    setSelectedPresetId(preset.id);
    setDraftDisplayFont(preset.displayFontFamily);
    setDraftBodyFont(preset.bodyFontFamily);
    setDraftNumericFont(preset.numericFontFamily);
    setDraftMonoFont(preset.monoFontFamily);
    setDraftWeight(preset.recommendedWeight);
    setDraftTracking(preset.recommendedTracking);
    if (viewMode !== 'specimen') setViewMode('specimen');
  };

  const handleApplyDraftAcrossBrand = () => {
    if (matchedPreset) {
      saveBrandPresetSelection(matchedPreset.id);
    } else {
      saveCustomBrandTypography({
        displayFontFamily: draftDisplayFont,
        bodyFontFamily: draftBodyFont,
        monoFontFamily: draftMonoFont,
        numericFontFamily: draftNumericFont,
        displayWeight: draftWeight,
        displayTracking: draftTracking,
      });
    }
    setAppliedConfig(getActiveBrandTypography());
  };

  const handleApplyPresetDirect = (presetId: string) => {
    handleSelectPresetCard(presetId);
    saveBrandPresetSelection(presetId);
    setAppliedConfig(getActiveBrandTypography());
  };

  const handleResetDefault = () => {
    resetBrandTypographyToDefault();
    const def = getPresetById(DEFAULT_DISPLAY_PRESET_ID);
    setSelectedPresetId(def.id);
    setDraftDisplayFont(def.displayFontFamily);
    setDraftBodyFont(def.bodyFontFamily);
    setDraftNumericFont(def.numericFontFamily);
    setDraftMonoFont(def.monoFontFamily);
    setDraftWeight(def.recommendedWeight);
    setDraftTracking(def.recommendedTracking);
    setAppliedConfig(getActiveBrandTypography());
  };

  const displaySelectOptions: CustomSelectOption[] = useMemo(
    () =>
      BRAND_DISPLAY_FONT_OPTIONS.map((o) => ({
        value: o.cssFamily,
        label: o.label,
        hint: o.roleHint,
      })),
    []
  );

  const bodySelectOptions: CustomSelectOption[] = useMemo(
    () =>
      BRAND_BODY_FONT_OPTIONS.map((o) => ({
        value: o.cssFamily,
        label: o.label,
        hint: o.roleHint,
      })),
    []
  );

  const numericSelectOptions: CustomSelectOption[] = useMemo(
    () =>
      BRAND_NUMERIC_FONT_OPTIONS.map((o) => ({
        value: o.cssFamily,
        label: o.label,
        hint: o.roleHint,
      })),
    []
  );

  const monoSelectOptions: CustomSelectOption[] = useMemo(
    () =>
      MONO_OPTIONS.map((o) => ({
        value: o.cssFamily,
        label: o.label,
      })),
    []
  );

  const shortFontLabel = (css: string) =>
    css.split(',')[0].replace(/['"]/g, '').trim();

  const isDarkSurface = surface === 'dark';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-sans selection:bg-[#EAE3D7] flex flex-col">
      {/* TOP WORKSPACE TOOLBAR */}
      <header className="sticky top-0 z-40 border-b border-[#3D3830]/12 bg-[#EAE3D7]/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Landing</span>
            </Link>
            <Link
              to="/app/home"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors shrink-0"
            >
              <span>Dashboard</span>
            </Link>
            <div className="hidden lg:flex items-center gap-2 min-w-0">
              <span className="font-cc-display text-sm font-semibold text-[#3D3830] truncate">
                Brand Typography Control Center
              </span>
              <span className="text-[#8B8275]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[11px] text-[#725C3F] truncate">
                Single-Place System (Landing + App + CI + Chat)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              role="tablist"
              aria-label="Workspace view mode"
              className="inline-flex items-center rounded-xl border border-[#3D3830]/14 bg-[#FDFBF7] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'specimen'}
                onClick={() => setViewMode('specimen')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'specimen'
                    ? 'bg-[#4A453D] text-[#FAF7F2]'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Studio &amp; Mixer</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'compare'}
                onClick={() => setViewMode('compare')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'compare'
                    ? 'bg-[#4A453D] text-[#FAF7F2]'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>Compare All ({TYPOGRAPHY_PRESETS.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                handleApplyDraftAcrossBrand();
                navigate('/app/home');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Apply &amp; Open App</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8 flex-1">
        {/* SECTION 1: CURATED PRESET CARDS */}
        <section aria-label="Font candidates" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#725C3F]">
                ONE PLACE CONTROL · LIVE BRAND-WIDE TYPOGRAPHY
              </p>
              <h1 className="font-cc-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#3D3830]">
                Test &amp; Apply Font Combinations Across Every Page
              </h1>
              <p className="text-xs text-[#5C5449]">
                Applies globally to Landing, Inner Pages, Sidebar Brand Logo, Dashboard, Chart Intelligence, Chat, Reports, and Admin. Permanent code default lives in{' '}
                <code className="rounded bg-[#EAE3D7] px-1.5 py-0.5 text-[11px]">lib/typographyPresets.ts</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareBaseline((prev) => !prev)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  compareBaseline
                    ? 'border-[#7A3E36]/40 bg-[#7A3E36]/10 text-[#7A3E36]'
                    : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                {compareBaseline ? 'Hide Old Serif A/B' : 'Compare vs Old Serif'}
              </button>
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Brand Default</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TYPOGRAPHY_PRESETS.map((preset) => {
              const isSelected = preset.id === selectedPresetId && matchedPreset?.id === preset.id && viewMode === 'specimen';
              const isApplied = appliedConfig.mode === 'preset' && appliedConfig.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPresetCard(preset.id)}
                  className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-[#4A453D] bg-[#FDFBF7] ring-1 ring-[#4A453D]/25 shadow-sm'
                      : 'border-[#3D3830]/12 bg-[#FDFBF7] hover:border-[#3D3830]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#725C3F]">
                      {preset.code} · {preset.category}
                    </span>
                    {isApplied ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#2D6A4F]">
                        <Check className="h-3 w-3" />
                        Live on Brand
                      </span>
                    ) : isSelected ? (
                      <span className="font-mono text-[10px] font-medium text-[#3D3830]">
                        Previewing
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <p
                      className="text-xl text-[#3D3830] leading-tight"
                      style={{
                        fontFamily: preset.displayFontFamily,
                        fontWeight: preset.recommendedWeight,
                        letterSpacing: preset.recommendedTracking,
                      }}
                    >
                      {preset.name}
                    </p>
                    <p className="mt-1 text-xs text-[#5C5449] leading-snug">
                      {preset.character}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: MIX & MATCH COMBINATION BUILDER */}
        <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#725C3F]">
                CUSTOM PAIRING MIXER · TEST ANY COMBINATION
              </p>
              <h2 className="font-cc-display text-base font-semibold text-[#3D3830]">
                Mix Display, Body, Numeric &amp; Mono Typefaces
              </h2>
            </div>

            <button
              type="button"
              onClick={handleApplyDraftAcrossBrand}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isDraftApplied
                  ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                  : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
              }`}
            >
              {isDraftApplied
                ? 'Active Across Entire Brand ✓'
                : 'Apply Combination Across Entire Brand'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                Display / Brand &amp; Headings
              </span>
              <CustomSelect
                value={draftDisplayFont}
                onChange={setDraftDisplayFont}
                options={displaySelectOptions}
                ariaLabel="Display typeface"
                size="sm"
              />
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                Body / UI &amp; Chat Copy
              </span>
              <CustomSelect
                value={draftBodyFont}
                onChange={setDraftBodyFont}
                options={bodySelectOptions}
                ariaLabel="Body typeface"
                size="sm"
              />
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                Tabular Numbers / CI Telemetry
              </span>
              <CustomSelect
                value={draftNumericFont}
                onChange={setDraftNumericFont}
                options={numericSelectOptions}
                ariaLabel="Numeric typeface"
                size="sm"
              />
            </div>

            <div className="space-y-1">
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                Code / Monospace
              </span>
              <CustomSelect
                value={draftMonoFont}
                onChange={setDraftMonoFont}
                options={monoSelectOptions}
                ariaLabel="Monospace typeface"
                size="sm"
              />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
            <div className="flex-1 min-w-0 space-y-1">
              <label
                htmlFor="custom-headline-input"
                className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#665E53]"
              >
                <SlidersHorizontal className="h-3 w-3" />
                <span>Live Specimen Headline</span>
              </label>
              <input
                id="custom-headline-input"
                type="text"
                value={customHeadline}
                onChange={(e) => setCustomHeadline(e.target.value)}
                className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                  Weight
                </span>
                <div className="inline-flex rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-0.5">
                  {WEIGHT_OPTIONS.map((w) => (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => setDraftWeight(w.value)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                        draftWeight === w.value
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      {w.value}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                  Tracking
                </span>
                <div className="inline-flex rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-0.5">
                  {TRACKING_OPTIONS.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setDraftTracking(t.value)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                        draftTracking === t.value
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#665E53]">
                  Canvas
                </span>
                <div className="inline-flex rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-0.5">
                  <button
                    type="button"
                    onClick={() => setSurface('light')}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                      surface === 'light'
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    Ivory
                  </button>
                  <button
                    type="button"
                    onClick={() => setSurface('dark')}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                      surface === 'dark'
                        ? 'bg-[#25221E] text-[#F4EFE6]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    Obsidian
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MODE 1: LIVE MULTI-SURFACE SPECIMEN WORKSPACE */}
        {viewMode === 'specimen' ? (
          <section className="space-y-6">
            {compareBaseline && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#7A3E36]/20 bg-[#FDFBF7] p-6 space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#7A3E36]">
                    BEFORE · OLD INTERNAL SERIF (CORMORANT GARAMOND)
                  </p>
                  <p
                    className="text-3xl sm:text-4xl text-[#3D3830] leading-[1.06]"
                    style={{
                      fontFamily: LEGACY_SERIF_PRESET.displayFontFamily,
                      fontWeight: 500,
                      letterSpacing: '-0.015em',
                    }}
                  >
                    {customHeadline || 'Explore the deeper patterns of your life.'}
                  </p>
                  <p
                    className="text-xl text-[#3D3830]"
                    style={{ fontFamily: LEGACY_SERIF_PRESET.displayFontFamily, fontWeight: 500 }}
                  >
                    Cosmic Council · Welcome back · Ascendant &amp; Lagnesh Profile
                  </p>
                </div>

                <div className="rounded-2xl border border-[#2D6A4F]/30 bg-[#FDFBF7] p-6 space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#2D6A4F]">
                    AFTER · {shortFontLabel(draftDisplayFont).toUpperCase()} ({draftWeight} · {draftTracking})
                  </p>
                  <p
                    className="text-3xl sm:text-4xl text-[#3D3830] leading-[1.06]"
                    style={{
                      fontFamily: draftDisplayFont,
                      fontWeight: draftWeight,
                      letterSpacing: draftTracking,
                    }}
                  >
                    {customHeadline || 'Explore the deeper patterns of your life.'}
                  </p>
                  <p
                    className="text-xl text-[#3D3830]"
                    style={{
                      fontFamily: draftDisplayFont,
                      fontWeight: draftWeight,
                      letterSpacing: draftTracking,
                    }}
                  >
                    Cosmic Council · Welcome back · Ascendant &amp; Lagnesh Profile
                  </p>
                </div>
              </div>
            )}

            {/* Surface Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap rounded-xl border border-[#3D3830]/12 bg-[#FDFBF7] p-1 gap-1">
                {(
                  [
                    { id: 'all', label: 'All Brand Surfaces' },
                    { id: 'landing', label: 'Landing Hero' },
                    { id: 'dashboard', label: 'App Sidebar & Dashboard' },
                    { id: 'intelligence_chat', label: 'Chart Intelligence & Chat' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSurfaceTab(t.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      surfaceTab === t.id
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <p className="font-mono text-[11px] text-[#665E53]">
                Display: {shortFontLabel(draftDisplayFont)} · Body: {shortFontLabel(draftBodyFont)} · Numbers: {shortFontLabel(draftNumericFont)}
              </p>
            </div>

            {/* SURFACE 1: LANDING HERO */}
            {(surfaceTab === 'all' || surfaceTab === 'landing') && (
              <div
                className={`rounded-3xl border overflow-hidden transition-colors ${
                  isDarkSurface
                    ? 'border-white/12 bg-gradient-to-br from-[#25221E] via-[#2B2722] to-[#1F1C18] text-[#F4EFE6]'
                    : 'border-[#3D3830]/14 bg-gradient-to-b from-[#EFE9DF] via-[#FAF7F2] to-[#FDFBF7] text-[#3D3830]'
                }`}
              >
                <div
                  className={`border-b px-6 sm:px-8 py-4 flex items-center justify-between gap-4 ${
                    isDarkSurface
                      ? 'border-white/10 bg-white/[0.03]'
                      : 'border-[#3D3830]/10 bg-[#EAE3D7]/60'
                  }`}
                >
                  <span
                    className="text-lg sm:text-xl"
                    style={{
                      fontFamily: draftDisplayFont,
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Cosmic Council
                  </span>
                  <span
                    className={`text-[11px] font-mono ${
                      isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                    }`}
                  >
                    Landing Surface Preview
                  </span>
                </div>

                <div className="p-6 sm:p-10 space-y-5">
                  <p
                    className={`text-xs font-semibold uppercase tracking-[0.14em] ${
                      isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                    }`}
                    style={{ fontFamily: draftBodyFont }}
                  >
                    ANCIENT WISDOM. MODERN INTELLIGENCE.
                  </p>
                  <h3
                    className="text-4xl sm:text-5xl md:text-[54px] leading-[1.06] max-w-2xl"
                    style={{
                      fontFamily: draftDisplayFont,
                      fontWeight: draftWeight,
                      letterSpacing: draftTracking,
                      textWrap: 'balance',
                    }}
                  >
                    {customHeadline || 'Explore the deeper patterns of your life.'}
                  </h3>
                  <p
                    className={`max-w-xl text-base leading-relaxed ${
                      isDarkSurface ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
                    }`}
                    style={{ fontFamily: draftBodyFont }}
                  >
                    Multidimensional planetary health, house dependency architecture, and personalised AI consultations grounded in your birth chart.
                  </p>
                </div>
              </div>
            )}

            {/* SURFACE 2: IN-APP SIDEBAR & DASHBOARD */}
            {(surfaceTab === 'all' || surfaceTab === 'dashboard') && (
              <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FAF7F2] overflow-hidden grid grid-cols-1 md:grid-cols-[220px_1fr]">
                {/* Simulated Sidebar */}
                <div className="bg-[#EAE3D7]/65 border-b md:border-b-0 md:border-r border-[#3D3830]/12 p-4 space-y-4">
                  <p
                    className="text-xl text-[#3D3830] pb-3 border-b border-[#3D3830]/10"
                    style={{
                      fontFamily: draftDisplayFont,
                      fontWeight: 700,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    Cosmic Council
                  </p>
                  <div className="space-y-1 text-[13px]" style={{ fontFamily: draftBodyFont }}>
                    <div className="rounded-xl bg-[#FAF7F2] px-3 py-2 font-medium text-[#3D3830] border border-[#3D3830]/12">
                      Home
                    </div>
                    <div className="px-3 py-2 text-[#5C5449]">Chat</div>
                    <div className="px-3 py-2 text-[#5C5449]">Chart Intelligence</div>
                    <div className="px-3 py-2 text-[#5C5449]">Profiles</div>
                    <div className="px-3 py-2 text-[#5C5449]">Apps</div>
                  </div>
                </div>

                {/* Simulated Dashboard */}
                <div className="p-6 sm:p-8 space-y-6">
                  <div className="border-b border-[#3D3830]/10 pb-4">
                    <p className="text-xs text-[#8B8275]" style={{ fontFamily: draftBodyFont }}>
                      Guru Plan · USD · Chris
                    </p>
                    <h3
                      className="text-3xl sm:text-4xl text-[#3D3830] mt-1"
                      style={{
                        fontFamily: draftDisplayFont,
                        fontWeight: draftWeight,
                        letterSpacing: draftTracking,
                      }}
                    >
                      Welcome back
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Chat', Icon: MessageSquare },
                      { label: 'BirthCharts', Icon: UserPlus },
                      { label: 'Apps', Icon: LayoutGrid },
                      { label: 'Reports', Icon: Sparkles },
                    ].map(({ label, Icon }) => (
                      <div
                        key={label}
                        className="rounded-2xl bg-[#DDD4C5] border border-[#3D3830]/18 p-4 space-y-3"
                      >
                        <div className="h-8 w-8 rounded-xl bg-[#FAF7F2]/70 flex items-center justify-center text-[#5C5449]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <p
                          className="text-xl text-[#3D3830]"
                          style={{
                            fontFamily: draftDisplayFont,
                            fontWeight: draftWeight,
                            letterSpacing: draftTracking,
                          }}
                        >
                          {label}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <p className="text-xs text-[#8B8275]" style={{ fontFamily: draftBodyFont }}>
                        Recent Threads
                      </p>
                      <p
                        className="text-2xl text-[#3D3830]"
                        style={{
                          fontFamily: draftDisplayFont,
                          fontWeight: draftWeight,
                          letterSpacing: draftTracking,
                        }}
                      >
                        Continue Conversations
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#8B8275]" style={{ fontFamily: draftBodyFont }}>
                        Council &amp; Specialists
                      </p>
                      <p
                        className="text-2xl text-[#3D3830]"
                        style={{
                          fontFamily: draftDisplayFont,
                          fontWeight: draftWeight,
                          letterSpacing: draftTracking,
                        }}
                      >
                        Your Guides &amp; Companions
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SURFACE 3: CHART INTELLIGENCE & CHAT */}
            {(surfaceTab === 'all' || surfaceTab === 'intelligence_chat') && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Chart Intelligence Card */}
                <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FAF7F2] p-6 space-y-4">
                  <div className="border-b border-[#3D3830]/12 pb-3 space-y-1">
                    <p
                      className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8B8275]"
                      style={{ fontFamily: draftBodyFont }}
                    >
                      ASCENDANT INTELLIGENCE / ASCENDANT &amp; LAGNESH PROFILE
                    </p>
                    <h3
                      className="text-2xl sm:text-[28px] text-[#3D3830] leading-tight"
                      style={{
                        fontFamily: draftDisplayFont,
                        fontWeight: draftWeight,
                        letterSpacing: draftTracking,
                      }}
                    >
                      Ascendant &amp; Lagnesh Profile
                    </h3>
                    <p className="text-xs text-[#5C5449]" style={{ fontFamily: draftBodyFont }}>
                      Rising sign degree, Nakshatra, Lagnesh ruler condition, and Sun-Moon-Ascendant triad
                    </p>
                  </div>

                  <div className="rounded-2xl bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6] p-5 space-y-3">
                    <p
                      className="text-[10px] uppercase tracking-[0.12em] text-[#B8965A]"
                      style={{ fontFamily: draftBodyFont }}
                    >
                      LAGNA FOUNDATION · HORIZON ANCHOR
                    </p>
                    <p
                      className="text-2xl text-[#F4EFE6]"
                      style={{
                        fontFamily: draftDisplayFont,
                        fontWeight: draftWeight,
                        letterSpacing: draftTracking,
                      }}
                    >
                      Scorpio Ascendant
                    </p>
                    <p
                      className="text-xs text-[#F4EFE6]/80 tabular-nums"
                      style={{ fontFamily: draftNumericFont }}
                    >
                      15°11&apos;15&quot; · Anuradha Pada 4 · 1H SAV 30 pt · D1–D60
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-[#3D3830]">
                    <Compass className="h-4 w-4 text-[#B8965A]" />
                    <span
                      style={{
                        fontFamily: draftDisplayFont,
                        fontWeight: draftWeight,
                        letterSpacing: draftTracking,
                      }}
                    >
                      D1 Kendra, Trikona &amp; Lagna Lordship Map
                    </span>
                  </div>
                </div>

                {/* Chat Markdown Response Card */}
                <div className="rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#3D3830]/10 pb-3">
                    <span
                      className="text-xs font-semibold uppercase tracking-[0.1em] text-[#8B7355]"
                      style={{ fontFamily: draftBodyFont }}
                    >
                      CHAT WORKSPACE · RESPONSE SPECIMEN
                    </span>
                    <Orbit className="h-4 w-4 text-[#B8965A]" />
                  </div>

                  <div className="space-y-2.5">
                    <h3
                      className="text-2xl text-[#3D3830]"
                      style={{
                        fontFamily: draftDisplayFont,
                        fontWeight: draftWeight,
                        letterSpacing: draftTracking,
                      }}
                    >
                      Timing Window &amp; Dasha Synthesis
                    </h3>
                    <p
                      className="text-sm leading-relaxed text-[#5C5449]"
                      style={{ fontFamily: draftBodyFont }}
                    >
                      Your Scorpio rising places Mars in the 12th house while Jupiter aspects the 10th house of career from a supportive trine.
                    </p>
                    <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-xs text-[#5C5449]" style={{ fontFamily: draftBodyFont }}>
                        Saturn Antardasha Window
                      </span>
                      <span
                        className="text-xs font-medium text-[#3D3830] tabular-nums"
                        style={{ fontFamily: draftNumericFont }}
                      >
                        2026-04-12 → 2027-08-03
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        ) : (
          /* MODE 2: COMPARE ALL PRESETS SIDE-BY-SIDE */
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TYPOGRAPHY_PRESETS.map((preset) => {
              const isApplied =
                appliedConfig.mode === 'preset' && appliedConfig.presetId === preset.id;
              return (
                <article
                  key={preset.id}
                  className={`rounded-3xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors ${
                    isDarkSurface
                      ? 'border-white/12 bg-gradient-to-br from-[#25221E] to-[#2F2B26] text-[#F4EFE6]'
                      : 'border-[#3D3830]/12 bg-[#FDFBF7] text-[#3D3830]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-current/10 pb-3">
                      <div>
                        <p
                          className={`text-[10px] uppercase tracking-[0.12em] ${
                            isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                          }`}
                          style={{ fontFamily: preset.monoFontFamily }}
                        >
                          {preset.code} · {preset.name}
                        </p>
                        <p
                          className={`text-xs ${
                            isDarkSurface ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
                          }`}
                        >
                          {preset.category}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplyPresetDirect(preset.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors shrink-0 ${
                          isApplied
                            ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                            : isDarkSurface
                              ? 'bg-[#B8965A] text-[#25221E] hover:bg-[#C9A86C]'
                              : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                        }`}
                      >
                        {isApplied ? 'Live on Brand ✓' : 'Apply Brand-Wide'}
                      </button>
                    </div>

                    <p
                      className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                        isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                      }`}
                      style={{ fontFamily: preset.bodyFontFamily }}
                    >
                      COSMIC COUNCIL · WELCOME BACK · ASCENDANT PROFILE
                    </p>

                    <h3
                      className="text-3xl sm:text-[36px] leading-[1.06]"
                      style={{
                        fontFamily: preset.displayFontFamily,
                        fontWeight: draftWeight,
                        letterSpacing: draftTracking,
                        textWrap: 'balance',
                      }}
                    >
                      {customHeadline || 'Explore the deeper patterns of your life.'}
                    </h3>

                    <p
                      className={`text-sm leading-relaxed ${
                        isDarkSurface ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
                      }`}
                      style={{ fontFamily: preset.bodyFontFamily }}
                    >
                      Advanced birth chart analysis, multiple astrological traditions and personalised AI consultations.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-current/10 flex flex-wrap items-center justify-between gap-3">
                    <span
                      className={`text-[11px] tabular-nums ${
                        isDarkSurface ? 'text-[#9F978B]' : 'text-[#665E53]'
                      }`}
                      style={{ fontFamily: preset.numericFontFamily }}
                    >
                      15°11&apos;15&quot; · 600+ Data Points · D1–D60
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectPresetCard(preset.id)}
                      className={`text-xs font-medium underline underline-offset-4 cursor-pointer ${
                        isDarkSurface ? 'text-[#B8965A]' : 'text-[#3D3830]'
                      }`}
                    >
                      Inspect in Studio
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
};

export default TypographyWorkspacePage;
