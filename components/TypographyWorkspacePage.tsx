import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Columns2,
  Eye,
  Layers,
  Orbit,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  applyDisplayFontToDocument,
  DEFAULT_DISPLAY_PRESET_ID,
  DISPLAY_FONT_STORAGE_KEY,
  getPresetById,
  LEGACY_SERIF_PRESET,
  TYPOGRAPHY_PRESETS,
  type TypographyPreset,
} from '../lib/typographyPresets';

type WorkspaceViewMode = 'specimen' | 'compare';
type WeightOption = 400 | 500 | 600 | 700;
type TrackingOption = '-0.035em' | '-0.025em' | '-0.015em' | '0em';
type SurfacePolarity = 'light' | 'dark';

const WEIGHT_OPTIONS: Array<{ value: WeightOption; label: string }> = [
  { value: 400, label: '400 Regular' },
  { value: 500, label: '500 Medium' },
  { value: 600, label: '600 SemiBold' },
  { value: 700, label: '700 Bold' },
];

const TRACKING_OPTIONS: Array<{ value: TrackingOption; label: string }> = [
  { value: '-0.035em', label: 'Tight (-0.035em)' },
  { value: '-0.025em', label: 'Crisp (-0.025em)' },
  { value: '-0.015em', label: 'Balanced (-0.015em)' },
  { value: '0em', label: 'Open (0em)' },
];

const SAMPLE_HERO_BULLETS = [
  'Holistic birth chart analysis with 600+ data points',
  'Cross verify using different traditions & techniques',
  'Never repeat your life story, context, events, goals',
];

