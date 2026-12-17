import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock, RotateCw } from 'lucide-react';
import type {
  LifePortraitArticle,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainBlueprint,
  LifePortraitDomainEntitlementState,
  LifePortraitDomainKey,
} from '../../../lib/lifePortraitTypes';
import CustomSelect, { type CustomSelectOption } from '../CustomSelect';
import LifePortraitIllustration from './LifePortraitIllustration';
import { formatHouseOrdinals } from './lifePortraitFormatters';

interface ReportModeReaderProps {
  blueprint: LifePortraitDiscoveryBlueprint;
  articlesById: Record<string, LifePortraitArticle>;
  bookOrder: Array<{ domainKey: LifePortraitDomainKey; sectionIds: string[] }>;
  focusedDomainKey: LifePortraitDomainKey;
  domainStates?: Record<LifePortraitDomainKey, LifePortraitDomainEntitlementState> | null;
  onSelectChapter: (domainKey: LifePortraitDomainKey) => void;
  onRequestUnlockPreview: (domain: LifePortraitDomainBlueprint) => void;
  onRetryDomain?: (domainKey: LifePortraitDomainKey) => void;
  onSwitchToExploreMode: () => void;
}

export const ReportModeReader: React.FC<ReportModeReaderProps> = ({
  blueprint,
  articlesById,
  bookOrder,
  focusedDomainKey,
  domainStates,
  onSelectChapter,
  onRequestUnlockPreview,
  onRetryDomain,
  onSwitchToExploreMode,
}) => {
  const domainMap = new Map(blueprint.domains.map((d) => [d.meta.key, d]));

  const scrollToDomain = (domainKey: LifePortraitDomainKey) => {
    onSelectChapter(domainKey);
    const el = document.getElementById(`lp-book-chapter-${domainKey}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const chapterOptions: CustomSelectOption[] = blueprint.domains.map((d) => ({
    value: d.meta.key,
    label: `Chapter ${d.meta.chapterRoman} — ${d.meta.navLabel}`,
    hint: d.isUnlocked ? 'Unlocked' : 'Discoveries Mapped',
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Table of Contents Rail (Desktop sticky rail; clean CustomSelect bar on mobile) */}
      <aside className="lg:col-span-4 xl:col-span-3 lg:sticky lg:top-6 space-y-4">
        <div className="lg:hidden">
          <CustomSelect
            value={focusedDomainKey}
            onChange={(val) => scrollToDomain(val as LifePortraitDomainKey)}
            options={chapterOptions}
            ariaLabel="Jump to Life Portrait chapter"
            variant="light"
            surface="elevated"
            size="md"
          />
        </div>

        <nav
          aria-label="Table of contents"
          className="hidden lg:block rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4"
        >
          <div className="border-b border-[#3D3830]/10 pb-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8B8275]">
              Contents
            </p>
            <p className="font-cc-display text-base font-semibold text-[#3D3830] mt-0.5">
              {blueprint.chartSummary.label} — Complete Edition
            </p>
          </div>

          <ol className="space-y-1.5">
            {blueprint.domains.map((dom) => {
              const active = dom.meta.key === focusedDomainKey;
              return (
                <li key={dom.meta.key}>
                  <button
                    type="button"
                    onClick={() => scrollToDomain(dom.meta.key)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-[#4A453D] text-[#FAF7F2]'
                        : 'text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] opacity-80">
                        Chapter {dom.meta.chapterRoman}
                      </p>
                      <p className="text-[13px] font-semibold truncate">{dom.meta.navLabel}</p>
                    </div>
                    {!dom.isUnlocked && (
                      <Lock className="h-3.5 w-3.5 shrink-0 mt-1 opacity-75" />
                    )}
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="border-t border-[#3D3830]/10 pt-3">
            <button
              type="button"
              onClick={onSwitchToExploreMode}
              className="text-xs font-semibold text-[#8B6A37] hover:text-[#3D3830] underline underline-offset-4 cursor-pointer"
            >
              Return to Illustrated Explore Mode
            </button>
          </div>
        </nav>
      </aside>

      {/* Continuous Digital Book Canvas (Reads Identical Persisted Store) */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-12">
        {bookOrder.map(({ domainKey, sectionIds }) => {
          const dom = domainMap.get(domainKey);
          if (!dom) return null;
          const st = domainStates?.[domainKey];

          const allDomainCards = [
            ...(dom.overviewCard ? [dom.overviewCard] : []),
            ...dom.foundationalCards,
            ...dom.patternCards,
          ];

          const unlockCta = st
            ? st.complimentaryEligible
              ? 'Unlock Complimentary Chapter (0 Credits)'
              : 'Full Life Portrait - 20,000 Credits'
            : 'Full Life Portrait - 20,000 Credits';

          return (
            <section
              key={domainKey}
              id={`lp-book-chapter-${domainKey}`}
              className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] overflow-hidden"
            >
              {/* Chapter Title Plate */}
              <div className="relative overflow-hidden border-b border-[#3D3830]/12 bg-[#25221E] text-[#FAF7F2] min-h-[210px] sm:min-h-[245px] p-6 sm:p-10 flex flex-col justify-end">
                <LifePortraitIllustration
                  planetAnchor={dom.meta.planetAnchor}
                  domainKey={dom.meta.key}
                  illustrationKey={dom.meta.illustrationKey}
                  variant="banner"
                  className="absolute inset-0 h-full w-full"
                />
                <div className="relative z-10 max-w-2xl space-y-2.5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#E3C893]">
                    Chapter {dom.meta.chapterRoman} · {dom.unlockStateLabel}
                  </p>
                  <h2 className="font-cc-editorial text-3xl sm:text-[36px] font-semibold leading-[1.15]">
                    {dom.meta.editorialTitle}
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#FAF7F2]/90 leading-[1.65]">
                    {dom.meta.subtitle}
                  </p>
                </div>
              </div>

              {/* Chapter Content */}
              <div className="p-6 sm:p-10 space-y-12">
                {dom.isUnlocked ? (
                  <>
                    {st?.generationStatus === 'generating' && (
                      <div className="flex items-center gap-3 rounded-xl border border-[#B8965A]/30 bg-[#FAF7F2] px-4 py-3 text-xs text-[#5C5449]">
                        <Loader2 className="h-4 w-4 text-[#8B6A37] animate-spin shrink-0" />
                        <span>
                          Composing sections ({st.completedSections}/{st.totalSections} ready)...
                        </span>
                      </div>
                    )}

                    {(st?.generationStatus === 'partial' || st?.generationStatus === 'failed') &&
                      onRetryDomain && (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#7A3E36]/25 bg-[#FAF7F2] px-4 py-3">
                          <span className="text-xs text-[#7A3E36]">
                            Some sections did not complete. Retry generation with zero extra credits.
                          </span>
                          <button
                            type="button"
                            onClick={() => onRetryDomain(domainKey)}
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold cursor-pointer"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                            <span>Retry Unfinished Sections</span>
                          </button>
                        </div>
                      )}

                    {sectionIds.map((secId, idx) => {
                      const art = articlesById[secId];
                      if (!art) {
                        const card = allDomainCards.find((c) => c.id === secId);
                        if (!card) return null;
                        return (
                          <div
                            key={secId}
                            className={`max-w-2xl py-4 text-xs text-[#8B8275] ${
                              idx > 0 ? 'border-t border-[#3D3830]/10 pt-8' : ''
                            }`}
                          >
                            <p className="font-semibold text-[#3D3830]">{formatHouseOrdinals(card.title)}</p>
                            <p className="mt-1">
                              {card.generationStatus === 'failed'
                                ? 'Section generation paused — use Retry above.'
                                : 'Composing essay from birth-chart evidence...'}
                            </p>
                          </div>
                        );
                      }

                      return (
                        <article
                          key={secId}
                          className={`max-w-2xl space-y-5 ${
                            idx > 0 ? 'border-t border-[#3D3830]/12 pt-10' : ''
                          }`}
                        >
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-medium uppercase tracking-[0.13em] text-[#8B8275]">
                              {art.chapterKicker} · {formatHouseOrdinals(art.astrologicalSignature, { expandShortH: true })}
                            </p>
                            <h3 className="font-cc-editorial text-2xl sm:text-[28px] font-semibold text-[#3D3830] leading-[1.2]">
                              {formatHouseOrdinals(art.title)}
                            </h3>
                            <p className="text-sm text-[#5C5449]">{formatHouseOrdinals(art.subtitle)}</p>
                          </div>

                          <p className="text-[16px] sm:text-[17px] font-medium text-[#3D3830] leading-[1.75]">
                            {formatHouseOrdinals(art.openingDropCapLead)}
                          </p>

                          {art.bodySections.map((bs, bIdx) => (
                            <div key={bIdx} className="space-y-3.5">
                              {bs.heading && (
                                <h4 className="font-cc-editorial text-xl sm:text-[22px] font-semibold text-[#3D3830] pt-1 leading-snug">
                                  {formatHouseOrdinals(bs.heading)}
                                </h4>
                              )}
                              {bs.paragraphs.map((p, pIdx) => (
                                <p
                                  key={pIdx}
                                  className="text-[15px] text-[#5C5449] leading-[1.78]"
                                >
                                  {formatHouseOrdinals(p)}
                                </p>
                              ))}
                              {bs.pullQuote && (
                                <blockquote className="my-6 py-4 border-y border-[#3D3830]/15">
                                  <p className="font-cc-editorial italic text-xl sm:text-[22px] font-medium text-[#3D3830] leading-[1.45]">
                                    “{formatHouseOrdinals(bs.pullQuote)}”
                                  </p>
                                </blockquote>
                              )}
                            </div>
                          ))}

                          {(art.supportPoints.length > 0 || art.constraintPoints.length > 0) && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                              <div className="rounded-xl border border-[#2D6A4F]/20 bg-[#2D6A4F]/[0.035] p-4 space-y-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#2D6A4F]">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Supportive Factors</span>
                                </div>
                                <ul className="space-y-1.5 text-[13px] text-[#3D3830] leading-relaxed">
                                  {art.supportPoints.map((sp, i) => (
                                    <li key={i}>· {formatHouseOrdinals(sp)}</li>
                                  ))}
                                </ul>
                              </div>

                              <div className="rounded-xl border border-[#7A3E36]/20 bg-[#7A3E36]/[0.035] p-4 space-y-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#7A3E36]">
                                  <AlertCircle className="h-3.5 w-3.5" />
                                  <span>Points of Friction</span>
                                </div>
                                <ul className="space-y-1.5 text-[13px] text-[#3D3830] leading-relaxed">
                                  {art.constraintPoints.map((cp, i) => (
                                    <li key={i}>· {formatHouseOrdinals(cp)}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}

                          <p className="text-[14px] text-[#3D3830] bg-[#FAF7F2] border border-[#3D3830]/10 rounded-xl p-4 leading-relaxed">
                            <span className="font-semibold text-[#8B6A37]">Synthesis: </span>
                            {formatHouseOrdinals(art.practicalSynthesis)}
                          </p>
                        </article>
                      );
                    })}
                  </>
                ) : (
                  <div className="max-w-2xl space-y-6">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8B6A37]">
                        Mapped Chart Discoveries in Chapter {dom.meta.chapterRoman}
                      </p>
                      <p className="text-sm text-[#5C5449] leading-relaxed">
                        The deterministic blueprint has already identified {allDomainCards.length}{' '}
                        personal topics from this chart. Unlocking this chapter weaves every
                        placement and formation into full editorial essays.
                      </p>
                    </div>

                    <ul className="divide-y divide-[#3D3830]/10 border-y border-[#3D3830]/10">
                      {allDomainCards.map((c) => (
                        <li key={c.id} className="py-3.5 space-y-1">
                          <p className="text-[11px] text-[#8B8275]">
                            {c.kickerLabel} · {formatHouseOrdinals(c.astrologicalSignature, { expandShortH: true })}
                          </p>
                          <p className="font-cc-display text-base font-semibold text-[#3D3830]">
                            {formatHouseOrdinals(c.title)}
                          </p>
                          <p className="text-xs text-[#5C5449] leading-relaxed">
                            {formatHouseOrdinals(c.summaryHook)}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => onRequestUnlockPreview(dom)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Lock className="h-4 w-4 text-[#E3C893]" />
                      <span>{unlockCta}</span>
                    </button>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

export default ReportModeReader;

