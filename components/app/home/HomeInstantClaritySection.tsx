import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FileText, Loader2, PenLine, X } from 'lucide-react';
import type {
  InstantClarityCatalogResponse,
  InstantClarityProductDTO,
} from '../../instantClarity/types';
import { getDossierCoverArtwork } from '../reports/dossierArtwork';
import { formatFixedUsd } from '../../../lib/currency';
import { HOME_CLARITY_BANNER_ART } from './homeConfig';
import { HomeOverlayTile, HomeSectionHeading } from './HomeVisualPrimitives';

// Lazy-mount the existing UniversalConsultationForm only when user opens a package or custom mode
const LazyUniversalConsultationForm = lazy(
  () => import('../../instantClarity/UniversalConsultationForm')
);

export interface HomeInstantClaritySectionProps {
  isPreviewMode: boolean;
  onCatalogLoaded?: (catalog: InstantClarityCatalogResponse | null) => void;
  externalSelection?: {
    nonce: number;
    product: InstantClarityProductDTO;
  } | null;
}

export const HomeInstantClaritySection: React.FC<HomeInstantClaritySectionProps> = ({
  isPreviewMode,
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
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        let data: InstantClarityCatalogResponse | null = null;
        if (isPreviewMode) {
          const res = await fetch('/api/instant-clarity/preview-samples');
          if (res.ok) {
            data = (await res.json().catch(() => null)) as InstantClarityCatalogResponse | null;
          }
        } else {
          const res = await fetch('/api/instant-clarity/catalog');
          if (res.ok) {
            data = (await res.json().catch(() => null)) as InstantClarityCatalogResponse | null;
          } else {
            const sampleRes = await fetch('/api/instant-clarity/preview-samples');
            if (sampleRes.ok) {
              data = (await sampleRes.json().catch(() => null)) as InstantClarityCatalogResponse | null;
            }
          }
        }
        if (cancelled) return;
        setCatalog(data);
        onCatalogLoaded?.(data);
      } catch {
        if (!cancelled) {
          setCatalog(null);
          onCatalogLoaded?.(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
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
    <section aria-label="Instant Clarity" className="space-y-4">
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.12] bg-[#15191E] text-[#FAF7F2] shadow-[0_20px_48px_-24px_rgba(21,25,30,0.58)]">
        <img
          src={HOME_CLARITY_BANNER_ART}
          alt=""
          aria-hidden="true"
          loading="lazy"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#15191E]/95 via-[#15191E]/78 to-[#15191E]/38"
        />
        <div className="relative z-10 p-5 sm:p-7 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C9B48C]">
              Instant Clarity · Written Consultations
            </p>
            <h2 className="font-cc-display text-2xl sm:text-3xl font-medium tracking-[-0.02em] leading-tight">
              Focused dossiers when a question deserves quiet depth.
            </h2>
            <p className="text-[13.5px] sm:text-[14px] text-[#E7E0D5]/88 leading-relaxed">
              Select a published package below to open the consultation form inline, or browse the full archive.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {supportsCustom && (
              <button
                type="button"
                aria-expanded={panelOpen && activeMode === 'custom'}
                onClick={handleToggleCustom}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/[0.10] px-4 py-2 text-[12.5px] font-semibold text-[#FAF7F2] hover:bg-white/[0.18] transition-colors cursor-pointer whitespace-nowrap"
              >
                <PenLine className="h-3.5 w-3.5 text-[#C9B48C]" aria-hidden="true" />
                <span>Custom consultation</span>
              </button>
            )}
            <Link
              to="/app/reports"
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#B8965A] px-4 py-2 text-[12.5px] font-semibold text-[#15191E] hover:bg-[#C9A86C] transition-colors whitespace-nowrap"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>All consultations</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Category pills — single horizontally scrollable row on mobile */}
      {topics.length > 0 && (
        <div
          role="tablist"
          aria-label="Consultation categories"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTopicSlug === 'all'}
            onClick={() => setActiveTopicSlug('all')}
            className={`shrink-0 min-h-[36px] rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTopicSlug === 'all'
                ? 'border-[#1B2129] bg-[#1B2129] text-[#FAF7F2]'
                : 'border-[#3D3830]/16 bg-[#FDFBF7] text-[#4A453D] hover:bg-[#F4EFE6]'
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
                className={`shrink-0 min-h-[36px] rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'border-[#1B2129] bg-[#1B2129] text-[#FAF7F2]'
                    : 'border-[#3D3830]/16 bg-[#FDFBF7] text-[#4A453D] hover:bg-[#F4EFE6]'
                }`}
              >
                {topic.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Horizontal strip of landscape package cards */}
      {loading ? (
        <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="shrink-0 w-[264px] aspect-[16/10] rounded-2xl bg-[#EAE3D7] animate-pulse"
            />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x no-scrollbar">
          {filteredProducts.map((pkg) => {
            const art = pkg.artworkUrl
              ? { url: pkg.artworkUrl }
              : getDossierCoverArtwork({
                  category: pkg.topicName || pkg.topicSlug || 'general',
                  reportName: pkg.name,
                  seed: pkg.id,
                });
            const isSelected =
              panelOpen && activeMode === 'package' && selectedProductSlug === pkg.slug;
            return (
              <div key={pkg.id} className="snap-start shrink-0 w-[256px] sm:w-[276px]">
                <HomeOverlayTile
                  imageUrl={art.url}
                  eyebrow={`${pkg.topicName || 'Dossier'} · ${formatFixedUsd(pkg.priceCredits)}`}
                  title={pkg.name}
                  subtitle={pkg.shortDescription || pkg.customerQuestion}
                  aspectClassName="aspect-[16/10]"
                  ariaExpanded={isSelected}
                  onClick={() => handleTogglePackage(pkg)}
                  className={isSelected ? 'ring-2 ring-[#B8965A] border-[#B8965A]' : ''}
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
            className="min-h-[36px] inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#6A5736] hover:text-[#2D2923]"
          >
            <span>Open Instant Clarity</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Lazy-mounted inline UniversalConsultationForm kept alive via CSS `hidden` once opened */}
      {hasMountedForm && (
        <div
          role="region"
          aria-label="Instant Clarity consultation form"
          className={
            panelOpen
              ? 'rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] shadow-[0_20px_48px_-24px_rgba(21,25,30,0.3)] overflow-hidden'
              : 'hidden'
          }
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#3D3830]/10 bg-[#F4EFE6]/70 px-4 py-3 sm:px-5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
              {activeMode === 'custom'
                ? 'Custom Consultation Form'
                : 'Consultation Package Form'}
            </span>
            <div className="flex items-center gap-2">
              <Link
                to="/app/reports"
                className="min-h-[34px] inline-flex items-center gap-1 text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] whitespace-nowrap"
              >
                <span>All consultations</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                aria-label="Collapse consultation form (your draft and any active submission stay safe)"
                className="h-8 w-8 inline-flex items-center justify-center rounded-full border border-[#3D3830]/16 bg-[#FAF7F2] text-[#5C5449] hover:text-[#2D2923] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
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
