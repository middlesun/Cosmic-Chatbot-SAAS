import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  LifePortraitArticle,
  LifePortraitDomainKey,
} from '../../../lib/lifePortraitTypes';
import LifePortraitIllustration, {
  inferDiscoveryCategoryFromKey,
} from './LifePortraitIllustration';
import {
  formatHouseOrdinals,
  stripChapterRomanPrefix,
} from './lifePortraitFormatters';

interface ExploreArticleModalProps {
  article: LifePortraitArticle | null;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onSwitchToReportMode: (domainKey: LifePortraitDomainKey) => void;
  isAdmin?: boolean;
  aiPreviewAvailable?: boolean;
  isGeneratingAiPreview?: boolean;
  aiPreviewError?: string | null;
  onRunAiPreview?: (article: LifePortraitArticle) => void;
}

export const ExploreArticleModal: React.FC<ExploreArticleModalProps> = ({
  article,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onClose,
  onSwitchToReportMode,
  isAdmin = false,
  aiPreviewAvailable = false,
  isGeneratingAiPreview = false,
  aiPreviewError = null,
  onRunAiPreview,
}) => {
  const [techExpanded, setTechExpanded] = useState(false);

  useEffect(() => {
    setTechExpanded(false);
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lp-modal-article-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#1E1B17]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative h-full w-full max-w-3xl overflow-y-auto bg-[#FAF7F2] text-[#3D3830] font-sans shadow-2xl border-l border-[#3D3830]/15 flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sticky Reader Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#3D3830]/12 bg-[#FAF7F2]/92 backdrop-blur-md px-5 sm:px-8 py-3.5">
          <div className="min-w-0 flex items-center gap-2 text-xs text-[#8B8275]">
            <span className="truncate font-semibold text-[#5C5449]">
              {stripChapterRomanPrefix(article.chapterKicker)}
            </span>
            {article.readMinutesEstimate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 tabular-nums">{article.readMinutesEstimate} min read</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSwitchToReportMode(article.domainKey)}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] hover:bg-[#F1ECE3] text-xs font-medium text-[#3D3830] transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#8B6A37]" />
              <span>Book View</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close essay reader"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] hover:bg-[#F1ECE3] text-[#3D3830] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main Archival Reading Column */}
        <article className="px-5 sm:px-10 py-8 sm:py-10 space-y-8">
          {/* Illustrated Plate Banner */}
          <div className="relative h-48 sm:h-56 w-full overflow-hidden rounded-2xl border border-[#3D3830]/15 bg-[#25221E]">
            <LifePortraitIllustration
              planetAnchor={article.planetAnchor}
              domainKey={article.domainKey}
              discoveryCategory={inferDiscoveryCategoryFromKey(
                article.illustrationKey,
                article.id
              )}
              illustrationKey={article.illustrationKey}
              variant="banner"
              className="h-full w-full"
            />
            <div className="relative z-10 flex h-full flex-col justify-end p-5 sm:p-7">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#E3C893]">
                {article.planetAnchor} Signature
              </p>
              <p className="mt-1 text-xs sm:text-[13px] text-[#FAF7F2]/92 max-w-xl leading-relaxed">
                {formatHouseOrdinals(article.astrologicalSignature, { expandShortH: true })}
              </p>
            </div>
          </div>

          {/* Essay Title Block */}
          <div className="max-w-2xl space-y-3 border-b border-[#3D3830]/12 pb-6">
            <h1
              id="lp-modal-article-title"
              className="font-cc-editorial text-3xl sm:text-[36px] font-semibold text-[#3D3830] leading-[1.15] tracking-[-0.01em]"
            >
              {formatHouseOrdinals(article.title)}
            </h1>
            <p className="text-[15px] sm:text-base text-[#5C5449] leading-[1.6]">
              {formatHouseOrdinals(article.subtitle)}
            </p>

            {isAdmin && aiPreviewAvailable && onRunAiPreview && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={isGeneratingAiPreview}
                  onClick={() => onRunAiPreview(article)}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#B8965A]/45 bg-[#F1ECE3] hover:bg-[#EAE3D7] text-xs font-semibold text-[#3D3830] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#8B6A37]" />
                  <span>
                    {isGeneratingAiPreview
                      ? 'Synthesizing Live AI Preview...'
                      : 'Admin: Test Live OpenRouter Synthesis'}
                  </span>
                </button>
                {aiPreviewError && (
                  <span className="text-xs text-[#7A3E36]">{aiPreviewError}</span>
                )}
              </div>
            )}
          </div>

          {/* Opening Paragraph + Body Measure */}
          <div className="max-w-2xl space-y-6">
            <p className="text-[16.5px] sm:text-[17.5px] font-medium text-[#3D3830] leading-[1.75]">
              {formatHouseOrdinals(article.openingDropCapLead)}
            </p>

            {article.bodySections.map((sec, idx) => (
              <div key={idx} className="space-y-4">
                {sec.heading && (
                  <h2 className="font-cc-editorial text-xl sm:text-2xl font-semibold text-[#3D3830] pt-2 leading-snug">
                    {formatHouseOrdinals(sec.heading)}
                  </h2>
                )}
                {sec.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-[15px] sm:text-[15.5px] text-[#5C5449] leading-[1.78]"
                  >
                    {formatHouseOrdinals(p)}
                  </p>
                ))}
                {sec.pullQuote && (
                  <blockquote className="my-6 py-4 border-y border-[#3D3830]/15">
                    <p className="font-cc-editorial italic text-xl sm:text-[22px] font-medium text-[#3D3830] leading-[1.45]">
                      “{formatHouseOrdinals(sec.pullQuote)}”
                    </p>
                  </blockquote>
                )}
              </div>
            ))}
          </div>

          {/* I01 Strict Non-Subtraction Support vs Constraint Ledger */}
          {(article.supportPoints.length > 0 || article.constraintPoints.length > 0) && (
            <div className="max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-[#2D6A4F]/22 bg-[#2D6A4F]/[0.04] p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#2D6A4F]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>What Supports This</span>
                </div>
                <ul className="space-y-2.5 text-[13.5px] text-[#3D3830] leading-[1.6]">
                  {article.supportPoints.map((pt, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-[#2D6A4F] select-none">·</span>
                      <span>{formatHouseOrdinals(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#7A3E36]/22 bg-[#7A3E36]/[0.04] p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#7A3E36]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>Where Friction Lives</span>
                </div>
                <ul className="space-y-2.5 text-[13.5px] text-[#3D3830] leading-[1.6]">
                  {article.constraintPoints.map((pt, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-[#7A3E36] select-none">·</span>
                      <span>{formatHouseOrdinals(pt)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Grounded Practical Counsel */}
          <div className="max-w-2xl rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] p-6 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              Practical Counsel
            </p>
            <p className="text-[15px] text-[#3D3830] leading-[1.7]">
              {formatHouseOrdinals(article.practicalSynthesis)}
            </p>
          </div>

          {/* Collapsible Observatory Technical Notes */}
          <div className="max-w-2xl border-t border-[#3D3830]/12 pt-5">
            <button
              type="button"
              aria-expanded={techExpanded}
              onClick={() => setTechExpanded((prev) => !prev)}
              className="w-full flex items-center justify-between gap-3 py-2 text-left cursor-pointer group"
            >
              <div>
                <p className="text-sm font-semibold text-[#3D3830] group-hover:text-[#8B6A37] transition-colors">
                  Observatory Technical Notes
                </p>
                <p className="text-xs text-[#8B8275]">
                  Exact placements, D9 divisional context, KP references & verification ledger
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#8B8275] transition-transform duration-200 ${
                  techExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {techExpanded && (
              <div className="mt-4 rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3]/75 p-5 space-y-4 text-xs text-[#5C5449]">
                {article.technicalNotes.placements.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#3D3830]">Rashi & Nakshatra Anchors</p>
                    <ul className="space-y-1">
                      {article.technicalNotes.placements.map((line, i) => (
                        <li key={i}>{formatHouseOrdinals(line)}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.technicalNotes.divisionalContext.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#3D3830]">Divisional & Varga Context</p>
                    <ul className="space-y-1">
                      {article.technicalNotes.divisionalContext.map((line, i) => (
                        <li key={i}>{formatHouseOrdinals(line)}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.technicalNotes.kpAndHouseSignals.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#3D3830]">House & KP Signals</p>
                    <ul className="space-y-1">
                      {article.technicalNotes.kpAndHouseSignals.map((line, i) => (
                        <li key={i}>{formatHouseOrdinals(line)}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.technicalNotes.appliedLaws.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#3D3830]">Interpretive Principles Applied</p>
                    <ul className="space-y-1">
                      {article.technicalNotes.appliedLaws.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {article.technicalNotes.birthTimeSensitivity && (
                  <div className="space-y-1 border-t border-[#3D3830]/10 pt-3">
                    <p className="font-semibold text-[#7A3E36]">Birth-Time Precision Note</p>
                    <p>{article.technicalNotes.birthTimeSensitivity}</p>
                  </div>
                )}

                <div className="border-t border-[#3D3830]/10 pt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#8B8275]">
                  <span>Verification: {article.technicalNotes.verificationStatus}</span>
                  <span aria-hidden="true">·</span>
                  <span>Empirical Validation: Not Empirically Validated</span>
                  <span aria-hidden="true">·</span>
                  <span>Facts: {article.factRefs.join(', ')}</span>
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Bottom Prev / Next Reader Footer */}
        <footer className="border-t border-[#3D3830]/12 bg-[#F1ECE3]/80 px-5 sm:px-10 py-4 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={onPrev}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-xs sm:text-[13px] font-semibold text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous Section</span>
          </button>

          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-[#4A453D] text-xs sm:text-[13px] font-semibold text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Next Section</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </footer>
      </div>
    </div>
  );
};

export default ExploreArticleModal;
