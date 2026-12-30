import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, FileText, LayoutGrid, MessageSquare, X } from 'lucide-react';
import type { PublicCompanionCard } from '../chatTypes';
import type { ExperienceEntry } from '../../../lib/experienceDirectory';
import type { InstantClarityProductDTO } from '../../instantClarity/types';
import {
  HOME_EMOTIONAL_ENTRIES,
  type HomeEmotionalEntryConfig,
} from './homeConfig';
import { resolveTraditionGuides } from './HomeCouncilQuickAsk';
import { HOME_BUTTON_STYLES, HomeOverlayTile, HomeSectionHeading } from './HomeVisualPrimitives';

export interface HomeEmotionalDiscoverySectionProps {
  companions: readonly PublicCompanionCard[];
  chatEntries: readonly ExperienceEntry[];
  appEntries: readonly ExperienceEntry[];
  clarityProducts: readonly InstantClarityProductDTO[];
  profileId?: string | null;
  onSelectClarityPackage?: (product: InstantClarityProductDTO) => void;
}

export const HomeEmotionalDiscoverySection: React.FC<HomeEmotionalDiscoverySectionProps> = ({
  companions,
  chatEntries,
  appEntries,
  clarityProducts,
  profileId,
  onSelectClarityPackage,
}) => {
  const [activeId, setActiveId] = useState<HomeEmotionalEntryConfig['id'] | null>(null);
  const [renderedId, setRenderedId] = useState<HomeEmotionalEntryConfig['id'] | null>(null);

  useEffect(() => {
    setActiveId(null);
  }, [profileId]);

  useEffect(() => {
    if (activeId) {
      setRenderedId(activeId);
      return;
    }
    const timer = window.setTimeout(() => {
      setRenderedId(null);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [activeId]);

  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="menu"], [role="listbox"], [role="dialog"]')) return;
      setActiveId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId]);

  const traditionGuides = useMemo(
    () => resolveTraditionGuides(companions, chatEntries),
    [companions, chatEntries]
  );

  const displayEntryId = activeId ?? renderedId;
  const activeEntry = useMemo(
    () => HOME_EMOTIONAL_ENTRIES.find((item) => item.id === displayEntryId) || null,
    [displayEntryId]
  );

  const isPanelOpen = Boolean(activeId && activeEntry);

  const curated = useMemo(() => {
    if (!activeEntry) return null;

    // 1. Real published Guide(s)
    const guides = activeEntry.preferredGuideTraditions
      .map((tId) => traditionGuides.find((g) => g.config.id === tId))
      .filter((g): g is NonNullable<typeof g> => Boolean(g && g.available));

    // 2. Real existing Apps matched deterministically from useWorkspaceDirectory
    const apps = appEntries
      .filter((entry) => {
        const hay = `${entry.title} ${entry.subtitle || ''} ${entry.id}`.toLowerCase();
        return activeEntry.appKeywords.some((kw) => hay.includes(kw));
      })
      .slice(0, 3);

    // 3. Optional real Instant Clarity package(s) — balanced alongside free items
    const packages = clarityProducts
      .filter((p) => !p.isCustomOrderTemplate)
      .filter((p) => {
        const hay = `${p.name} ${p.topicSlug || ''} ${p.topicName || ''} ${
          p.shortDescription || ''
        }`.toLowerCase();
        return activeEntry.clarityKeywords.some((kw) => hay.includes(kw));
      })
      .slice(0, 2);

    return { guides, apps, exploreLinks: activeEntry.exploreLinks, packages };
  }, [activeEntry, appEntries, clarityProducts, traditionGuides]);

  const buildGuideHref = (guide: ReturnType<typeof resolveTraditionGuides>[number]) => {
    const qs = new URLSearchParams();
    qs.set('new', '1');
    if (profileId) qs.set('profileId', profileId);
    if (guide.kind === 'companion') {
      qs.set('pillar', 'companion');
      qs.set('companion', guide.slug);
    } else {
      qs.set('pillar', 'council');
      qs.set('expert', guide.slug);
      if (guide.config.system) qs.set('system', guide.config.system);
    }
    return `/app/chat?${qs.toString()}`;
  };

  return (
    <section aria-label="What's on your mind?" className="space-y-2.5">
      <HomeSectionHeading title="What's on your mind?" />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        {HOME_EMOTIONAL_ENTRIES.map((entry) => {
          const isActive = activeId === entry.id;
          return (
            <HomeOverlayTile
              key={entry.id}
              imageUrl={entry.imageUrl}
              title={entry.title}
              ariaExpanded={isActive}
              ariaControls={isActive ? 'home-emotional-panel' : undefined}
              onClick={() => setActiveId((prev) => (prev === entry.id ? null : entry.id))}
              aspectClassName="aspect-[4/3] sm:aspect-[16/10]"
              className={isActive ? 'ring-2 ring-[#B8965A] border-[#B8965A]' : ''}
            />
          );
        })}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          isPanelOpen
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isPanelOpen}
        {...(!isPanelOpen ? { inert: true as unknown as boolean } : {})}
      >
        <div className="overflow-hidden min-h-0">
          {activeEntry && curated && (
            <div
              id="home-emotional-panel"
              role="region"
              aria-label={`Suggestions for ${activeEntry.title}`}
              className={`rounded-2xl sm:rounded-3xl border border-[#3D3830]/14 bg-[#FDFBF7] p-3.5 sm:p-5 space-y-3.5 shadow-[0_14px_32px_-22px_rgba(21,25,30,0.24)] transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isPanelOpen ? 'translate-y-0' : '-translate-y-2'
              }`}
            >
              <div className="flex flex-nowrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                <h3 className="font-sans text-[15px] sm:text-[18px] font-bold tracking-[-0.02em] text-[#2D2923] min-w-0 truncate">
                  {activeEntry.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveId(null)}
                  aria-label={`Close ${activeEntry.title} suggestions`}
                  className={HOME_BUTTON_STYLES.iconCircle}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Free / Exploratory Deep Links */}
                <div className="space-y-2.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Explore your chart &amp; timing</span>
                  </p>
                  <div className="space-y-2">
                    {curated.exploreLinks.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        className="group flex items-center justify-between gap-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 hover:border-[#B8965A]/55 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[#2D2923] truncate">
                            {link.label}
                          </p>
                          <p className="text-[11.5px] text-[#6B6256] truncate">{link.subtitle}</p>
                        </div>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[#8B8275] group-hover:text-[#2D2923] shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Guides & Interactive Apps */}
                <div className="space-y-2.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Guides &amp; Apps</span>
                  </p>
                  <div className="space-y-2">
                    {curated.guides.map((guide) => (
                      <Link
                        key={guide.config.id}
                        to={buildGuideHref(guide)}
                        className="group flex items-center gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2.5 hover:border-[#B8965A]/55 transition-colors"
                      >
                        <img
                          src={guide.avatarUrl}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-full object-cover object-top shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13.5px] font-semibold text-[#2D2923] truncate">
                            {guide.displayName}
                          </p>
                          <p className="text-[11.5px] text-[#6B6256] truncate">
                            {guide.config.shortLabel} Guide
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-[#8B8275] shrink-0" aria-hidden="true" />
                      </Link>
                    ))}
                    {curated.apps.map((app) => (
                      <Link
                        key={app.id}
                        to={app.destination}
                        className="group flex items-center justify-between gap-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 hover:border-[#B8965A]/55 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <LayoutGrid className="h-4 w-4 text-[#8B7355] shrink-0" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#2D2923] truncate">
                              {app.title}
                            </p>
                            {app.subtitle && (
                              <p className="text-[11.5px] text-[#6B6256] truncate">
                                {app.subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-[#8B8275] shrink-0" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Optional Written Consultation (balanced, never pushy) */}
                {curated.packages.length > 0 && (
                  <div className="space-y-2.5">
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Optional deep reading</span>
                    </p>
                    <div className="space-y-2">
                      {curated.packages.map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => onSelectClarityPackage?.(pkg)}
                          className="w-full text-left group flex items-center justify-between gap-2 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3.5 py-2.5 hover:border-[#B8965A]/55 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#2D2923] truncate">
                              {pkg.name}
                            </p>
                            <p className="text-[11.5px] text-[#6B6256] line-clamp-1">
                              {pkg.shortDescription || pkg.customerQuestion}
                            </p>
                          </div>
                          <ArrowRight
                            className="h-3.5 w-3.5 text-[#8B8275] group-hover:text-[#2D2923] shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HomeEmotionalDiscoverySection;
