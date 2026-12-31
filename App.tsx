import React, { useEffect, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { Category, Currency, Product } from './types';
import MetaTags from './components/MetaTags';
import type { SanityArticleItem } from './lib/sanity';
const AppRoutes = React.lazy(() => import('./components/app/AppRoutes'));
import FlagshipHomePage from './components/landing/FlagshipHomePage';
import HomeLandingPage from './components/landing/HomeLandingPage';
import Home22CopyLandingPage from './components/Home22CopyLandingPage';
import ImmersiveCelestialHero from './components/landing/ImmersiveCelestialHero';
import TypographyWorkspacePage from './components/TypographyWorkspacePage';
import BannerStyleTestPage from './components/landing/BannerStyleTestPage';
import CardDesignWorkshopPage from './components/app/lifePortrait/CardDesignWorkshopPage';
import {
  applyBrandTypographyConfigToDocument,
  getActiveBrandTypography,
} from './lib/typographyPresets';
// Archived landing pages (Home22/Home23 disabled; Home33 live at /home33 for comparison):
// import Home22Archived from './components/archive/Home22Archived';
// import Home23Archived from './components/archive/Home23Archived';
import Home33Archived from './components/archive/Home33Archived';
import BlogPage from './components/BlogPage';
import ComingSoonPage from './components/ComingSoonPage';
import PrivacyPage from './components/PrivacyPage';
import TermsPage from './components/TermsPage';

const NavigateToBlogSlug: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  return <Navigate to={slug ? `/blog/${slug}` : '/blog'} replace />;
};

// Temporary private-preview password gate toggle (set to true to re-enable ComingSoonPage).
const COMING_SOON_GATE_ENABLED = false;

