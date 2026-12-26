import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import {
  DEMO_POSTMESSAGE_SOURCE,
  DEMO_QUICK_JUMP_TABS,
  type DemoQuickJumpTabId,
  buildFullScreenDemoHref,
  isAllowedDemoRoute,
  isDemoRouteChangedMessage,
  matchQuickJumpTabForPath,
} from '../../lib/demoMode';

const TAB_ICONS: Record<
  DemoQuickJumpTabId,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = {
  overview: LayoutDashboard,
  chat: MessageSquare,
  consultations: FileText,
  life: Sparkles,
  time: Clock,
  intelligence: Compass,
};

const INITIAL_DEMO_ROUTE = '/app/home';
const INITIAL_IFRAME_SRC = `${INITIAL_DEMO_ROUTE}?demo=1&embed=1`;

export const InteractiveDashboardSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const pendingRouteRef = useRef<string | null>(null);

  const [shouldLoadIframe, setShouldLoadIframe] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeSrc, setIframeSrc] = useState<string>(INITIAL_IFRAME_SRC);
  const [activeRoute, setActiveRoute] = useState<string>(INITIAL_DEMO_ROUTE);

  // Preload iframe automatically shortly before the section enters the viewport (desktop + mobile)
  useEffect(() => {
    if (shouldLoadIframe) return;
    const el = sectionRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadIframe(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadIframe(true);
          observer.disconnect();
        }
      },
      { rootMargin: '600px 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoadIframe]);

  // Synchronise active route & quick-jump pills with navigation inside the iframe
  useEffect(() => {
    if (!shouldLoadIframe) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (!isDemoRouteChangedMessage(event.data)) return;
      if (isAllowedDemoRoute(event.data.route)) {
        setActiveRoute(event.data.route);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [shouldLoadIframe]);

  const sendNavigateToIframe = (route: string) => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !isAllowedDemoRoute(route)) return;
    try {
      win.postMessage(
        {
          source: DEMO_POSTMESSAGE_SOURCE,
          type: 'navigate',
          route,
        },
        window.location.origin
      );
    } catch {
      // Ignore postMessage failures
    }
  };

  const handleQuickJump = (route: string) => {
    if (!isAllowedDemoRoute(route)) return;
    setActiveRoute(route);

    if (!shouldLoadIframe) {
      setIframeSrc(`${route}?demo=1&embed=1`);
      setShouldLoadIframe(true);
      return;
    }

    if (!iframeLoaded) {
      pendingRouteRef.current = route;
      return;
    }

    sendNavigateToIframe(route);
  };

  const handleIframeLoad = () => {
    setIframeLoaded(true);
    if (pendingRouteRef.current) {
      const target = pendingRouteRef.current;
      pendingRouteRef.current = null;
      sendNavigateToIframe(target);
    }
  };

  const activeTabId = matchQuickJumpTabForPath(activeRoute);
  const fullScreenHref = buildFullScreenDemoHref(activeRoute);

  return (
    <section
      ref={sectionRef}
      id="interactive-experience"
      aria-label="Interactive CosmicCouncil dashboard demonstration"
      className="relative bg-[#FAF7F2] border-t border-[#3D3830]/10 pt-14 pb-12 sm:pt-16 sm:pb-16 lg:pt-20 lg:pb-20"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-6 sm:space-y-8">
        {/* Editorial Introduction */}
        <div className="mx-auto max-w-3xl text-center space-y-3">
          <p className="text-xs sm:text-[13px] font-medium uppercase tracking-[0.14em] text-[#8B7355]">
            THE COSMICCOUNCIL EXPERIENCE
          </p>
          <h2
            className="font-['Plus_Jakarta_Sans',sans-serif] text-[1.75rem] sm:text-[2.25rem] lg:text-[2.6rem] font-semibold tracking-[-0.025em] leading-[1.12] text-[#3D3830]"
            style={{ textWrap: 'balance' }}
          >
            Don&apos;t just take our word for it.
          </h2>
          <p className="mx-auto max-w-2xl text-[15px] sm:text-[16.5px] leading-[1.62] text-[#5C5449]">
            Explore CosmicCouncil for yourself. Discover the depth of our intelligence through a
            fully interactive sample profile.
          </p>
        </div>

        {/* UNIFIED LIVE DEMO (Desktop + Mobile) */}
        <div className="space-y-4">
          {/* Quick-Jump Controls: 2-column grid on mobile, single row on desktop */}
          <div className="flex items-center justify-center">
            <div
              role="tablist"
              aria-label="Jump to a module inside the live CosmicCouncil sample dashboard"
              className="grid w-full sm:w-auto sm:inline-flex sm:flex-wrap sm:justify-center grid-cols-2 items-stretch gap-1 rounded-2xl border border-[#3D3830]/12 bg-[#F1ECE3] p-1 shadow-[0_8px_24px_-18px_rgba(61,56,48,0.22)]"
            >
              {DEMO_QUICK_JUMP_TABS.map((tab) => {
                const Icon = TAB_ICONS[tab.id];
                const isActive = activeTabId === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleQuickJump(tab.route)}
                    className={`min-h-[42px] min-w-0 inline-flex items-center justify-center gap-2 rounded-xl px-3 sm:px-4 py-2 text-[13px] sm:text-[13.5px] font-semibold leading-tight transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] ${
                      isActive
                        ? 'bg-[#4A433A] text-[#FAF7F2] shadow-[0_6px_16px_-10px_rgba(61,56,48,0.42)]'
                        : 'text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]/80'
                    }`}
                  >
                    <Icon
                      aria-hidden={true}
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-[#E0C082]' : 'text-[#8B7355]'
                      }`}
                    />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dimensional Window Frame (modest side gutters preserved for page scrolling) */}
          <div className="mx-auto max-w-[1360px] rounded-[20px] sm:rounded-[24px] border border-[#3D3830]/15 bg-[#FDFBF7] shadow-[0_24px_64px_-32px_rgba(61,56,48,0.28),0_1px_0_rgba(255,255,255,0.85)_inset] overflow-hidden">
            {/* Responsive fixed-height iframe stage to avoid layout shift */}
            <div className="relative h-[620px] sm:h-[700px] md:h-[740px] lg:h-[780px] xl:h-[800px] w-full bg-[#FAF7F2]">
              {/* Lightweight loading facade — fades out smoothly once the real app loads */}
              <div
                aria-hidden={iframeLoaded}
                className={`absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[#FAF7F2] px-6 text-center transition-opacity duration-300 ${
                  iframeLoaded ? 'pointer-events-none opacity-0' : 'opacity-100'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B8965A]/30 bg-[#F7F1E5]">
                  <Compass className="h-5 w-5 text-[#8B7355] animate-pulse" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <p className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-semibold text-[#3D3830]">
                    Preparing interactive sample workspace
                  </p>
                  <p className="text-xs leading-relaxed text-[#6E665B]">
                    Loading the live CosmicCouncil interface with Aman Mehta&apos;s sample birth
                    chart — no sign-in required.
                  </p>
                </div>
                <div className="w-full max-w-lg pt-2 grid grid-cols-3 gap-3 opacity-70">
                  <div className="h-16 rounded-2xl bg-[#EFEAE0] animate-pulse" />
                  <div className="h-16 rounded-2xl bg-[#EFEAE0] animate-pulse" />
                  <div className="h-16 rounded-2xl bg-[#EFEAE0] animate-pulse" />
                </div>
              </div>

              {shouldLoadIframe && (
                <iframe
                  ref={iframeRef}
                  src={iframeSrc}
                  title="CosmicCouncil interactive sample dashboard"
                  onLoad={handleIframeLoad}
                  className="block h-full w-full border-0 bg-[#FAF7F2]"
                />
              )}
            </div>

            {/* Subtle Utility Footer Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#3D3830]/10 bg-[#F6F1E8] px-4 sm:px-5 py-3">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#5C5449]">
                <span
                  className="h-2 w-2 rounded-full bg-[#B8965A] shrink-0"
                  aria-hidden={true}
                />
                <span>Exploring a sample birth chart · Aman Mehta</span>
              </div>

              <Link
                to={fullScreenHref}
                className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:text-[#7A5D33] transition-colors whitespace-nowrap"
              >
                <span>Open full screen</span>
                <ExternalLink
                  className="h-3.5 w-3.5 text-[#8B7355] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden={true}
                />
              </Link>
            </div>
          </div>
        </div>

        {/* Conversion Band */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5 pt-2 text-center sm:text-left">
          <p className="text-sm sm:text-[15px] italic text-[#6E665B]">
            Imagine what your own chart could reveal.
          </p>
          <Link
            to="/app/login"
            className="group inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-full bg-[#4A453D] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] shadow-[0_10px_24px_-12px_rgba(61,56,48,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#38342E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8965A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF7F2] whitespace-nowrap"
          >
            <span>Explore your own birth chart</span>
            <ArrowRight
              className="h-4 w-4 text-[#E0C082] transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden={true}
            />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default InteractiveDashboardSection;
