import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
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
import AdminPanel from '../admin/AdminPanel';
import TimeTrackerPage from './timetracker/TimeTrackerPage';
import DashaTrackerPage from './dasha/DashaTrackerPage';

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
      <Routes>
        <Route path="login" element={<AuthPage />} />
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
          <Route path="timing/time-tracker" element={<TimeTrackerPage />} />
          <Route path="time-tracker" element={<Navigate to="/app/timing/time-tracker" replace />} />
          <Route path="timing/dasha-tracker" element={<DashaTrackerPage />} />
          <Route path="timing/dasha-tracker/:profileId" element={<DashaTrackerPage />} />
          <Route path="dasha-tracker" element={<Navigate to="/app/timing/dasha-tracker" replace />} />
          <Route path="chat" element={<ChatWorkspace />} />
          <Route path="chat/:conversationId" element={<ChatWorkspace />} />
          <Route path="companions" element={<CompanionsPage />} />
          <Route path="consultants" element={<CompanionsPage />} />
          <Route path="reports" element={<InstantClarityPage />} />
          <Route path="reports/:orderId" element={<ReportOrderDetail />} />
          <Route path="instant-clarity" element={<Navigate to="/app/reports" replace />} />
          <Route path="instant-clarity/:orderId" element={<ReportOrderDetail />} />
          <Route path="store" element={<StorePage />} />
          <Route path="account" element={<AccountCentrePage defaultTab="overview" />} />
          <Route path="billing" element={<AccountCentrePage defaultTab="funds" />} />
          <Route path="settings" element={<AccountCentrePage defaultTab="settings" />} />
        </Route>
        <Route
          path="admin/*"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <AdminPanel />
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
