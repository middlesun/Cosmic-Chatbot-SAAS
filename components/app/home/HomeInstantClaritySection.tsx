import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Loader2, PenLine, X } from 'lucide-react';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
} from '../../instantClarity/types';
import { getDossierCoverArtwork } from '../reports/dossierArtwork';
import {
  assignUniqueMediaAssets,
  getMediaAssetUrl,
  type MediaAssetTheme,
} from '../../../lib/mediaAssetLibrary';
import { formatFixedUsd } from '../../../lib/currency';
import { HOME_CLARITY_BANNER_ART } from './homeConfig';
import { HOME_BUTTON_STYLES, HomeProductPackageCard } from './HomeVisualPrimitives';

function inferPackageThemes(pkg: InstantClarityProductDTO): MediaAssetTheme[] {
  const haystack = `${pkg.topicSlug || ''} ${pkg.topicName || ''} ${pkg.slug || ''} ${pkg.name || ''}`.toLowerCase();
  if (/marriage|married|spouse|wedding|love|romance|relationship|partner|union|reconcil/.test(haystack)) {
    return ['twilight', 'moon', 'water', 'warmth', 'dusk', 'marriage', 'love'];
  }
  if (/child|parent|family|home|fertility/.test(haystack)) {
    return ['forest', 'sunbeams', 'mist', 'dawn'];
  }
  if (/wealth|money|finance|prosper|invest|income|abundance/.test(haystack)) {
    return ['wealth', 'sun', 'compass', 'fire', 'canyon'];
  }
  if (/career|leader|business|calling|job|profession|work|promotion|purpose/.test(haystack)) {
    return ['mountain', 'dawn', 'compass', 'sun', 'canyon', 'career'];
  }
  if (/phase|stuck|second|change|transform|turning|eclipse|shadow|karma|transition|timing|time/.test(haystack)) {
    return ['eclipse', 'stars', 'cosmos', 'moon', 'transition', 'time'];
  }
  if (/health|wellbeing|peace|calm|mind|burnout|stress/.test(haystack)) {
    return ['calm', 'mist', 'water', 'forest', 'wellbeing'];
  }
  return ['celestial', 'manuscript', 'wisdom', 'stars', 'sky'];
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

  const filteredProducts = useMemo(() => {
    if (activeTopicSlug === 'all') return products;
    return products.filter((p) => p.topicSlug === activeTopicSlug);
  }, [activeTopicSlug, products]);

  // Assign a unique, mood-matched curated landscape photo to every package card lacking Admin artwork.
  const packageMediaMap = useMemo(() => {
    const entries = products
      .filter((pkg) => !pkg.artworkUrl)
      .map((pkg) => ({
        key: pkg.id || pkg.slug,
        themes: inferPackageThemes(pkg),
      }));
    if (entries.length === 0) return {};
    return assignUniqueMediaAssets(entries, { orientation: 'landscape', usage: 'card' });
  }, [products]);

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
            className={`shrink-0 h-8 px-3 text-[11.5px] sm:text-[12px] ${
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
                className={`shrink-0 h-8 px-3 text-[11.5px] sm:text-[12px] ${
                  isSelected ? HOME_BUTTON_STYLES.obsidian : HOME_BUTTON_STYLES.ivory
                }`}
              >
                {topic.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Responsive grid on desktop, horizontal snap strip on mobile */}
      {loading ? (
        <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto pb-1 no-scrollbar md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:overflow-visible">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="shrink-0 w-[184px] sm:w-[216px] md:w-auto aspect-[4/3] overflow-hidden rounded-2xl border border-[#3D3830]/10 bg-[#EAE3D7] animate-pulse"
            />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="flex gap-2.5 sm:gap-3.5 overflow-x-auto overscroll-x-contain pb-1 snap-x no-scrollbar md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:overflow-visible">
          {filteredProducts.map((pkg) => {
            const mediaAsset = !pkg.artworkUrl ? packageMediaMap[pkg.id || pkg.slug] : undefined;
            const artUrl = pkg.artworkUrl
              ? pkg.artworkUrl
              : mediaAsset
                ? getMediaAssetUrl(mediaAsset, 'card')
                : getDossierCoverArtwork({
                    category: pkg.topicName || pkg.topicSlug || 'general',
                    reportName: pkg.name,
                    seed: pkg.id,
                  }).url;
            const isSelected =
              panelOpen && activeMode === 'package' && selectedProductSlug === pkg.slug;
            return (
              <div key={pkg.id} className="snap-start shrink-0 w-[184px] sm:w-[216px] md:w-auto min-w-0 flex">
                <HomeProductPackageCard
                  imageUrl={artUrl}
                  title={pkg.name}
                  priceLabel={formatFixedUsd(pkg.priceCredits)}
                  selected={isSelected}
                  aspectClassName="aspect-[4/3]"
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
