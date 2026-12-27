import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import {
  DEMO_POSTMESSAGE_SOURCE,
  appendDemoQueryParams,
  isDemoNavigateMessage,
  isRestrictedDemoRoute,
  navigateTopLevelAuth,
} from '../../lib/demoMode';
import AuthPage from './AuthPage';
import AppLayout from './AppLayout';
import AppDashboardHome from './AppDashboardHome';
import NotesPage from './NotesPage';
import FavouritesPage from './FavouritesPage';
import ProfileManager from './ProfileManager';
import ChatWorkspace from './ChatWorkspace';
import AccountCentrePage from './AccountCentrePage';
import InstantClarityPage from '../instantClarity/InstantClarityPage';
import ReportOrderDetail from './ReportOrderDetail';
import StorePage from './StorePage';
import AppsHub from './AppsHub';
import MiniAppRunner from './MiniAppRunner';
import CompanionsPage from './CompanionsPage';
import DiscoverVideosPage from './DiscoverVideosPage';
import DiscoverVideoWatchPage from './DiscoverVideoWatchPage';
import ChartIntelligenceWorkspace from './intelligence/ChartIntelligenceWorkspace';
import ChartInsightsPage from './ChartInsightsPage';
import { ActiveProfileProvider } from './ActiveProfileContext';
import BirthChartPage from './BirthChartPage';
import AboutCosmicCouncilPage from './AboutCosmicCouncilPage';
import LifePortraitPage from './lifePortrait/LifePortraitPage';
import LifePortraitReaderPage from './lifePortrait/LifePortraitReaderPage';
import LifePortraitExplorationPage from './lifePortrait/LifePortraitExplorationPage';
const AdminPanel = React.lazy(() => import('../admin/AdminPanel'));
import TimeTrackerPage from './timetracker/TimeTrackerPage';
import DashaTrackerPage from './dasha/DashaTrackerPage';
import TransitTrackerPage from './transits/TransitTrackerPage';
const YourTimePage = React.lazy(() => import('./yourTime/YourTimePage'));

const DemoBridgeAndGuard: React.FC = () => {
  const { isForcedDemoMode, isEmbeddedDemoMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Notify parent landing frame whenever active route changes inside the embedded demo
  useEffect(() => {
    if (!isEmbeddedDemoMode) return;
    if (typeof window === 'undefined' || !window.parent || window.parent === window) return;
    try {
      window.parent.postMessage(
        {
          source: DEMO_POSTMESSAGE_SOURCE,
          type: 'route-changed',
          route: location.pathname,
        },
        window.location.origin
      );
    } catch {
      // Ignore postMessage failures
    }
  }, [isEmbeddedDemoMode, location.pathname]);

  // Accept strictly validated same-origin navigation requests from parent landing frame
  useEffect(() => {
    if (!isEmbeddedDemoMode) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== window.parent) return;
      if (!isDemoNavigateMessage(event.data)) return;
      const targetWithDemo = appendDemoQueryParams(event.data.route, isEmbeddedDemoMode);
      const targetPath = event.data.route.split('?')[0];
      if (targetPath !== location.pathname) {
        navigate(targetWithDemo);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isEmbeddedDemoMode, location.pathname, navigate]);

  // Break out to top-level window when a visitor clicks any auth, admin, or account/billing link inside demo
  useEffect(() => {
    if (!isForcedDemoMode) return;
    const handleClickCapture = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = anchor.getAttribute('href') || '';
      if (isRestrictedDemoRoute(rawHref)) {
        event.preventDefault();
        event.stopPropagation();
        navigateTopLevelAuth(rawHref.startsWith('/app/login') ? rawHref : '/app/login');
      }
    };
    document.addEventListener('click', handleClickCapture, true);
    return () => document.removeEventListener('click', handleClickCapture, true);
  }, [isForcedDemoMode]);

  return null;
};

const DemoLoginRoute: React.FC = () => {
  const { isForcedDemoMode } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!isForcedDemoMode) return;
    navigateTopLevelAuth(`/app/login${location.search || ''}`);
  }, [isForcedDemoMode, location.search]);

  if (isForcedDemoMode) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center gap-2 px-6 text-center font-sans">
        <p className="font-cc-display text-xl font-semibold text-[#3D3830]">
          Opening sign in...
        </p>
        <p className="text-xs text-[#8B8275]">Taking you to your personal CosmicCouncil account.</p>
      </div>
    );
  }

  return <AuthPage />;
};

const DemoRestrictedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isForcedDemoMode, isEmbeddedDemoMode } = useAuth();
  if (isForcedDemoMode) {
    return <Navigate to={appendDemoQueryParams('/app/home', Boolean(isEmbeddedDemoMode))} replace />;
  }
  return <>{children}</>;
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isLoading, session, isPreviewMode } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center gap-1.5 px-6 text-center font-sans">
        <p className="font-cc-display text-2xl font-semibold tracking-[-0.02em] text-[#3D3830]">
          Loading Cosmic Council...
        </p>
        <p className="text-xs text-[#8B8275]">Your personal AI astrologer</p>
      </div>
    );
  }

  if (!session && !isPreviewMode) {
    return <Navigate to="/app/login" replace />;
  }

  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { appUser, isPreviewMode } = useAuth();
  if (!appUser?.is_admin || isPreviewMode) {
    return <Navigate to="/app/home" replace />;
  }
  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <AuthProvider>
      <DemoBridgeAndGuard />
      <Routes>
        <Route path="login" element={<DemoLoginRoute />} />
        <Route
          element={
            <ProtectedRoute>
              <ActiveProfileProvider>
                <AppLayout />
              </ActiveProfileProvider>
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/home" replace />} />
          <Route path="home" element={<AppDashboardHome />} />
          <Route path="dashboard" element={<Navigate to="/app/home" replace />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="favourites" element={<FavouritesPage />} />
          <Route path="apps" element={<AppsHub />} />
          <Route path="apps/:appSlug" element={<MiniAppRunner />} />
          <Route path="profiles" element={<ProfileManager />} />
          <Route path="birth-charts" element={<Navigate to="/app/profiles" replace />} />
          <Route path="birth-chart" element={<BirthChartPage />} />
          <Route path="about" element={<AboutCosmicCouncilPage />} />
          <Route
            path="life-portrait/explore"
            element={<Navigate to="/app/life-portrait/explore/ascendant" replace />}
          />
          <Route
            path="life-portrait/explore/:topicSlug"
            element={<LifePortraitExplorationPage />}
          />
          <Route path="life-portrait/read/:cardSlug" element={<LifePortraitReaderPage />} />
          <Route path="life-portrait/*" element={<LifePortraitPage />} />
          <Route path="videos" element={<DiscoverVideosPage />} />
          <Route path="videos/library/:slug" element={<DiscoverVideosPage />} />
          <Route path="videos/watch/:videoId" element={<DiscoverVideoWatchPage />} />
          <Route path="insights" element={<ChartInsightsPage />} />
          <Route path="insights/:profileId" element={<ChartInsightsPage />} />
          <Route path="chart-breakdown" element={<Navigate to="/app/insights" replace />} />
          <Route path="chart-breakdown/:profileId" element={<Navigate to="/app/insights/:profileId" replace />} />
          <Route path="intelligence" element={<ChartIntelligenceWorkspace />}>
            <Route index element={null} />
            <Route path=":pillar/:view" element={null} />
            <Route path=":profileId" element={null} />
          </Route>
          <Route
            path="your-time"
            element={
              <React.Suspense
                fallback={
                  <div className="min-h-full bg-[#FAF7F2] flex items-center justify-center px-6 py-20 text-center">
                    <p className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-[#3D3830]">
                      Loading Your Time…
                    </p>
                  </div>
                }
              >
                <YourTimePage />
              </React.Suspense>
            }
          />
          <Route
            path="your-time/:tab"
            element={
              <React.Suspense
                fallback={
                  <div className="min-h-full bg-[#FAF7F2] flex items-center justify-center px-6 py-20 text-center">
                    <p className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold text-[#3D3830]">
                      Loading Your Time…
                    </p>
                  </div>
                }
              >
                <YourTimePage />
              </React.Suspense>
            }
          />
          <Route path="timing" element={<Navigate to="/app/your-time" replace />} />
          <Route path="timing/time-tracker" element={<TimeTrackerPage />} />
          <Route path="time-tracker" element={<Navigate to="/app/timing/time-tracker" replace />} />
          <Route path="timing/dasha-tracker" element={<DashaTrackerPage />} />
          <Route path="timing/dasha-tracker/:profileId" element={<DashaTrackerPage />} />
          <Route path="dasha-tracker" element={<Navigate to="/app/timing/dasha-tracker" replace />} />
          <Route path="timing/transit-tracker" element={<TransitTrackerPage />} />
          <Route path="timing/transit-tracker/:profileId" element={<TransitTrackerPage />} />
          <Route path="transit-tracker" element={<Navigate to="/app/timing/transit-tracker" replace />} />
          <Route path="chat" element={<ChatWorkspace />} />
          <Route path="chat/:conversationId" element={<ChatWorkspace />} />
          <Route path="companions" element={<CompanionsPage />} />
          <Route path="consultants" element={<CompanionsPage />} />
          <Route path="reports" element={<InstantClarityPage />} />
          <Route path="reports/:orderId" element={<ReportOrderDetail />} />
          <Route path="instant-clarity" element={<Navigate to="/app/reports" replace />} />
          <Route path="instant-clarity/:orderId" element={<ReportOrderDetail />} />
          <Route path="store" element={<DemoRestrictedRoute><StorePage /></DemoRestrictedRoute>} />
          <Route path="account" element={<DemoRestrictedRoute><AccountCentrePage defaultTab="overview" /></DemoRestrictedRoute>} />
          <Route path="billing" element={<DemoRestrictedRoute><AccountCentrePage defaultTab="funds" /></DemoRestrictedRoute>} />
          <Route path="settings" element={<DemoRestrictedRoute><AccountCentrePage defaultTab="settings" /></DemoRestrictedRoute>} />
        </Route>
        <Route
          path="admin/*"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <React.Suspense
                  fallback={
                    <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center gap-1.5 px-6 text-center font-sans">
                      <p className="font-cc-display text-xl font-semibold text-[#3D3830]">
                        Loading Admin...
                      </p>
                    </div>
                  }
                >
                  <AdminPanel />
                </React.Suspense>
              </AdminRoute>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/app/home" replace />} />
      </Routes>
    </AuthProvider>
  );
};

export default AppRoutes;
