import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import { useOptionalActiveProfile } from '../ActiveProfileContext';
import type { LifePortraitArticle, LifePortraitProfileResponse, LifePortraitPrototypeResponse } from '../../../lib/lifePortraitTypes';
import LifePortraitIllustration, { inferDiscoveryCategoryFromKey } from './LifePortraitIllustration';
import { formatHouseOrdinals, stripChapterRomanPrefix } from './lifePortraitFormatters';

type PortraitPayload = LifePortraitPrototypeResponse | LifePortraitProfileResponse;

export const LifePortraitReaderPage: React.FC = () => {
  const { cardSlug } = useParams<{ cardSlug?: string }>();
  const navigate = useNavigate();
  const { getAccessToken, isPreviewMode } = useAuth();
  const profileCtx = useOptionalActiveProfile();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PortraitPayload | null>(null);
  const [techExpanded, setTechExpanded] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [cardSlug]);

  useEffect(() => {
    let cancelled = false;
    const fetchPortrait = async () => {
      setLoading(true);
      setError(null);
      try {
        if (isPreviewMode) {
          const { getAaravDemoPortraitPayload } = await import('./aaravDemoPortrait');
          if (!cancelled) setData(getAaravDemoPortraitPayload());
          setLoading(false);
          return;
        }

        const token = await getAccessToken();
        const profileId = profileCtx?.activeProfileId;
        const endpoint = profileId
          ? `/api/life-portrait/profiles/${encodeURIComponent(profileId)}`
          : '/api/life-portrait/prototype';

        const res = await fetch(endpoint, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.error || 'Unable to load Life Portrait reading.');
        }
        if (!cancelled) setData(json as PortraitPayload);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load reading.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchPortrait();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken, isPreviewMode, profileCtx?.activeProfileId]);

  const articlesById = data?.articlesById ?? {};
  const article = cardSlug ? articlesById[cardSlug] ?? null : null;

  // Flatten book order or domain articles for Prev/Next navigation
  const orderedArticles = useMemoOrderedArticles(data, article?.domainKey);
  const articleIdx = article ? orderedArticles.findIndex((a) => a.id === article.id) : -1;
  const prevArticle = articleIdx > 0 ? orderedArticles[articleIdx - 1] : null;
  const nextArticle = articleIdx >= 0 && articleIdx < orderedArticles.length - 1 ? orderedArticles[articleIdx + 1] : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-6 py-20 flex flex-col items-center justify-center font-sans">
        <p className="font-cc-display text-2xl font-semibold text-[#3D3830]">Loading reading...</p>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] px-6 py-20 flex flex-col items-center justify-center text-center font-sans space-y-4">
        <h1 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
          {error || 'Reading not found'}
        </h1>
        <p className="text-xs text-[#5C5449]">This section may require unlocking your Life Portrait.</p>
        <Link
          to="/app/life-portrait"
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Life Portrait</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#3D3830] font-sans selection:bg-[#B8965A]/20 overflow-x-hidden">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-6 sm:py-10 space-y-8">
        {/* Top Masthead Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#3D3830]/12 bg-[#FAF7F2]/92 backdrop-blur-md py-3">
          <Link
            to="/app/life-portrait"
            className="inline-flex items-center gap-2 min-h-[44px] text-xs sm:text-sm font-semibold text-[#5C5449] hover:text-[#3D3830] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Life Portrait</span>
          </Link>

          <div className="hidden sm:flex items-center gap-2 text-xs text-[#8B8275]">
            <span className="font-medium text-[#5C5449]">
              {stripChapterRomanPrefix(article.chapterKicker)}
            </span>
            {article.readMinutesEstimate && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{article.readMinutesEstimate} min read</span>
              </>
            )}
          </div>
        </header>

        {/* Editorial Reading Canvas */}
        <article className="space-y-8 bg-[#FDFBF7] border border-[#3D3830]/12 rounded-3xl p-6 sm:p-12 shadow-2xs">
          {/* 4:3 / Banner Illustrated Plate */}
          <div className="relative h-56 sm:h-72 w-full overflow-hidden rounded-2xl border border-[#3D3830]/15 bg-[#25221E]">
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
            <div className="relative z-10 flex h-full flex-col justify-end p-6 sm:p-8 bg-gradient-to-t from-[#161412]/88 via-[#161412]/35 to-transparent">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#E3C893]">
                {article.planetAnchor} Signature
              </p>
              <p className="mt-1.5 text-xs sm:text-[13.5px] text-[#FAF7F2]/95 max-w-xl leading-relaxed">
                {formatHouseOrdinals(article.astrologicalSignature, { expandShortH: true })}
              </p>
            </div>
          </div>

          {/* Title Block */}
          <div className="max-w-2xl space-y-3 border-b border-[#3D3830]/12 pb-6">
            <h1 className="font-cc-editorial text-3xl sm:text-[40px] font-semibold text-[#3D3830] leading-[1.14] tracking-[-0.01em]">
              {formatHouseOrdinals(article.title)}
            </h1>
            <p className="text-base sm:text-lg text-[#5C5449] leading-[1.6]">
              {formatHouseOrdinals(article.subtitle)}
            </p>
          </div>

          {/* Drop Cap Lead & Body Sections */}
          <div className="max-w-2xl space-y-6">
            <p className="text-[17px] sm:text-[18.5px] font-medium text-[#3D3830] leading-[1.75]">
              {formatHouseOrdinals(article.openingDropCapLead)}
            </p>

            {article.bodySections.map((sec, idx) => (
              <div key={idx} className="space-y-4">
                {sec.heading && (
                  <h2 className="font-cc-editorial text-xl sm:text-2xl font-semibold text-[#3D3830] pt-3 leading-snug">
                    {formatHouseOrdinals(sec.heading)}
                  </h2>
                )}
                {sec.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-[15.5px] sm:text-[16px] text-[#5C5449] leading-[1.8]"
                  >
                    {formatHouseOrdinals(p)}
                  </p>
                ))}
                {sec.pullQuote && (
                  <blockquote className="my-6 py-5 px-6 border-l-2 border-[#B8965A] bg-[#FAF7F2] rounded-r-2xl">
                    <p className="font-cc-editorial italic text-xl sm:text-[22px] font-medium text-[#3D3830] leading-[1.45]">
                      “{formatHouseOrdinals(sec.pullQuote)}”
                    </p>
                  </blockquote>
                )}
              </div>
            ))}
          </div>

          {/* Support vs Constraint Ledger */}
          {(article.supportPoints.length > 0 || article.constraintPoints.length > 0) && (
            <div className="max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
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
                  <span>Where Discipline Counts</span>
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

          {/* Practical Counsel */}
          <div className="max-w-2xl rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-6 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B6A37]">
              Practical Counsel
            </p>
            <p className="text-[15.5px] text-[#3D3830] leading-[1.75]">
              {formatHouseOrdinals(article.practicalSynthesis)}
            </p>
          </div>

          {/* Collapsible Technical Notes */}
          <div className="max-w-2xl border-t border-[#3D3830]/12 pt-6">
            <button
              type="button"
              aria-expanded={techExpanded}
              onClick={() => setTechExpanded((prev) => !prev)}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 py-2 text-left cursor-pointer group"
            >
              <div>
                <p className="text-sm font-semibold text-[#3D3830] group-hover:text-[#8B6A37] transition-colors">
                  Observatory Technical Notes &amp; Citations
                </p>
                <p className="text-xs text-[#8B8275]">
                  Exact placements, D9 divisional context &amp; verification ledger
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-[#8B8275] transition-transform duration-200 ${
                  techExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>

            {techExpanded && (
              <div className="mt-4 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-5 space-y-4 text-xs text-[#5C5449]">
                {article.technicalNotes.placements.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#3D3830]">Rashi &amp; Nakshatra Anchors</p>
                    <ul className="space-y-1">
                      {article.technicalNotes.placements.map((line, i) => (
                        <li key={i}>{formatHouseOrdinals(line)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {article.technicalNotes.divisionalContext.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-semibold text-[#3D3830]">Divisional Context</p>
                    <ul className="space-y-1">
                      {article.technicalNotes.divisionalContext.map((line, i) => (
                        <li key={i}>{formatHouseOrdinals(line)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="border-t border-[#3D3830]/10 pt-3 text-[11px] text-[#8B8275]">
                  <span>Verification: {article.technicalNotes.verificationStatus}</span>
                  <span className="mx-2">·</span>
                  <span>Facts: {article.factRefs.join(', ')}</span>
                </div>
              </div>
            )}
          </div>
        </article>

        {/* Bottom Navigation Footer */}
        <footer className="border-t border-[#3D3830]/12 bg-[#F1ECE3]/80 rounded-2xl px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            to="/app/life-portrait"
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4A453D] text-[#FAF7F2] text-xs sm:text-sm font-semibold hover:bg-[#38342E] transition-colors order-2 sm:order-1"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Life Portrait Gallery</span>
          </Link>

          <div className="flex items-center gap-3 order-1 sm:order-2 w-full sm:w-auto justify-between sm:justify-end">
            <button
              type="button"
              disabled={!prevArticle}
              onClick={() => prevArticle && navigate(`/app/life-portrait/read/${prevArticle.id}`)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              disabled={!nextArticle}
              onClick={() => nextArticle && navigate(`/app/life-portrait/read/${nextArticle.id}`)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] text-xs font-semibold text-[#3D3830] hover:bg-[#EAE3D7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

function useMemoOrderedArticles(data: PortraitPayload | null, domainKey?: string): LifePortraitArticle[] {
  return React.useMemo(() => {
    if (!data?.blueprint) return [];
    const articles = data.articlesById || {};
    const domains = data.blueprint.domains || [];
    const targetDomain = domainKey ? domains.find((d) => d.meta.key === domainKey) : domains[0];
    if (!targetDomain) return Object.values(articles);

    const ids = [
      ...(targetDomain.overviewCard ? [targetDomain.overviewCard.id] : []),
      ...targetDomain.foundationalCards.map((c) => c.id),
      ...targetDomain.patternCards.map((c) => c.id),
    ];
    const resolved = ids.map((id) => articles[id]).filter((a): a is LifePortraitArticle => Boolean(a));
    if (resolved.length > 0) return resolved;
    return Object.values(articles);
  }, [data, domainKey]);
}

export default LifePortraitReaderPage;
