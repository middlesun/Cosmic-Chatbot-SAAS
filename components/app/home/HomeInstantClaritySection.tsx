import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Loader2, PenLine, X } from 'lucide-react';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
} from '../../instantClarity/types';
import { formatFixedUsd } from '../../../lib/currency';
import { HOME_CLARITY_BANNER_ART } from './homeConfig';
import { HOME_BUTTON_STYLES, HomeProductPackageCard } from './HomeVisualPrimitives';

const PEXELS_CARD_QUERY = 'auto=compress&cs=tinysrgb&w=800&h=520&fit=crop';

function buildPexelsCardUrl(photoId: string): string {
  return `https://images.pexels.com/photos/${photoId}/pexels-photo-${photoId}.jpeg?${PEXELS_CARD_QUERY}`;
}

/**
 * Curated per-package Pexels photo pools for Instant Clarity card thumbnails.
 * Each package with curated photos randomly picks one image per page refresh.
 * Packages without curated photos are intentionally left blank (empty array / omitted).
 */
const INSTANT_CLARITY_CURATED_PHOTO_IDS: Readonly<Record<string, readonly string[]>> = {
  'marriage-prospects-timing': [
    '3091637',
    '11139762',
    '5957314',
    '10114294',
    '27399481',
    '6832189',
    '6632216',
    '13456842',
    '11338220',
    '13456846',
  ],
  'meet-your-future-spouse': [
    '13427503',
    '9241455',
    '285938',
    '14237026',
  ],
  'your-married-life': [
    '36813224',
    '27086303',
    '27176133',
  ],
  'love-romantic-opportunities': [
    '5263706',
    '9961398',
  ],
  'understanding-relationship-patterns': [
    '36813446',
  ],
  'reconciliation-unfinished-love': [
    '5087593',
  ],
  'marriage-challenges-second-chances': [
    '6642911',
    '4101139',
    '6542503',
    '6643024',
    '36812988',
    '6669881',
    '6669879',
  ],
  'life-after-marriage': [
    '8111861',
  ],
  'marriage-compatibility': [
    '4629906',
    '4924894',
    '4629905',
  ],
  'commitment-wedding-timing': [
    '6408285',
    '5184431',
    '34187156',
  ],
  'parenthood-family-expansion': [
    '6056871',
    '21050251',
    '6849279',
    '9845941',
    '36224580',
  ],
  'understanding-your-child-parenting-journey': [
    '4127351',
    '9345612',
    '9127073',
    '4815076',
  ],
  'ideal-career-professional-calling': [
    '8828457',
  ],
  'career-growth-next-breakthrough': [
    '906160',
    '8936769',
  ],
  'should-i-change-my-job': [
    '11911820',
    '7223010',
    '7643730',
  ],
  'why-is-my-career-stuck': [
    '4226215',
    '9063397',
    '36713433',
    '9063392',
    '8086363',
  ],
  'job-vs-business-entrepreneurial-potential': [
    '36714221',
    '136351',
  ],
  'launching-growing-your-business': [
    '39205124',
    '36765665',
    '39205067',
  ],
  'leadership-recognition-professional-status': [
    '5717314',
    '5717557',
    '5717067',
  ],
  'career-life-arc': [
    '15352928',
    '39555932',
  ],
};

const INSTANT_CLARITY_CURATED_BY_TITLE: Readonly<Record<string, readonly string[]>> = {
  'marriage prospects & timing': INSTANT_CLARITY_CURATED_PHOTO_IDS['marriage-prospects-timing'],
  'meet your future spouse': INSTANT_CLARITY_CURATED_PHOTO_IDS['meet-your-future-spouse'],
  'your married life': INSTANT_CLARITY_CURATED_PHOTO_IDS['your-married-life'],
  'love & romantic opportunities': INSTANT_CLARITY_CURATED_PHOTO_IDS['love-romantic-opportunities'],
  'understanding your relationship patterns':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['understanding-relationship-patterns'],
  'reconciliation & unfinished love':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['reconciliation-unfinished-love'],
  'marriage challenges & second chances':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['marriage-challenges-second-chances'],
  'life after marriage': INSTANT_CLARITY_CURATED_PHOTO_IDS['life-after-marriage'],
  'marriage compatibility': INSTANT_CLARITY_CURATED_PHOTO_IDS['marriage-compatibility'],
  'commitment & wedding timing': INSTANT_CLARITY_CURATED_PHOTO_IDS['commitment-wedding-timing'],
  'parenthood & family expansion': INSTANT_CLARITY_CURATED_PHOTO_IDS['parenthood-family-expansion'],
  'understanding your child & parenting journey':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['understanding-your-child-parenting-journey'],
  'your ideal career & professional calling':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['ideal-career-professional-calling'],
  'career growth & your next breakthrough':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['career-growth-next-breakthrough'],
  'should i change my job?': INSTANT_CLARITY_CURATED_PHOTO_IDS['should-i-change-my-job'],
  'why is my career stuck?': INSTANT_CLARITY_CURATED_PHOTO_IDS['why-is-my-career-stuck'],
  'job vs business — your entrepreneurial potential':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['job-vs-business-entrepreneurial-potential'],
  'launching & growing your business':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['launching-growing-your-business'],
  'leadership, recognition & professional status':
    INSTANT_CLARITY_CURATED_PHOTO_IDS['leadership-recognition-professional-status'],
  'your career life arc': INSTANT_CLARITY_CURATED_PHOTO_IDS['career-life-arc'],
};