const App: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [siteUnlocked, setSiteUnlocked] = useState<boolean>(() => {
    if (!COMING_SOON_GATE_ENABLED) return true;
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('cc_coming_soon_unlocked') === 'true';
    } catch {
      return false;
    }
  });

  const handleUnlockSite = () => {
    try {
      localStorage.setItem('cc_coming_soon_unlocked', 'true');
    } catch {
      // Ignore storage errors
    }
    setSiteUnlocked(true);
  };

  const [currency, setCurrency] = useState<Currency>(() => {
    const saved = localStorage.getItem('cc_currency');
    return (saved as Currency) || Currency.INR;
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('cc_favorites');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeCategory, setActiveCategory] = useState<Category>(Category.TOP);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [sanityPosts, setSanityPosts] = useState<SanityArticleItem[]>([]);
  const [sanityLoaded, setSanityLoaded] = useState(false);
  const blogFetchedRef = React.useRef(false);

  useEffect(() => {
    applyBrandTypographyConfigToDocument(getActiveBrandTypography());
  }, []);

  useEffect(() => {
    if (!siteUnlocked) return;
    const isBlogRoute =
      location.pathname === '/blog' || location.pathname.startsWith('/blog/');
    if (!isBlogRoute || blogFetchedRef.current) return;

    blogFetchedRef.current = true;
    let cancelled = false;
    fetch('/api/blog/posts')
      .then((res) => (res.ok ? res.json() : { posts: [] }))
      .then((json: { posts?: SanityArticleItem[] }) => {
        if (!cancelled && Array.isArray(json.posts)) {
          setSanityPosts(json.posts);
        }
      })
      .catch(() => {
        blogFetchedRef.current = false;
      })
      .finally(() => {
        if (!cancelled) setSanityLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [siteUnlocked, location.pathname]);

  useEffect(() => {
    localStorage.setItem('cc_currency', currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem('cc_favorites', JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  if (!location.pathname.startsWith('/app')) {
    const hasOAuthHash =
      location.hash.includes('access_token=') ||
      location.hash.includes('refresh_token=') ||
      location.hash.includes('error_description=');
    const searchObj = new URLSearchParams(location.search);
    const hasAuthCode = searchObj.has('code') || searchObj.has('error_description');

    if (hasOAuthHash || hasAuthCode) {
      const hasError =
        location.hash.includes('error=') ||
        location.hash.includes('error_description=') ||
        searchObj.has('error') ||
        searchObj.has('error_description');
      const target = hasError ? '/app/login' : '/app/home';
      return <Navigate to={`${target}${location.search}${location.hash}`} replace />;
    }
  }

  if (location.pathname === '/font-lab' || location.pathname === '/typography-workspace') {
    return <TypographyWorkspacePage />;
  }

  if (location.pathname === '/banner-test') {
    return <BannerStyleTestPage />;
  }

  if (location.pathname === '/card-workshop') {
    return <CardDesignWorkshopPage />;
  }

  if (COMING_SOON_GATE_ENABLED && !siteUnlocked) {
    return <ComingSoonPage onUnlock={handleUnlockSite} />;
  }

  if (location.pathname.startsWith('/app')) {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center gap-1.5 px-6 text-center font-sans">
            <p className="font-cc-display text-2xl font-semibold tracking-[-0.02em] text-[#3D3830]">
              Loading Cosmic Council...
            </p>
            <p className="text-xs text-[#8B8275]">Your personal AI astrologer</p>
          </div>
        }
      >
        <Routes>
          <Route path="/app/*" element={<AppRoutes />} />
        </Routes>
      </React.Suspense>
    );
  }

  const scrollToLandingSection = (id: string) => {
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 250);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectProduct = (_product: Product) => {
    navigate('/app/login');
  };

  const homeMetaTags = (
    <MetaTags
      title="CosmicCouncil - Your personal AI astrologer"
      description="Get highly accurate, multi-system cross-verified Vedic astrology consultations. Rely on precise chart predictions combining Parashari, Jaimini, KP, and Nadi methodologies."
      canonicalUrl="https://www.cosmiccouncil.pro/"
      schemaData={{
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            '@id': 'https://www.cosmiccouncil.pro/#organization',
            name: 'Cosmic Council PRO',
            url: 'https://www.cosmiccouncil.pro/',
            logo: {
              '@type': 'ImageObject',
              url: 'https://www.cosmiccouncil.pro/logo.png',
              caption: 'Cosmic Council PRO',
            },
          },
          {
            '@type': 'WebSite',
            '@id': 'https://www.cosmiccouncil.pro/#website',
            url: 'https://www.cosmiccouncil.pro/',
            name: 'Cosmic Council PRO',
            publisher: {
              '@id': 'https://www.cosmiccouncil.pro/#organization',
            },
          },
        ],
      }}
    />
  );

  const showImmersiveCelestialHero = false;

  return (
    <Routes>
      <Route
        path="/"
        element={
          <>
            {homeMetaTags}
            {showImmersiveCelestialHero && (
              <ImmersiveCelestialHero transitionTargetColor="#EFE9DF" />
            )}
            <Home22CopyLandingPage
              hideScrollControlsInHero={showImmersiveCelestialHero}
              currency={currency}
              setCurrency={setCurrency}
              favorites={favorites}
              toggleFavorite={toggleFavorite}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              sortBy={sortBy}
              setSortBy={setSortBy}
              showOnlyFavorites={showOnlyFavorites}
              setShowOnlyFavorites={setShowOnlyFavorites}
              sanityPosts={sanityPosts}
              onSelectProduct={handleSelectProduct}
              onQuickOrder={() => scrollToLandingSection('shop-section')}
              onWhyUs={() => scrollToLandingSection('methodology-section')}
              onContact={() => scrollToLandingSection('contact-section')}
              onPay={() => navigate('/app/login')}
            />
          </>
        }
      />
      <Route path="/font-lab" element={<TypographyWorkspacePage />} />
      <Route path="/typography-workspace" element={<Navigate to="/font-lab" replace />} />
      {/* Archived comparison route: frozen pre-redesign snapshot */}
      <Route
        path="/home33"
        element={
          <>
            {homeMetaTags}
            <Home33Archived
              currency={currency}
              setCurrency={setCurrency}
              favorites={favorites}
              toggleFavorite={toggleFavorite}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              sortBy={sortBy}
              setSortBy={setSortBy}
              showOnlyFavorites={showOnlyFavorites}
              setShowOnlyFavorites={setShowOnlyFavorites}
              sanityPosts={sanityPosts}
              onSelectProduct={handleSelectProduct}
              onQuickOrder={() => scrollToLandingSection('shop-section')}
              onWhyUs={() => scrollToLandingSection('methodology-section')}
              onContact={() => scrollToLandingSection('contact-section')}
              onPay={() => navigate('/app/login')}
            />
          </>
        }
      />
      <Route path="/home-33" element={<Navigate to="/home33" replace />} />
      {/* Archived & Disabled: Home22 and Home23 redirect cleanly to / (see components/archive/README.md to revive) */}
      <Route path="/home23" element={<Navigate to="/" replace />} />
      <Route path="/home-23" element={<Navigate to="/" replace />} />
      <Route path="/home22" element={<Navigate to="/" replace />} />
      <Route path="/home-22" element={<Navigate to="/" replace />} />
      <Route path="/home-3" element={<Navigate to="/" replace />} />
      <Route path="/home-2" element={<Navigate to="/archive/home-2" replace />} />
      <Route
        path="/archive/home-1"
        element={
          <>
            {homeMetaTags}
            <FlagshipHomePage />
          </>
        }
      />
      <Route
        path="/archive/home-2"
        element={
          <>
            {homeMetaTags}
            <HomeLandingPage />
          </>
        }
      />
      <Route
        path="/blog"
        element={<BlogPage sanityPosts={sanityPosts} sanityLoaded={sanityLoaded} />}
      />
      <Route
        path="/blog/:slug"
        element={<BlogPage sanityPosts={sanityPosts} sanityLoaded={sanityLoaded} />}
      />
      <Route path="/essays" element={<Navigate to="/blog" replace />} />
      <Route path="/essays/:slug" element={<NavigateToBlogSlug />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
