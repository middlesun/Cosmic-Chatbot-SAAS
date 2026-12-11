import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  Brain,
  Check,
} from 'lucide-react';
import PlatformShowcaseSection, { renderShowcaseIcon } from '../landing/PlatformShowcaseSection';
import PricingSection from '../landing/PricingSection';
import {
  OVERVIEW_SHOWCASE_ITEM,
  PERSONAL_GUIDANCE_ITEMS,
  PROFESSIONAL_USE_SHOWCASE_ITEM,
} from '../landing/platformShowcaseData';
import {
  AI_ADVANTAGE_CARDS,
  AiAdvantageIcon,
  COMPARISON_METRICS,
  COMPARISON_ROWS,
  ConsultationBenefitIcon,
  LANDING_BENEFITS,
  OBJECTION_COMPARISON_TABS,
  type ObjectionComparisonTabId,
} from '../Home22CopyLandingPage';

export type AboutSectionId =
  | 'overview'
  | 'capabilities'
  | 'compare'
  | 'who-can-use'
  | 'pricing';

const ABOUT_SECTIONS: ReadonlyArray<{ id: AboutSectionId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'compare', label: 'Compare' },
  { id: 'who-can-use', label: 'Who Can Use' },
  { id: 'pricing', label: 'Pricing' },
];

function normalizeSectionParam(raw: string | null | undefined): AboutSectionId {
  const val = (raw || '').trim().toLowerCase();
  const match = ABOUT_SECTIONS.find((s) => s.id === val);
  return match ? match.id : 'overview';
}

const AboutCosmicCouncilPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSection = normalizeSectionParam(searchParams.get('section'));
  const rootRef = useRef<HTMLDivElement | null>(null);
  const prevSectionRef = useRef<AboutSectionId>(activeSection);

  useEffect(() => {
    if (prevSectionRef.current === activeSection) return;
    prevSectionRef.current = activeSection;
    const scrollEl = rootRef.current?.closest('.md\\:overflow-y-auto') as HTMLElement | null;
    if (scrollEl && window.innerWidth >= 768) {
      scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeSection]);

  const [activeComparisonTab, setActiveComparisonTab] =
    useState<ObjectionComparisonTabId>('human');
  const [showcaseJump, setShowcaseJump] = useState<{ itemId: string; nonce: number } | null>(null);

  const personalWorkspaceItem = useMemo(
    () =>
      PERSONAL_GUIDANCE_ITEMS.find((item) => item.id === 'personal_workspace') ||
      PERSONAL_GUIDANCE_ITEMS[0],
    []
  );

  const activeObjectionComparison = useMemo(
    () =>
      OBJECTION_COMPARISON_TABS.find((tab) => tab.id === activeComparisonTab) ||
      OBJECTION_COMPARISON_TABS[0],
    [activeComparisonTab]
  );

  const handleSelectSection = (sectionId: AboutSectionId) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', sectionId);
    setSearchParams(next, { replace: true });
  };

  const handleJumpToCapability = (itemId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', 'capabilities');
    setSearchParams(next, { replace: true });
    setShowcaseJump({ itemId, nonce: Date.now() });
  };

  return (
    <div ref={rootRef} className="space-y-6 min-w-0">
      {/* Workspace Header & Section Tabs */}
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] px-5 py-5 sm:px-7 sm:py-6 space-y-5">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
            ANCIENT WISDOM. MODERN INTELLIGENCE.
          </p>
          <h1 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830]">
            About CosmicCouncil
          </h1>
          <p className="text-sm text-[#5C5449] leading-relaxed">
            {OVERVIEW_SHOWCASE_ITEM.plainEnglishBridge}
          </p>
        </div>

        <nav
          aria-label="About CosmicCouncil sections"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3] p-1.5 w-fit max-w-full"
        >
          {ABOUT_SECTIONS.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelectSection(sec.id)}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#4A453D] text-[#FAF7F2] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#FAF7F2]/70'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* SECTION: OVERVIEW */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          {/* Three Pillar Cards */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 space-y-5">
            <div className="max-w-3xl space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                {OVERVIEW_SHOWCASE_ITEM.eyebrow}
              </p>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830]">
                {OVERVIEW_SHOWCASE_ITEM.headline}
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                {OVERVIEW_SHOWCASE_ITEM.subtitle}
              </p>
            </div>

            {OVERVIEW_SHOWCASE_ITEM.overviewPillars && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {OVERVIEW_SHOWCASE_ITEM.overviewPillars.map((pillar, idx) => {
                  const isPrimary = idx === 0;
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => handleJumpToCapability(pillar.targetItemId)}
                      className={`group text-left rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
                        isPrimary
                          ? 'bg-[#4A453D] text-[#FAF7F2] hover:bg-[#38342E]'
                          : 'border border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830] hover:border-[#B8965A]/60 hover:bg-[#F1ECE3]/70'
                      }`}
                    >
                      <div className="space-y-2">
                        <p
                          className={`font-mono text-[10px] font-semibold uppercase tracking-[0.13em] ${
                            isPrimary ? 'text-[#E0C082]' : 'text-[#8B7355]'
                          }`}
                        >
                          {pillar.badge}
                        </p>
                        <h3
                          className={`font-cc-display text-xl font-semibold leading-snug ${
                            isPrimary ? 'text-[#FAF7F2]' : 'text-[#3D3830]'
                          }`}
                        >
                          {pillar.title}
                        </h3>
                        <p
                          className={`text-xs font-medium leading-snug ${
                            isPrimary ? 'text-[#EDE6DA]' : 'text-[#5C5449]'
                          }`}
                        >
                          {pillar.tagline}
                        </p>
                        <p
                          className={`text-xs leading-relaxed ${
                            isPrimary ? 'text-[#E2DAD0]/90' : 'text-[#5C5449]'
                          }`}
                        >
                          {pillar.description}
                        </p>
                      </div>
                      <div
                        className={`pt-3 border-t flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                          isPrimary
                            ? 'border-[#FAF7F2]/15 text-[#E0C082]'
                            : 'border-[#3D3830]/10 text-[#8B7355]'
                        }`}
                      >
                        <span>{pillar.countLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 6 AI Advantage Cards (Light Workspace Styling) */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-5 sm:p-7 space-y-6">
            <div className="max-w-3xl space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                THE COSMICCOUNCIL ADVANTAGE
              </p>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830] leading-tight">
                The depth of astrology. <span className="text-[#8B7355]">The power of AI.</span>
              </h2>
              <p className="text-sm sm:text-base font-medium text-[#3D3830]">
                Traditional knowledge. Extraordinary analytical depth.
              </p>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                Hundreds of astrological indicators. Multiple schools of interpretation. Complex planetary interactions. CosmicCouncil brings them together to offer a more comprehensive and deeply personal astrology experience.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {AI_ADVANTAGE_CARDS.map((item, idx) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 flex flex-col items-start text-left space-y-3"
                >
                  <div className="flex w-full items-center justify-between gap-3">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAE3D7] border border-[#3D3830]/10 text-[#8B7355]">
                      <AiAdvantageIcon index={idx} />
                    </span>
                    <span className="text-xs font-mono font-medium text-[#8B8275] tabular-nums">
                      {item.number}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-[#3D3830] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#5C5449]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SECTION: CAPABILITIES */}
      {activeSection === 'capabilities' && (
        <div className="rounded-3xl border border-[#3D3830]/12 overflow-hidden bg-[#FAF7F2]">
          <PlatformShowcaseSection jumpRequest={showcaseJump} />
        </div>
      )}

      {/* SECTION: COMPARE */}
      {activeSection === 'compare' && (
        <div className="space-y-6">
          {/* Conventional Astrology vs CosmicCouncil */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 space-y-6">
            <div className="max-w-4xl space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                THE COSMICCOUNCIL ADVANTAGE
              </p>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830] leading-tight">
                What happens when astrology is no longer limited by human capacity?
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                A birth chart contains hundreds of interconnected indicators. Examining every planetary placement, combination, cancellation, divisional chart and timing sequence within a conventional consultation is an enormous undertaking.
              </p>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                CosmicCouncil brings together dedicated astrological calculations, multiple analytical techniques and AI reasoning to explore your chart with a breadth and depth that would otherwise require considerable time and effort.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
                {COMPARISON_METRICS.map((metric) => (
                  <div
                    key={metric.label}
                    className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3.5 space-y-0.5"
                  >
                    <p className="font-mono text-2xl font-medium text-[#8B7355] tabular-nums">
                      {metric.value}
                    </p>
                    <p className="text-xs text-[#5C5449]">{metric.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 space-y-1">
              <div className="grid grid-cols-12 gap-4 px-4 py-3 rounded-xl bg-[#F1ECE3] items-center">
                <div className="col-span-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                  CAPABILITY
                </div>
                <div className="col-span-4 text-xs font-semibold text-[#3D3830]">
                  Conventional astrology
                </div>
                <div className="col-span-5 text-xs font-semibold text-[#8B7355]">
                  CosmicCouncil
                </div>
              </div>
              {COMPARISON_ROWS.map((row, idx) => {
                const TopicIcon = row.icon;
                return (
                  <div
                    key={row.capability}
                    className={`grid grid-cols-12 gap-4 px-4 py-3.5 rounded-xl items-start ${
                      idx % 2 === 1 ? 'bg-[#FDFBF7]/75' : ''
                    }`}
                  >
                    <div className="col-span-3 flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#3D3830]">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] border border-[#3D3830]/10 text-[#8B7355]">
                        <TopicIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{row.capability}</span>
                    </div>
                    <div className="col-span-4 flex items-start gap-2 text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#7A3E36] mt-0.5" aria-hidden="true" />
                      <span>{row.conventional}</span>
                    </div>
                    <div className="col-span-5 flex items-start gap-2 text-xs sm:text-sm text-[#3D3830] leading-relaxed">
                      <Check className="h-4 w-4 shrink-0 text-[#2D6A4F] mt-0.5" aria-hidden="true" />
                      <span>{row.cosmicCouncil}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {COMPARISON_ROWS.map((row) => {
                const TopicIcon = row.icon;
                return (
                  <div
                    key={row.capability}
                    className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] border border-[#3D3830]/10 text-[#8B7355]">
                        <TopicIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <p className="text-sm font-semibold text-[#3D3830]">{row.capability}</p>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-start gap-2 text-[#5C5449]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#7A3E36] mt-0.5" aria-hidden="true" />
                        <span>
                          <span className="font-medium text-[#3D3830]">Conventional astrology: </span>
                          {row.conventional}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl bg-[#EAE3D7]/60 p-2.5 text-[#3D3830]">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F] mt-0.5" aria-hidden="true" />
                        <span>
                          <span className="font-medium text-[#8B7355]">CosmicCouncil: </span>
                          {row.cosmicCouncil}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3]/65 p-5 space-y-1.5">
              <h3 className="font-cc-display text-xl font-semibold text-[#3D3830]">
                More indicators considered. More perspectives explored. More room for questions.
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                Greater analytical coverage does not guarantee predictive accuracy. Astrology remains an interpretive practice, and no system can predict life&apos;s outcomes with certainty.
              </p>
            </div>
          </section>

          {/* Why Choose CosmicCouncil (4 Interactive Comparison Tabs) */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 space-y-6">
            <div className="space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                THE COSMICCOUNCIL ADVANTAGE
              </p>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#3D3830]">
                Why choose CosmicCouncil?
              </h2>
              <p className="text-sm text-[#5C5449]">
                Explore how a dedicated AI-powered astrology platform compares with the alternatives.
              </p>

              <div
                role="tablist"
                aria-label="Compare CosmicCouncil with alternatives"
                className="flex flex-wrap items-center gap-2 pt-1"
              >
                {OBJECTION_COMPARISON_TABS.map((tab) => {
                  const isActive = activeComparisonTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveComparisonTab(tab.id)}
                      className={`min-h-[38px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                      }`}
                    >
                      {tab.tabLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              key={activeObjectionComparison.id}
              role="tabpanel"
              className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 sm:p-6 space-y-5"
            >
              <div className="max-w-3xl space-y-1.5">
                <h3 className="font-cc-display text-xl sm:text-2xl font-semibold text-[#3D3830]">
                  {activeObjectionComparison.heading}
                </h3>
                <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                  {activeObjectionComparison.intro}
                </p>
              </div>

              <div className="hidden md:block space-y-1">
                <div className="grid grid-cols-12 gap-4 px-4 py-3 rounded-xl bg-[#F1ECE3] items-center">
                  <div className="col-span-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B8275]">
                    CAPABILITY
                  </div>
                  <div className="col-span-4 text-xs font-semibold text-[#3D3830]">
                    {activeObjectionComparison.competitorColumnLabel}
                  </div>
                  <div className="col-span-4 text-xs font-semibold text-[#8B7355]">
                    CosmicCouncil
                  </div>
                </div>
                {activeObjectionComparison.rows.map((row, idx) => (
                  <div
                    key={row.capability}
                    className={`grid grid-cols-12 gap-4 px-4 py-3 rounded-xl items-center ${
                      idx % 2 === 1 ? 'bg-[#FDFBF7]' : ''
                    }`}
                  >
                    <div className="col-span-4 text-xs sm:text-sm font-medium text-[#3D3830]">
                      {row.capability}
                    </div>
                    <div className="col-span-4 flex items-start gap-2 text-xs sm:text-sm text-[#5C5449]">
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#7A3E36] mt-0.5" aria-hidden="true" />
                      <span>{row.competitor}</span>
                    </div>
                    <div className="col-span-4 flex items-start gap-2 text-xs sm:text-sm text-[#3D3830]">
                      <Check className="h-4 w-4 shrink-0 text-[#2D6A4F] mt-0.5" aria-hidden="true" />
                      <span>{row.cosmicCouncil}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="md:hidden space-y-2.5">
                {activeObjectionComparison.rows.map((row) => (
                  <div
                    key={row.capability}
                    className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3.5 space-y-2"
                  >
                    <p className="text-xs font-semibold text-[#3D3830]">{row.capability}</p>
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-start gap-2 text-[#5C5449]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#7A3E36] mt-0.5" aria-hidden="true" />
                        <span>
                          <span className="font-medium text-[#3D3830]">
                            {activeObjectionComparison.competitorColumnLabel}:{' '}
                          </span>
                          {row.competitor}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 rounded-lg bg-[#EAE3D7]/60 p-2 text-[#3D3830]">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F] mt-0.5" aria-hidden="true" />
                        <span>
                          <span className="font-medium text-[#8B7355]">CosmicCouncil: </span>
                          {row.cosmicCouncil}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {activeObjectionComparison.id === 'ai' && (
                <div className="pt-4 border-t border-[#3D3830]/10 space-y-4">
                  <p className="text-sm text-[#5C5449]">
                    What makes the difference is the astrological architecture behind it.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 flex flex-col">
                      <h4 className="text-sm sm:text-base font-semibold text-[#3D3830] mb-3">
                        General-purpose AI
                      </h4>
                      <div className="rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3] px-4 py-3 text-center text-xs sm:text-sm font-medium text-[#3D3830]">
                        User&apos;s question
                      </div>
                      <div className="py-2 pl-1">
                        <ArrowDown className="h-3.5 w-3.5 text-[#8B8275]" aria-hidden="true" />
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3] px-4 py-6 flex flex-col items-center justify-center text-center gap-1">
                        <Brain className="h-5 w-5 text-[#5C5449] mb-1" aria-hidden="true" />
                        <p className="text-sm font-medium text-[#3D3830]">Language model</p>
                        <p className="text-xs text-[#8B8275]">Available data &amp; tools</p>
                      </div>
                      <div className="py-2 pl-1">
                        <ArrowDown className="h-3.5 w-3.5 text-[#8B8275]" aria-hidden="true" />
                      </div>
                      <div className="rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3] px-4 py-3 text-center text-xs sm:text-sm font-medium text-[#3D3830]">
                        Generated interpretation
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#B8965A]/40 bg-[#FDFBF7] p-5 flex flex-col">
                      <h4 className="text-sm sm:text-base font-semibold text-[#8B7355] mb-3">
                        CosmicCouncil
                      </h4>
                      <div className="rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3] px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-[#3D3830]">
                        User&apos;s question
                      </div>
                      <div className="py-2 pl-1">
                        <ArrowDown className="h-3.5 w-3.5 text-[#8B8275]" aria-hidden="true" />
                      </div>
                      <div className="space-y-2">
                        {[
                          'Astrological calculation engine',
                          'Structured birth chart data',
                          'Methodology-specific techniques',
                          'Strengths, combinations & timing',
                          'Personal context & history',
                          'AI reasoning & synthesis',
                        ].map((layer) => (
                          <div
                            key={layer}
                            className="rounded-xl border border-[#B8965A]/30 bg-[#FAF7F2] px-4 py-2 text-center text-xs font-medium text-[#3D3830]"
                          >
                            {layer}
                          </div>
                        ))}
                      </div>
                      <div className="py-2 pl-1">
                        <ArrowDown className="h-3.5 w-3.5 text-[#8B8275]" aria-hidden="true" />
                      </div>
                      <div className="rounded-xl bg-[#4A453D] px-4 py-3 text-center text-xs sm:text-sm font-semibold text-[#FAF7F2]">
                        Contextual chart interpretation
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#8B8275]">
                    Conceptual architecture comparison. General-purpose AI can also use external astrological tools when configured to do so.
                  </p>
                </div>
              )}

              {activeObjectionComparison.deepComparisonJump && (
                <div className="pt-3 border-t border-[#3D3830]/10 flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      handleJumpToCapability(activeObjectionComparison.deepComparisonJump!.itemId)
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] transition-colors cursor-pointer"
                  >
                    <span className="underline underline-offset-4">
                      {activeObjectionComparison.deepComparisonJump.label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <p className="text-xs text-[#8B8275]">
              Capabilities vary between practitioners, applications and AI configurations. Greater analytical coverage does not establish greater predictive accuracy.
            </p>
          </section>
        </div>
      )}

      {/* SECTION: WHO CAN USE */}
      {activeSection === 'who-can-use' && (
        <div className="space-y-6">
          {/* Personal Workspace vs Professional Use */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[personalWorkspaceItem, PROFESSIONAL_USE_SHOWCASE_ITEM].map((item) => (
              <section
                key={item.id}
                className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                      {item.eyebrow}
                    </p>
                    <h2 className="font-cc-display text-2xl font-semibold tracking-[-0.02em] text-[#3D3830] leading-snug">
                      {item.headline}
                    </h2>
                    {item.plainEnglishBridge && (
                      <p className="font-cc-display italic text-base text-[#5C5449]">
                        {item.plainEnglishBridge}
                      </p>
                    )}
                    <p className="text-xs sm:text-sm text-[#5C5449] leading-relaxed">
                      {item.subtitle}
                    </p>
                  </div>

                  {item.capabilities && item.capabilities.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#3D3830]/10">
                      {item.capabilities.slice(0, 6).map((cap) => (
                        <div
                          key={cap.title}
                          className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] p-3 flex items-start gap-2.5"
                        >
                          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EAE3D7] text-[#8B7355] mt-0.5">
                            {renderShowcaseIcon(cap.icon, 'h-3.5 w-3.5')}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#3D3830] leading-snug">
                              {cap.title}
                            </p>
                            <p className="text-[11.5px] text-[#5C5449] leading-relaxed mt-0.5">
                              {cap.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#3D3830]/10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleJumpToCapability(item.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B7355] hover:text-[#3D3830] transition-colors cursor-pointer"
                  >
                    <span>Explore all {item.menuLabel} features</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </section>
            ))}
          </div>

          {/* 12 Consultation Benefits */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-7 space-y-6">
            <div className="max-w-3xl space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                A MORE PERSONAL APPROACH TO ASTROLOGY
              </p>
              <h2 className="font-cc-display text-2xl sm:text-3xl font-semibold text-[#3D3830] tracking-[-0.02em]">
                Beyond a conventional astrology consultation.
              </h2>
              <p className="text-sm text-[#5C5449] leading-relaxed">
                Explore your birth chart, understand its many layers and discuss the questions that matter to you, without the limitations of a conventional consultation.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LANDING_BENEFITS.map((item, idx) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 flex items-start gap-3.5"
                >
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAE3D7] border border-[#3D3830]/10 text-[#8B7355] mt-0.5">
                    <ConsultationBenefitIcon index={idx} />
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-semibold text-[#3D3830] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm leading-relaxed text-[#5C5449]">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SECTION: PRICING */}
      {activeSection === 'pricing' && (
        <div className="rounded-3xl border border-[#3D3830]/12 overflow-hidden bg-[#FAF7F2]">
          <PricingSection />
        </div>
      )}
    </div>
  );
};

export default AboutCosmicCouncilPage;