function getCuratedPhotoPool(pkg: InstantClarityProductDTO): readonly string[] {
  const bySlug = pkg.slug ? INSTANT_CLARITY_CURATED_PHOTO_IDS[pkg.slug] : undefined;
  if (bySlug) return bySlug;
  const normalizedName = (pkg.name || '').trim().toLowerCase();
  return INSTANT_CLARITY_CURATED_BY_TITLE[normalizedName] || [];
}

// Lazy-mount the existing UniversalConsultationForm only when user opens a package or custom mode
const LazyUniversalConsultationForm = lazy(
  () => import('../../instantClarity/UniversalConsultationForm')
);

export interface HomeInstantClaritySectionProps {
  isPreviewMode: boolean;
  profileId?: string | null;
  onCatalogLoaded?: (catalog: InstantClarityCatalogResponse | null) => void;
  externalSelection?: {
    nonce: number;
    product: InstantClarityProductDTO;
  } | null;
}

export const HomeInstantClaritySection: React.FC<HomeInstantClaritySectionProps> = ({
  isPreviewMode,
  profileId,
  onCatalogLoaded,
  externalSelection,
}) => {
  const [catalog, setCatalog] = useState<InstantClarityCatalogResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTopicSlug, setActiveTopicSlug] = useState<string>('all');

  // Panel visibility vs mounted lifecycle:
  // Once opened, `hasMountedForm` stays true so closing/collapsing NEVER cancels
  // an in-flight submission, clears checkout state, or discards an active generation.
  const [panelOpen, setPanelOpen] = useState(false);
  const [hasMountedForm, setHasMountedForm] = useState(false);
  const [activeMode, setActiveMode] = useState<'package' | 'custom'>('package');
  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string | null>(null);
  const [selectedProductSlug, setSelectedProductSlug] = useState<string | null>(null);

  useEffect(() => {
    setPanelOpen(false);
    setSelectedTopicSlug(null);
    setSelectedProductSlug(null);
  }, [profileId]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      setPanelOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [panelOpen]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        let data: InstantClarityCatalogResponse | null = null;
        if (isPreviewMode) {
          const res = await fetch('/api/instant-clarity/preview-samples', {
            signal: controller.signal,
          });
          if (res.ok) {
            data = (await res.json().catch(() => null)) as InstantClarityCatalogResponse | null;
          }
        } else {
          const res = await fetch('/api/instant-clarity/catalog', {
            signal: controller.signal,
          });
          if (res.ok) {
            data = (await res.json().catch(() => null)) as InstantClarityCatalogResponse | null;
          } else {
            const sampleRes = await fetch('/api/instant-clarity/preview-samples', {
              signal: controller.signal,
            });
            if (sampleRes.ok) {
              data = (await sampleRes.json().catch(() => null)) as InstantClarityCatalogResponse | null;
            }
          }
        }
        if (cancelled) return;
        setCatalog(data);
        onCatalogLoaded?.(data);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || cancelled) return;
        setCatalog(null);
        onCatalogLoaded?.(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isPreviewMode, onCatalogLoaded]);

  // Allow Emotional Discovery cards to jump straight into a real package
  useEffect(() => {
    if (!externalSelection?.product) return;
    const pkg = externalSelection.product;
    setActiveMode('package');
    setSelectedTopicSlug(pkg.topicSlug || null);
    setSelectedProductSlug(pkg.slug);
    setHasMountedForm(true);
    setPanelOpen(true);
  }, [externalSelection]);

  const topics = useMemo(() => catalog?.topics || [], [catalog?.topics]);

  const products = useMemo(
    () => (catalog?.products || []).filter((p) => !p.isCustomOrderTemplate),
    [catalog?.products]
  );

  // Fresh random seed per mount/refresh so both card order in "All" and curated photos rotate
  const [refreshSeed] = useState<number>(() => Math.random());

  const randomizedAllProducts = useMemo(() => {
    const copy = [...products];
    let state = Math.floor(refreshSeed * 0xffffffff) || 0x9e3779b9;
    const nextRand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [products, refreshSeed]);

  const filteredProducts = useMemo(() => {
    if (activeTopicSlug === 'all') return randomizedAllProducts;
    return products.filter((p) => p.topicSlug === activeTopicSlug);
  }, [activeTopicSlug, products, randomizedAllProducts]);

  // Randomly select one curated photo per package on each page mount/refresh;
  // packages without curated photos stay blank (null).
  const packageImageMap = useMemo(() => {
    const map: Record<string, string | null> = {};
    for (const pkg of products) {
      const key = pkg.id || pkg.slug;
      const pool = getCuratedPhotoPool(pkg);
      if (pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        map[key] = buildPexelsCardUrl(pool[idx]);
      } else {
        map[key] = pkg.artworkUrl || null;
      }
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, refreshSeed]);

  const supportsCustom = Boolean(
    catalog?.customTemplateAvailable !== false && (catalog?.customPricing || isPreviewMode)
  );

  const handleTogglePackage = useCallback(
    (product: InstantClarityProductDTO) => {
      // Collapse on re-click of active package card
      if (panelOpen && activeMode === 'package' && selectedProductSlug === product.slug) {
        setPanelOpen(false);
        return;
      }
      setActiveMode('package');
      setSelectedTopicSlug(product.topicSlug || null);
      setSelectedProductSlug(product.slug);
      setHasMountedForm(true);
      setPanelOpen(true);
    },
    [activeMode, panelOpen, selectedProductSlug]
  );

  const handleToggleCustom = useCallback(() => {
    if (panelOpen && activeMode === 'custom') {
      setPanelOpen(false);
      return;
    }
    setActiveMode('custom');
    setSelectedTopicSlug(null);
    setSelectedProductSlug(null);
    setHasMountedForm(true);
    setPanelOpen(true);
  }, [activeMode, panelOpen]);

  return (
    <section aria-label="Instant Clarity" className="space-y-3">
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/[0.12] bg-[#15191E] text-[#FAF7F2] shadow-[0_16px_36px_-22px_rgba(21,25,30,0.52)]">
        <img
          src={HOME_CLARITY_BANNER_ART}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-65"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_90%_at_0%_100%,rgba(21,25,30,0.86)_0%,rgba(21,25,30,0.45)_58%,rgba(21,25,30,0.1)_100%)]"
        />
        <div className="relative z-10 p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
          <h2 className="font-sans text-[17px] sm:text-[24px] font-bold tracking-[-0.025em] leading-tight drop-shadow-[0_1px_3px_rgba(21,25,30,0.8)]">
            Instant Clarity
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {supportsCustom && (
              <button
                type="button"
                aria-expanded={panelOpen && activeMode === 'custom'}
                aria-controls={hasMountedForm ? 'home-clarity-form-panel' : undefined}
                onClick={handleToggleCustom}
                className={`${HOME_BUTTON_STYLES.obsidianGlass} h-8 px-3 text-[11.5px] sm:text-[12px]`}
              >
                <PenLine className="h-3 w-3 text-[#C9B48C]" aria-hidden="true" />
                <span>Custom consultation</span>
              </button>
            )}
            <Link
              to="/app/reports"
              className={`${HOME_BUTTON_STYLES.brass} h-8 px-3 text-[11.5px] sm:text-[12px]`}
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              <span>All consultations</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Category pills — single horizontally scrollable row on mobile */}
      {topics.length > 0 && (
        <div
          role="tablist"
          aria-label="Consultation categories"
          className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-1 no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTopicSlug === 'all'}
            onClick={() => setActiveTopicSlug('all')}
            className={`shrink-0 h-8 px-3 text-[11.5px] sm:text-[12px] transition-all duration-200 ease-out ${
              activeTopicSlug === 'all' ? HOME_BUTTON_STYLES.obsidian : HOME_BUTTON_STYLES.ivory
            }`}
          >
            All
          </button>
          {topics.map((topic) => {
            const isSelected = activeTopicSlug === topic.slug;
            return (
              <button
                key={topic.slug}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTopicSlug(topic.slug)}
                className={`shrink-0 h-8 px-3 text-[11.5px] sm:text-[12px] transition-all duration-200 ease-out ${
                  isSelected ? HOME_BUTTON_STYLES.obsidian : HOME_BUTTON_STYLES.ivory
                }`}
              >
                {topic.name}
              </button>
            );
          })}
        </div>
      )}

      {/* 2 columns on mobile, 3 on tablet, 4 on desktop */}
      {loading ? (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] animate-pulse"
            >
              <div className="aspect-[16/10] w-full bg-[#EAE3D7]" />
              <div className="space-y-2.5 px-3 py-2.5 sm:px-3.5 sm:py-3">
                <div className="h-3.5 w-4/5 rounded bg-[#EAE3D7]" />
                <div className="h-3 w-1/3 rounded bg-[#F1ECE2]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div
          key={activeTopicSlug}
          className="grid grid-cols-2 items-stretch gap-2.5 sm:gap-3.5 md:grid-cols-3 lg:grid-cols-4"
        >
          {filteredProducts.map((pkg, idx) => {
            const artUrl = packageImageMap[pkg.id || pkg.slug] ?? null;
            const isSelected =
              panelOpen && activeMode === 'package' && selectedProductSlug === pkg.slug;
            return (
              <div
                key={`${activeTopicSlug}:${pkg.id}`}
                className="min-w-0 flex animate-cc-card-float"
                style={{ animationDelay: `${Math.min(idx * 42, 420)}ms` }}
              >
                <HomeProductPackageCard
                  imageUrl={artUrl}
                  title={pkg.name}
                  priceLabel={formatFixedUsd(pkg.priceCredits)}
                  selected={isSelected}
                  aspectClassName="aspect-[16/10]"
                  ariaExpanded={isSelected}
                  ariaControls={hasMountedForm ? 'home-clarity-form-panel' : undefined}
                  onClick={() => handleTogglePackage(pkg)}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FDFBF7] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] text-[#5C5449]">
            Browse all published consultations and custom written analyses on the Instant Clarity page.
          </p>
          <Link
            to="/app/reports"
            className="min-h-[40px] inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#6A5736] hover:text-[#2D2923] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1"
          >
            <span>Open Instant Clarity</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Lazy-mounted inline UniversalConsultationForm kept alive via CSS `hidden` once opened */}
      {hasMountedForm && (
        <div
          id="home-clarity-form-panel"
          role="region"
          aria-label="Instant Clarity consultation form"
          className={
            panelOpen
              ? 'rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-[0_20px_48px_-24px_rgba(21,25,30,0.3)] overflow-hidden'
              : 'hidden'
          }
        >
          <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-[#3D3830]/10 bg-gradient-to-b from-[#F8F4EC] to-[#F1ECE2] px-3.5 py-2.5 sm:px-5">
            <span className="min-w-0 truncate text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              {activeMode === 'custom'
                ? 'Custom Consultation Form'
                : 'Consultation Package Form'}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/app/reports"
                className="min-h-[32px] sm:h-7 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] rounded-lg px-1"
              >
                <span>All consultations</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label="Collapse consultation form (your draft and any active submission stay safe)"
                className={HOME_BUTTON_STYLES.iconCircle}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3.5 sm:p-5">
            <Suspense
              fallback={
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#5C5449]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" aria-hidden="true" />
                  <span>Opening consultation form…</span>
                </div>
              }
            >
              <LazyUniversalConsultationForm
                key={`${activeMode}:${selectedProductSlug || 'none'}`}
                activeMode={activeMode}
                onModeChange={setActiveMode}
                initialTopicSlug={selectedTopicSlug}
                initialProductSlug={selectedProductSlug}
                embedded
                previewMode={isPreviewMode}
                fallbackToPreviewSamples={isPreviewMode}
                catalogOverride={catalog}
              />
            </Suspense>
          </div>
        </div>
      )}
    </section>
  );
};

export default HomeInstantClaritySection;