const TypographyWorkspacePage: React.FC = () => {
  const navigate = useNavigate();

  const [appliedId, setAppliedId] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_DISPLAY_PRESET_ID;
    try {
      return localStorage.getItem(DISPLAY_FONT_STORAGE_KEY) || DEFAULT_DISPLAY_PRESET_ID;
    } catch {
      return DEFAULT_DISPLAY_PRESET_ID;
    }
  });

  const [selectedId, setSelectedId] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_DISPLAY_PRESET_ID;
    try {
      const saved = localStorage.getItem(DISPLAY_FONT_STORAGE_KEY);
      if (saved && saved !== 'cormorant_legacy') return saved;
    } catch {
      // Ignore
    }
    return DEFAULT_DISPLAY_PRESET_ID;
  });

  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('specimen');
  const [surface, setSurface] = useState<SurfacePolarity>('light');
  const [weight, setWeight] = useState<WeightOption>(600);
  const [tracking, setTracking] = useState<TrackingOption>('-0.025em');
  const [customHeadline, setCustomHeadline] = useState<string>(
    'Explore the deeper patterns of your life.'
  );
  const [compareBaseline, setCompareBaseline] = useState<boolean>(false);

  const activePreset: TypographyPreset = useMemo(
    () => getPresetById(selectedId),
    [selectedId]
  );

  useEffect(() => {
    setWeight(activePreset.recommendedWeight);
    const matchedTrack = TRACKING_OPTIONS.find(
      (t) => t.value === activePreset.recommendedTracking
    );
    if (matchedTrack) {
      setTracking(matchedTrack.value);
    } else {
      setTracking('-0.025em');
    }
  }, [activePreset]);

  const handleApplyPreset = (presetId: string) => {
    try {
      localStorage.setItem(DISPLAY_FONT_STORAGE_KEY, presetId);
    } catch {
      // Ignore storage failures
    }
    setAppliedId(presetId);
    applyDisplayFontToDocument(presetId);
  };

  const handleResetLegacy = () => {
    try {
      localStorage.removeItem(DISPLAY_FONT_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
    setAppliedId('cormorant_legacy');
    applyDisplayFontToDocument(null);
  };

  const isDarkSurface = surface === 'dark';

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-['Inter',sans-serif] selection:bg-[#EAE3D7] flex flex-col">
      {/* TOP WORKSPACE TOOLBAR */}
      <header className="sticky top-0 z-40 border-b border-[#3D3830]/12 bg-[#EAE3D7]/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Homepage</span>
            </Link>
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="font-['Space_Grotesk',sans-serif] text-sm font-semibold text-[#3D3830] truncate">
                Typography Specimen Workspace
              </span>
              <span className="text-[#8B8275]" aria-hidden="true">
                ·
              </span>
              <span className="font-['JetBrains_Mono',monospace] text-[11px] text-[#725C3F] truncate">
                6 Scientific × Tech × Research Candidates
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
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
                <span>Live Specimen</span>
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
                <span>Compare All 6</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                handleApplyPreset(activePreset.id);
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Apply {activePreset.name} &amp; Open Site</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 flex-1">
        {/* FONT SELECTOR RIBBON */}
        <section aria-label="Font candidates" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="font-['JetBrains_Mono',monospace] text-[11px] uppercase tracking-[0.12em] text-[#725C3F]">
                SELECT DISPLAY TYPEFACE · LIVE FONT RENDERING
              </p>
              <h1 className="font-['Space_Grotesk',sans-serif] text-xl sm:text-2xl font-semibold text-[#3D3830]">
                Compare Scientific &amp; Technology Typefaces on Real CosmicCouncil Copy
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareBaseline((prev) => !prev)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  compareBaseline
                    ? 'border-[#7A3E36]/40 bg-[#7A3E36]/10 text-[#7A3E36]'
                    : 'border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                {compareBaseline ? 'Hiding Current Serif A/B' : 'Show Current Serif A/B'}
              </button>
              {appliedId !== 'cormorant_legacy' && (
                <button
                  type="button"
                  onClick={handleResetLegacy}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Revert Serif</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TYPOGRAPHY_PRESETS.map((preset) => {
              const isSelected = preset.id === selectedId && viewMode === 'specimen';
              const isApplied = preset.id === appliedId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(preset.id);
                    if (viewMode !== 'specimen') setViewMode('specimen');
                  }}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'border-[#4A453D] bg-[#FDFBF7] ring-1 ring-[#4A453D]/25 shadow-sm'
                      : 'border-[#3D3830]/12 bg-[#FDFBF7] hover:border-[#3D3830]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#725C3F]">
                      {preset.code} · {preset.category}
                    </span>
                    {isApplied ? (
                      <span className="inline-flex items-center gap-1 font-['JetBrains_Mono',monospace] text-[10px] font-medium text-[#2D6A4F]">
                        <Check className="h-3 w-3" />
                        Active on Site
                      </span>
                    ) : isSelected ? (
                      <span className="font-['JetBrains_Mono',monospace] text-[10px] font-medium text-[#3D3830]">
                        Inspecting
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

        {/* CONTROLS & EDITABLE SPECIMEN STRING */}
        <section className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex-1 min-w-0 space-y-1">
            <label
              htmlFor="custom-headline-input"
              className="flex items-center gap-1.5 font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#665E53]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Test Headline Copy Live</span>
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
            {/* Weight */}
            <div className="space-y-1">
              <span className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#665E53]">
                Weight
              </span>
              <div className="inline-flex rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-0.5">
                {WEIGHT_OPTIONS.map((w) => (
                  <button
                    key={w.value}
                    type="button"
                    onClick={() => setWeight(w.value)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                      weight === w.value
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {w.value}
                  </button>
                ))}
              </div>
            </div>

            {/* Tracking */}
            <div className="space-y-1">
              <span className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#665E53]">
                Tracking
              </span>
              <div className="inline-flex rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-0.5">
                {TRACKING_OPTIONS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTracking(t.value)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer transition-colors ${
                      tracking === t.value
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {t.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Polarity */}
            <div className="space-y-1">
              <span className="block font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#665E53]">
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
                      ? 'bg-[#1F2229] text-[#F4EFE6]'
                      : 'text-[#5C5449] hover:text-[#3D3830]'
                  }`}
                >
                  Observatory
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* MODE 1: LIVE SPECIMEN WORKSPACE */}
        {viewMode === 'specimen' ? (
          <section className="space-y-6">
            {/* Optional Legacy Serif Side-by-Side Comparison Strip */}
            {compareBaseline && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-[#7A3E36]/20 bg-[#FDFBF7] p-6 space-y-2">
                  <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#7A3E36]">
                    BEFORE · CURRENT ORNAMENTAL SERIF (CORMORANT GARAMOND)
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
                </div>

                <div className="rounded-2xl border border-[#2D6A4F]/30 bg-[#FDFBF7] p-6 space-y-2">
                  <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-wider text-[#2D6A4F]">
                    AFTER · {activePreset.name.toUpperCase()} ({weight} · {tracking})
                  </p>
                  <p
                    className="text-3xl sm:text-4xl text-[#3D3830] leading-[1.06]"
                    style={{
                      fontFamily: activePreset.displayFontFamily,
                      fontWeight: weight,
                      letterSpacing: tracking,
                    }}
                  >
                    {customHeadline || 'Explore the deeper patterns of your life.'}
                  </p>
                </div>
              </div>
            )}

            {/* Full Live Hero & Observatory Telemetry Preview */}
            <div
              className={`rounded-3xl border overflow-hidden transition-colors ${
                isDarkSurface
                  ? 'border-white/12 bg-gradient-to-br from-[#1F2229] via-[#242833] to-[#1A1D24] text-[#F4EFE6]'
                  : 'border-[#3D3830]/14 bg-gradient-to-b from-[#EFE9DF] via-[#FAF7F2] to-[#FDFBF7] text-[#3D3830]'
              }`}
            >
              {/* Simulated Header Inside Specimen */}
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
                    fontFamily: activePreset.displayFontFamily,
                    fontWeight: weight,
                    letterSpacing: tracking,
                  }}
                >
                  Cosmic Council
                </span>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-['JetBrains_Mono',monospace] text-[11px] ${
                      isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                    }`}
                  >
                    {activePreset.name} · {weight} · {tracking}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(activePreset.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                      appliedId === activePreset.id
                        ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                        : isDarkSurface
                          ? 'bg-[#B8965A] text-[#1F2229] hover:bg-[#C9A86C]'
                          : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                    }`}
                  >
                    {appliedId === activePreset.id ? 'Applied to Site ✓' : 'Apply This Font'}
                  </button>
                </div>
              </div>

              {/* Exact Screenshot Hero Recreation + Live Architectural Telemetry Card */}
              <div className="p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* Left Column: Hero Match */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="space-y-4">
                    <p
                      className={`text-xs font-semibold uppercase tracking-[0.14em] ${
                        isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                      }`}
                      style={{ fontFamily: activePreset.bodyFontFamily }}
                    >
                      ANCIENT WISDOM. MODERN INTELLIGENCE.
                    </p>

                    <h2
                      className="text-4xl sm:text-5xl md:text-[56px] leading-[1.05]"
                      style={{
                        fontFamily: activePreset.displayFontFamily,
                        fontWeight: weight,
                        letterSpacing: tracking,
                        textWrap: 'balance',
                      }}
                    >
                      {customHeadline || 'Explore the deeper patterns of your life.'}
                    </h2>

                    <p
                      className={`max-w-xl text-base sm:text-lg leading-relaxed ${
                        isDarkSurface ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
                      }`}
                      style={{ fontFamily: activePreset.bodyFontFamily }}
                    >
                      Advanced birth chart analysis, multiple astrological traditions and personalised AI consultations.
                    </p>

                    <p
                      className={`flex items-center gap-2.5 text-xs sm:text-[13px] font-medium tracking-[0.04em] ${
                        isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                      }`}
                      style={{ fontFamily: activePreset.monoFontFamily }}
                    >
                      <span className="h-px w-5 bg-[#B8965A]/70 shrink-0" aria-hidden="true" />
                      <span>Parashari · KP · Jaimini · Tropical Western</span>
                    </p>
                  </div>

                  {/* Bullet Pills Matching Screenshot */}
                  <ul className="space-y-2.5 pt-1">
                    {SAMPLE_HERO_BULLETS.map((point, idx) => (
                      <li key={point}>
                        <div
                          className={`inline-flex w-fit max-w-full items-center gap-3 rounded-xl border px-4 py-2.5 ${
                            isDarkSurface
                              ? 'border-white/12 bg-white/[0.04] text-[#F4EFE6]'
                              : 'border-[#3D3830]/14 bg-[#FDFBF7] text-[#3D3830]'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                              isDarkSurface
                                ? 'bg-[#B8965A]/20 text-[#B8965A]'
                                : 'bg-[#EAE3D7] text-[#725C3F]'
                            }`}
                          >
                            {idx === 0 ? (
                              <Orbit className="h-3.5 w-3.5" />
                            ) : idx === 1 ? (
                              <Layers className="h-3.5 w-3.5" />
                            ) : (
                              <Sparkles className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <span
                            className="text-sm sm:text-[15px] font-medium"
                            style={{ fontFamily: activePreset.bodyFontFamily }}
                          >
                            {point}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Right Column: Secondary Headings, Numerals & Telemetry Spec */}
                <div className="lg:col-span-5 space-y-4">
                  <div
                    className={`rounded-2xl border p-6 space-y-5 ${
                      isDarkSurface
                        ? 'border-white/12 bg-white/[0.03]'
                        : 'border-[#3D3830]/12 bg-[#FDFBF7]'
                    }`}
                  >
                    <div className="space-y-1 border-b border-current/10 pb-4">
                      <p
                        className={`text-[10px] uppercase tracking-[0.12em] ${
                          isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                        }`}
                        style={{ fontFamily: activePreset.monoFontFamily }}
                      >
                        SECTION H2 &amp; DATA SCALE SPECIMEN
                      </p>
                      <h3
                        className="text-2xl sm:text-3xl leading-[1.12]"
                        style={{
                          fontFamily: activePreset.displayFontFamily,
                          fontWeight: weight,
                          letterSpacing: tracking,
                        }}
                      >
                        Evaluate Your Chart’s Potential
                      </h3>
                      <p
                        className={`text-xs sm:text-sm leading-relaxed ${
                          isDarkSurface ? 'text-[#C8C0B4]' : 'text-[#5C5449]'
                        }`}
                        style={{ fontFamily: activePreset.bodyFontFamily }}
                      >
                        {activePreset.rationale}
                      </p>
                    </div>

                    {/* Metrics */}
                    <div className="grid grid-cols-3 gap-3 tabular-nums">
                      <div>
                        <p
                          className={`text-[10px] uppercase ${
                            isDarkSurface ? 'text-[#9F978B]' : 'text-[#665E53]'
                          }`}
                          style={{ fontFamily: activePreset.monoFontFamily }}
                        >
                          Data Points
                        </p>
                        <p
                          className="text-2xl mt-0.5"
                          style={{
                            fontFamily: activePreset.displayFontFamily,
                            fontWeight: weight,
                          }}
                        >
                          600+
                        </p>
                      </div>
                      <div>
                        <p
                          className={`text-[10px] uppercase ${
                            isDarkSurface ? 'text-[#9F978B]' : 'text-[#665E53]'
                          }`}
                          style={{ fontFamily: activePreset.monoFontFamily }}
                        >
                          Vargas
                        </p>
                        <p
                          className="text-2xl mt-0.5"
                          style={{
                            fontFamily: activePreset.displayFontFamily,
                            fontWeight: weight,
                          }}
                        >
                          D1–D60
                        </p>
                      </div>
                      <div>
                        <p
                          className={`text-[10px] uppercase ${
                            isDarkSurface ? 'text-[#9F978B]' : 'text-[#665E53]'
                          }`}
                          style={{ fontFamily: activePreset.monoFontFamily }}
                        >
                          KP Subs
                        </p>
                        <p
                          className="text-2xl mt-0.5"
                          style={{
                            fontFamily: activePreset.displayFontFamily,
                            fontWeight: weight,
                          }}
                        >
                          249
                        </p>
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border p-3.5 space-y-1 text-xs ${
                        isDarkSurface
                          ? 'border-white/10 bg-black/20 text-[#C8C0B4]'
                          : 'border-[#3D3830]/10 bg-[#FAF7F2] text-[#5C5449]'
                      }`}
                    >
                      <p
                        className="font-medium text-[11px]"
                        style={{ fontFamily: activePreset.monoFontFamily }}
                      >
                        Display: {activePreset.name} · Body:{' '}
                        {activePreset.bodyFontFamily.split(',')[0].replace(/'/g, '')} · Mono:{' '}
                        {activePreset.monoFontFamily.split(',')[0].replace(/'/g, '')}
                      </p>
                      <p className="opacity-85">Aesthetic Character: {activePreset.referenceVibe}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : (
          /* MODE 2: COMPARE ALL 6 SIDE-BY-SIDE MATRIX */
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {TYPOGRAPHY_PRESETS.map((preset) => {
              const isApplied = preset.id === appliedId;
              return (
                <article
                  key={preset.id}
                  className={`rounded-3xl border p-6 sm:p-7 flex flex-col justify-between gap-6 transition-colors ${
                    isDarkSurface
                      ? 'border-white/12 bg-gradient-to-br from-[#1F2229] to-[#262A34] text-[#F4EFE6]'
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
                        onClick={() => handleApplyPreset(preset.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors shrink-0 ${
                          isApplied
                            ? 'bg-[#2D6A4F] text-[#FAF7F2]'
                            : isDarkSurface
                              ? 'bg-[#B8965A] text-[#1F2229] hover:bg-[#C9A86C]'
                              : 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                        }`}
                      >
                        {isApplied ? 'Active ✓' : 'Select & Apply'}
                      </button>
                    </div>

                    <p
                      className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                        isDarkSurface ? 'text-[#B8965A]' : 'text-[#725C3F]'
                      }`}
                      style={{ fontFamily: preset.bodyFontFamily }}
                    >
                      ANCIENT WISDOM. MODERN INTELLIGENCE.
                    </p>

                    <h3
                      className="text-3xl sm:text-[38px] leading-[1.06]"
                      style={{
                        fontFamily: preset.displayFontFamily,
                        fontWeight: weight,
                        letterSpacing: tracking,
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
                      className={`text-[11px] ${
                        isDarkSurface ? 'text-[#9F978B]' : 'text-[#665E53]'
                      }`}
                      style={{ fontFamily: preset.monoFontFamily }}
                    >
                      600+ Data Points · D1–D60 · KP 249 Subs
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(preset.id);
                        setViewMode('specimen');
                      }}
                      className={`text-xs font-medium underline underline-offset-4 cursor-pointer ${
                        isDarkSurface ? 'text-[#B8965A]' : 'text-[#3D3830]'
                      }`}
                    >
                      Open Full Specimen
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
