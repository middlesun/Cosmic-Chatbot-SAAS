import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronUp,
  Coins,
  Database,
  LifeBuoy,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  Settings,
  Unlock,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import SetPasswordModal from './SetPasswordModal';
import SupportModal from './SupportModal';
import BackupModal from './BackupModal';
import AccountSettingsModal from './AccountSettingsModal';
import { navigateTopLevelAuth } from '../../lib/demoMode';
import FloatingScrollControls from '../FloatingScrollControls';
import Tooltip from './Tooltip';
import UserAvatar from './UserAvatar';
import PendingOnboardingHydrator from './PendingOnboardingHydrator';
import SidebarProfileSwitcher from './navigation/SidebarProfileSwitcher';
import SidebarNavTree from './navigation/SidebarNavTree';
import { getUserProfileDisplayLabel } from './chatUtilities';
import { formatBalanceUsd } from '../../lib/currency';
import { AnimatedBalanceText, AppButton, SurfaceCard } from './ui/primitives';
import MomentsProvider from './MomentsProvider';
import NotificationBell from './NotificationBell';
import { useOptionalActiveProfile } from './ActiveProfileContext';

const APP_SIDEBAR_LOCK_KEY = 'cc_app_sidebar_locked';
const APP_SIDEBAR_OPEN_KEY = 'cc_app_sidebar_open';

interface AppShellContextValue {
  openSupport: () => void;
  openBackup: () => void;
  openAccountSettings: () => void;
  openMobileNav: () => void;
  closeMobileNav: () => void;
  isMobileNavOpen: boolean;
  mobileChatsHostEl: HTMLDivElement | null;
}

const AppShellContext = createContext<AppShellContextValue>({
  openSupport: () => {},
  openBackup: () => {},
  openAccountSettings: () => {},
  openMobileNav: () => {},
  closeMobileNav: () => {},
  isMobileNavOpen: false,
  mobileChatsHostEl: null,
});

export const useAppShell = () => useContext(AppShellContext);

const SidebarSettingsAccordion: React.FC<{
  id: string;
  isOpen: boolean;
  children: React.ReactNode;
}> = ({ id, isOpen, children }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    (el as HTMLDivElement & { inert: boolean }).inert = !isOpen;
  }, [isOpen]);

  return (
    <div
      id={id}
      ref={containerRef}
      aria-hidden={!isOpen}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isOpen
          ? 'grid-rows-[1fr] opacity-100'
          : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      }`}
    >
      <div className="overflow-hidden min-h-0">
        <div
          className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isOpen ? 'translate-y-0' : 'translate-y-1.5'
          } space-y-0.5 pb-1 mb-1 border-b border-[#3D3830]/10`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

const AppLayout: React.FC = () => {
  const { appUser, isPasswordRecovery, isPreviewMode, isForcedDemoMode, exitPreviewMode, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/app/chat');
  const isIntelligenceRoute = location.pathname.startsWith('/app/intelligence');
  const isFullBleedWorkspace = isChatRoute || isIntelligenceRoute;

  const [isSidebarLocked, setIsSidebarLocked] = useState<boolean>(() => {
    return localStorage.getItem(APP_SIDEBAR_LOCK_KEY) === 'true';
  });
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(() => {
    const savedOpen = localStorage.getItem(APP_SIDEBAR_OPEN_KEY);
    if (savedOpen === 'true' || savedOpen === 'false') {
      return savedOpen === 'true';
    }
    return true;
  });
  const [showMobileNavDrawer, setShowMobileNavDrawer] = useState(false);

  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showAccountSettingsModal, setShowAccountSettingsModal] = useState(false);
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [mobileDrawerTab, setMobileDrawerTab] = useState<'chats' | 'app'>(
    isChatRoute ? 'chats' : 'app'
  );
  const [mobileChatsHostEl, setMobileChatsHostEl] = useState<HTMLDivElement | null>(null);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const activeProfileCtx = useOptionalActiveProfile();
  const activeProfileId = activeProfileCtx?.activeProfileId || '';
  const prevProfileIdRef = useRef<string>(activeProfileId);
  const [chartSwitchPulse, setChartSwitchPulse] = useState(0);

  // Brief non-destructive opacity crossfade when switching charts (preserves scroll & form state)
  useEffect(() => {
    if (prevProfileIdRef.current && activeProfileId && prevProfileIdRef.current !== activeProfileId) {
      setChartSwitchPulse((k) => k + 1);
    }
    prevProfileIdRef.current = activeProfileId;
  }, [activeProfileId]);

  useEffect(() => {
    if (chartSwitchPulse === 0) return;
    const t = window.setTimeout(() => setChartSwitchPulse(0), 220);
    return () => window.clearTimeout(t);
  }, [chartSwitchPulse]);

  // Close mobile drawer on route, query, or hash navigation while preserving desktop sidebar state
  useEffect(() => {
    setShowMobileNavDrawer(false);
  }, [location.pathname, location.search, location.hash]);

  // Close mobile drawer on Escape (defer if a nested menu, listbox, or dialog is open)
  useEffect(() => {
    if (!showMobileNavDrawer) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('[role="menu"], [role="listbox"]')) return;
      setShowMobileNavDrawer(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showMobileNavDrawer]);

  // Reset right-pane scroll cleanly when switching standard pages (and clear any stale desktop window scroll)
  useEffect(() => {
    if (!isFullBleedWorkspace && mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    if (window.innerWidth >= 768 && window.scrollY > 0) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [location.pathname, isFullBleedWorkspace]);

  const handleToggleDesktopSidebar = () => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem(APP_SIDEBAR_OPEN_KEY, String(next));
      return next;
    });
  };

  const handleToggleSidebarLock = () => {
    setIsSidebarLocked((prev) => {
      const next = !prev;
      localStorage.setItem(APP_SIDEBAR_LOCK_KEY, String(next));
      localStorage.setItem(APP_SIDEBAR_OPEN_KEY, String(isDesktopSidebarOpen));
      return next;
    });
  };

  const handleSignOut = async () => {
    if (isForcedDemoMode) {
      navigateTopLevelAuth('/app/login');
      return;
    }
    if (isPreviewMode) {
      exitPreviewMode();
    } else {
      await signOut();
    }
    navigate('/app/login');
  };

  const hasNumericBalance = typeof appUser?.credits_balance === 'number' && Number.isFinite(appUser.credits_balance);
  const displayBalanceLabel = hasNumericBalance
    ? formatBalanceUsd(appUser!.credits_balance)
    : '—';
  const lowCreditsThreshold =
    appUser?.tier === 'guru' ? 8000 : appUser?.tier === 'pro' ? 2500 : 500;
  const isLowCredits =
    hasNumericBalance &&
    appUser!.credits_balance < lowCreditsThreshold;

  const desktopActionBtnClass = `group w-full flex items-center ${
    isDesktopSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
  } rounded-[12px] py-2.5 text-[13px] font-semibold text-[#5C5449] hover:bg-[#FFFFFF]/80 hover:text-[#3D3830] cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap cursor-pointer`;

  return (
    <MomentsProvider>
    <AppShellContext.Provider
      value={{
        openSupport: () => setShowSupportModal(true),
        openBackup: () => setShowBackupModal(true),
        openAccountSettings: () => setShowAccountSettingsModal(true),
        openMobileNav: () => {
          setMobileDrawerTab(location.pathname.startsWith('/app/chat') ? 'chats' : 'app');
          setShowMobileNavDrawer(true);
        },
        closeMobileNav: () => setShowMobileNavDrawer(false),
        isMobileNavOpen: showMobileNavDrawer,
        mobileChatsHostEl: showMobileNavDrawer && isChatRoute ? mobileChatsHostEl : null,
      }}
    >
      <div
        className={`relative bg-[#FAF7F2] text-[#3D3830] font-sans flex overflow-x-clip ${
          isFullBleedWorkspace ? 'h-[100dvh] overflow-hidden' : 'min-h-screen md:h-[100dvh] md:overflow-hidden'
        }`}
      >
        {/* DESKTOP LEFT HAMBURGER SIDEBAR NAVIGATION (Always fixed full-height on desktop) */}
        <aside
          aria-label="Workspace navigation"
          className={`hidden md:flex flex-col shrink-0 h-full bg-[#EFEAE0] border-r border-[rgba(61,56,48,0.10)] shadow-[inset_-1px_0_0_rgba(255,255,255,0.45)] transition-[width] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isDesktopSidebarOpen ? 'w-[264px]' : 'w-[60px]'
          }`}
        >
          {/* Sidebar Top Row: Brand + Lock Pin + Hamburger Toggle */}
          <div
            className={`flex ${
              isDesktopSidebarOpen
                ? 'items-center justify-between px-3.5 py-3.5'
                : 'flex-col items-center gap-1.5 px-2 py-2.5'
            } border-b border-[#3D3830]/10`}
          >
            {isDesktopSidebarOpen && (
              <Link
                to="/app/home"
                className="font-cc-display text-xl font-bold tracking-[-0.02em] text-[#3D3830] truncate"
              >
                Cosmic Council
              </Link>
            )}

            <div
              className={`flex items-center ${
                isDesktopSidebarOpen ? 'gap-1.5' : 'flex-col gap-1.5'
              } shrink-0`}
            >
              {isFullBleedWorkspace && (
                <NotificationBell placement="sidebar" />
              )}

              <button
                type="button"
                onClick={handleToggleDesktopSidebar}
                aria-label={isDesktopSidebarOpen ? 'Collapse navigation menu' : 'Expand navigation menu'}
                className="p-2 rounded-[10px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[rgba(61,56,48,0.22)] hover:bg-[#FDFBF7] active:translate-y-[0.5px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0"
              >
                {isDesktopSidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleSidebarLock}
                aria-pressed={isSidebarLocked}
                aria-label={isSidebarLocked ? 'Unlock sidebar state' : 'Lock sidebar state across pages'}
                className={`p-2 rounded-[10px] border cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                  isSidebarLocked
                    ? 'border-[#8B7355]/45 bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.06)] hover:bg-[#EFE4CF]'
                    : 'border-[rgba(61,56,48,0.12)] bg-[#FFFFFF]/80 text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF] hover:border-[rgba(61,56,48,0.20)]'
                }`}
              >
                {isSidebarLocked ? (
                  <Lock className="h-3.5 w-3.5" />
                ) : (
                  <Unlock className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Active Profile Switcher */}
          <SidebarProfileSwitcher collapsed={!isDesktopSidebarOpen} />

          {/* Multi-Level Expandable Workspace Navigation */}
          <SidebarNavTree
            collapsed={!isDesktopSidebarOpen}
            showAdminLink={Boolean(appUser?.is_admin && !isPreviewMode)}
            onRequestExpandSidebar={() => {
              setIsDesktopSidebarOpen(true);
              localStorage.setItem(APP_SIDEBAR_OPEN_KEY, 'true');
            }}
          />

          {/* Bottom Anchored Utility Controls: Profile ID, Collapsible Settings (Credits, App settings, Data, Support), Sign Out */}
          <div className="mt-auto border-t border-[#3D3830]/10 px-2.5 py-3 space-y-1.5">
            {isPreviewMode ? (
              isDesktopSidebarOpen && (
                <SurfaceCard
                  level="feature"
                  radius="md"
                  padding="none"
                  className="mb-1 px-3 py-2 text-[11px] text-[#5C5449]"
                >
                  <p className="font-bold text-[#3D3830]">Design Preview Mode</p>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="mt-1 font-semibold text-[#3D3830] underline underline-offset-4 cc-focus-ring rounded cursor-pointer"
                  >
                    Go to Sign In
                  </button>
                </SurfaceCard>
              )
            ) : (
              <Tooltip
                content={
                  !isDesktopSidebarOpen && appUser?.email
                    ? `Signed in as ${appUser.email}`
                    : undefined
                }
                placement="right"
                className="w-full"
              >
                <button
                  type="button"
                  onClick={() => setShowAccountSettingsModal(true)}
                  aria-label={
                    appUser?.email ? `Account: ${appUser.email}` : 'Account settings'
                  }
                  className={`w-full flex items-center ${
                    isDesktopSidebarOpen ? 'gap-2.5 px-2.5 py-2' : 'justify-center px-0 py-1.5'
                  } rounded-xl text-left hover:bg-[#FAF7F2]/65 transition-colors cursor-pointer`}
                >
                  <UserAvatar size="sm" />
                  {isDesktopSidebarOpen && (
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#3D3830]">
                        {getUserProfileDisplayLabel(appUser, 'Signed In')}
                      </p>
                    </div>
                  )}
                </button>
              </Tooltip>
            )}

            <SurfaceCard level="elevated" radius="lg" padding="none" className="p-1">
              <SidebarSettingsAccordion
                id="desktop-sidebar-settings-panel"
                isOpen={isSettingsMenuOpen}
              >
                <NavLink
                  to="/app/billing"
                  aria-label={isLowCredits ? 'Wallet balance (Low)' : 'Wallet balance'}
                  className={({ isActive }) =>
                    `group w-full flex items-center ${
                      isDesktopSidebarOpen ? 'gap-3 px-2.5' : 'justify-center px-0'
                    } rounded-[10px] py-2 text-[13px] cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap ${
                      isActive
                        ? 'bg-[#EFEAE0] text-[#3D3830] font-bold'
                        : 'text-[#3D3830] font-semibold hover:bg-[#F5F1E9]'
                    }`
                  }
                >
                  <Coins
                    className={`h-4 w-4 shrink-0 ${
                      isLowCredits ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                    }`}
                  />
                  {isDesktopSidebarOpen && (
                    <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                      <span>Balance</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-mono tabular-nums whitespace-nowrap ${
                          isLowCredits
                            ? 'border-[#7A3E36]/25 bg-[#7A3E36]/10 text-[#7A3E36] font-semibold'
                            : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830]'
                        }`}
                      >
                        {isLowCredits ? 'Low · ' : ''}
                        <AnimatedBalanceText value={displayBalanceLabel} />
                      </span>
                    </div>
                  )}
                </NavLink>

                <button
                  type="button"
                  onClick={() => setShowAccountSettingsModal(true)}
                  aria-label="App settings"
                  className={`${desktopActionBtnClass} !py-2 !px-2.5 text-[#3D3830] hover:bg-[#F4EFE6]`}
                >
                  <Settings className="h-4 w-4 shrink-0 text-[#5C5449]" />
                  {isDesktopSidebarOpen && <span>App settings</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setShowBackupModal(true)}
                  aria-label="Data"
                  className={`${desktopActionBtnClass} !py-2 !px-2.5 text-[#3D3830] hover:bg-[#F4EFE6]`}
                >
                  <Database className="h-4 w-4 shrink-0 text-[#5C5449]" />
                  {isDesktopSidebarOpen && <span>Data</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSupportModal(true)}
                  aria-label="Support"
                  className={`${desktopActionBtnClass} !py-2 !px-2.5 text-[#3D3830] hover:bg-[#F4EFE6]`}
                >
                  <LifeBuoy className="h-4 w-4 shrink-0 text-[#5C5449]" />
                  {isDesktopSidebarOpen && <span>Support</span>}
                </button>
              </SidebarSettingsAccordion>

              <button
                type="button"
                onClick={() => setIsSettingsMenuOpen((prev) => !prev)}
                aria-expanded={isSettingsMenuOpen}
                aria-controls="desktop-sidebar-settings-panel"
                aria-label="Settings"
                className={`w-full flex items-center ${
                  isDesktopSidebarOpen ? 'justify-between gap-2.5 px-2.5' : 'justify-center px-0'
                } rounded-[10px] py-2 text-[13px] font-semibold text-[#3D3830] bg-[#FAF7F2]/85 hover:bg-[#EFEAE0]/70 cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap cursor-pointer`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Settings className="h-4 w-4 shrink-0 text-[#5C5449]" />
                  {isDesktopSidebarOpen && <span>Settings</span>}
                </span>
                {isDesktopSidebarOpen && (
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 text-[#5C5449] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                      isSettingsMenuOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </button>
            </SurfaceCard>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label={isPreviewMode ? 'Exit Preview' : 'Sign Out'}
              className={`w-full flex items-center ${
                isDesktopSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } rounded-xl py-2 text-[13px] font-semibold text-[#7A3E36] hover:bg-[#FAF7F2]/65 transition-colors whitespace-nowrap cursor-pointer`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {isDesktopSidebarOpen && (
                <span>{isPreviewMode ? 'Exit Preview' : 'Sign Out'}</span>
              )}
            </button>
          </div>
        </aside>

        {/* MAIN VIEWPORT AREA */}
        <div
          className={`flex-1 min-w-0 flex flex-col ${
            isFullBleedWorkspace ? 'h-full overflow-hidden' : 'md:h-full md:overflow-hidden'
          }`}
        >
          {/* Mobile Compact Top Header (hidden on full-bleed Chat & Chart Intelligence workspaces) */}
          {!isFullBleedWorkspace && (
            <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[rgba(61,56,48,0.10)] bg-[#EFEAE0]/88 backdrop-blur-md px-4 py-2.5 shadow-[0_1px_4px_rgba(61,56,48,0.04)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowMobileNavDrawer(true)}
                  aria-label="Open menu"
                  className="p-2 rounded-[10px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] cc-control-transition cc-focus-ring motion-reduce:transition-none shrink-0"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <Link
                  to="/app/home"
                  className="font-cc-display text-lg font-bold tracking-[-0.02em] text-[#3D3830] truncate"
                >
                  Cosmic Council
                </Link>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to="/app/billing"
                  aria-label={isLowCredits ? 'Wallet balance low' : 'Wallet balance'}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-mono tabular-nums whitespace-nowrap cc-control-transition cc-focus-ring motion-reduce:transition-none ${
                    isLowCredits
                      ? 'bg-[#F9EFEA] border-[#7A3E36]/30 text-[#7A3E36] font-bold'
                      : 'bg-[#FFFFFF] border-[rgba(61,56,48,0.12)] text-[#3D3830] font-semibold shadow-[0_1px_2px_rgba(61,56,48,0.04)]'
                  }`}
                >
                  <Coins
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isLowCredits ? 'text-[#7A3E36]' : 'text-[#8B7355]'
                    }`}
                  />
                  <span>
                    {isLowCredits ? 'Low · ' : ''}
                    <AnimatedBalanceText value={displayBalanceLabel} />
                  </span>
                </Link>

                <NotificationBell placement="mobile-header" />

                <button
                  type="button"
                  onClick={() => setShowAccountSettingsModal(true)}
                  aria-label="Open account settings"
                  className="inline-flex items-center justify-center rounded-full border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] p-0.5 shadow-[0_1px_2px_rgba(61,56,48,0.05)] active:translate-y-[0.5px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0"
                >
                  <UserAvatar size="sm" />
                </button>
              </div>
            </header>
          )}

          {/* Desktop Quiet Utility Header (standard pages only — full-bleed routes keep Bell in sidebar) */}
          {!isFullBleedWorkspace && (
            <header className="hidden md:flex shrink-0 items-center justify-end gap-3 h-14 px-6 md:px-10 border-b border-[rgba(61,56,48,0.08)] bg-[#FAF7F2]/88 backdrop-blur-md z-20">
              <Link
                to="/app/billing"
                aria-label={isLowCredits ? 'Wallet balance low' : 'Wallet balance'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-mono tabular-nums whitespace-nowrap cc-control-transition cc-btn-press cc-focus-ring motion-reduce:transition-none ${
                  isLowCredits
                    ? 'bg-[#F9EFEA] border-[#7A3E36]/30 text-[#7A3E36] font-bold'
                    : 'bg-[#FFFFFF] border-[rgba(61,56,48,0.12)] text-[#3D3830] font-semibold shadow-[0_1px_2px_rgba(61,56,48,0.04)] hover:border-[rgba(61,56,48,0.24)]'
                }`}
              >
                <Coins
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isLowCredits ? 'text-[#7A3E36]' : 'text-[#8B7355]'
                  }`}
                />
                <span>
                  {isLowCredits ? 'Low · ' : ''}
                  <AnimatedBalanceText value={displayBalanceLabel} />
                </span>
              </Link>
              <NotificationBell placement="header" />
            </header>
          )}

          {/* Unified Mobile Slide-Over Navigation Drawer Across All /app/* Routes */}
          {showMobileNavDrawer && (
            <div className={`fixed inset-0 z-[60] flex ${isChatRoute ? 'lg:hidden' : 'md:hidden'}`}>
              <div
                className="fixed inset-0 bg-[#25221E]/45 backdrop-blur-xs"
                onClick={() => setShowMobileNavDrawer(false)}
              />
              <aside className="relative z-10 flex w-[312px] max-w-[88vw] h-full flex-col bg-[#EFEAE0] border-r border-[rgba(61,56,48,0.12)] shadow-[0_18px_42px_-12px_rgba(37,34,30,0.32)]">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[rgba(61,56,48,0.10)] shrink-0">
                  {isChatRoute ? (
                    <div
                      role="tablist"
                      aria-label="Mobile drawer view"
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                          e.preventDefault();
                          setMobileDrawerTab((prev) => (prev === 'chats' ? 'app' : 'chats'));
                        }
                      }}
                      className="flex flex-1 items-center gap-1 rounded-xl bg-[#EAE3D7]/80 p-0.5 border border-[#3D3830]/10"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mobileDrawerTab === 'chats'}
                        onClick={() => setMobileDrawerTab('chats')}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          mobileDrawerTab === 'chats'
                            ? 'bg-[#FAF7F2] text-[#3D3830] shadow-xs border border-[#3D3830]/10'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Chats
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mobileDrawerTab === 'app'}
                        onClick={() => setMobileDrawerTab('app')}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          mobileDrawerTab === 'app'
                            ? 'bg-[#FAF7F2] text-[#3D3830] shadow-xs border border-[#3D3830]/10'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        App
                      </button>
                    </div>
                  ) : (
                    <Link
                      to="/app/home"
                      onClick={() => setShowMobileNavDrawer(false)}
                      className="font-cc-display text-xl font-bold tracking-[-0.02em] text-[#3D3830] truncate"
                    >
                      Cosmic Council
                    </Link>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    {!isChatRoute && (
                      <NotificationBell
                        placement="mobile-header"
                        onAfterNavigate={() => setShowMobileNavDrawer(false)}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setShowMobileNavDrawer(false)}
                      aria-label="Close navigation menu"
                      className="p-1.5 rounded-full text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF]/70 cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Persistent Chats portal slot (kept mounted via CSS hidden to preserve search, folders, Starred & scroll) */}
                {isChatRoute && (
                  <div
                    ref={setMobileChatsHostEl}
                    className={
                      mobileDrawerTab === 'chats' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'
                    }
                  />
                )}

                {/* App navigation view (kept mounted via CSS hidden when viewing Chats) */}
                <div
                  className={
                    !isChatRoute || mobileDrawerTab === 'app'
                      ? 'flex-1 min-h-0 flex flex-col overflow-y-auto'
                      : 'hidden'
                  }
                >
                  {isChatRoute && (
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-[rgba(61,56,48,0.08)]">
                      <Link
                        to="/app/home"
                        onClick={() => setShowMobileNavDrawer(false)}
                        className="font-cc-display text-lg font-bold tracking-[-0.02em] text-[#3D3830] truncate"
                      >
                        Cosmic Council
                      </Link>
                      <NotificationBell
                        placement="mobile-header"
                        onAfterNavigate={() => setShowMobileNavDrawer(false)}
                      />
                    </div>
                  )}

                  <SidebarProfileSwitcher onNavigate={() => setShowMobileNavDrawer(false)} />

                  <SidebarNavTree
                    showAdminLink={Boolean(appUser?.is_admin && !isPreviewMode)}
                    onNavigate={() => setShowMobileNavDrawer(false)}
                    scrollActiveIntoView={showMobileNavDrawer && mobileDrawerTab === 'app'}
                  />

                <div className="mt-auto border-t border-[#3D3830]/10 p-3 space-y-1.5">
                  {!isPreviewMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileNavDrawer(false);
                        setShowAccountSettingsModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left hover:bg-[#FAF7F2]/70 transition-colors"
                    >
                      <UserAvatar size="sm" />
                      <span className="truncate text-xs font-semibold text-[#3D3830]">
                        {getUserProfileDisplayLabel(appUser, 'Signed In')}
                      </span>
                    </button>
                  )}

                  <SurfaceCard level="elevated" radius="lg" padding="none" className="p-1">
                    <SidebarSettingsAccordion
                      id="mobile-sidebar-settings-panel"
                      isOpen={isSettingsMenuOpen}
                    >
                      <NavLink
                        to="/app/billing"
                        onClick={() => setShowMobileNavDrawer(false)}
                        className={({ isActive }) =>
                          `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                            isActive
                              ? 'bg-[#EAE3D7]/80 text-[#3D3830]'
                              : 'text-[#3D3830] hover:bg-[#F4EFE6]'
                          }`
                        }
                      >
                        <Coins
                          className={`h-4 w-4 shrink-0 ${
                            isLowCredits ? 'text-[#7A3E36]' : 'text-[#5C5449]'
                          }`}
                        />
                        <span className="flex-1">Balance</span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono tabular-nums ${
                            isLowCredits
                              ? 'border-[#7A3E36]/25 bg-[#7A3E36]/10 text-[#7A3E36] font-semibold'
                              : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#3D3830]'
                          }`}
                        >
                          {isLowCredits ? 'Low · ' : ''}
                          <AnimatedBalanceText value={displayBalanceLabel} />
                        </span>
                      </NavLink>

                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileNavDrawer(false);
                          setShowAccountSettingsModal(true);
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#3D3830] hover:bg-[#F4EFE6] cursor-pointer"
                      >
                        <Settings className="h-4 w-4 shrink-0 text-[#5C5449]" />
                        <span>App settings</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileNavDrawer(false);
                          setShowBackupModal(true);
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#3D3830] hover:bg-[#F4EFE6] cursor-pointer"
                      >
                        <Database className="h-4 w-4 shrink-0 text-[#5C5449]" />
                        <span>Data</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileNavDrawer(false);
                          setShowSupportModal(true);
                        }}
                        className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#3D3830] hover:bg-[#F4EFE6] cursor-pointer"
                      >
                        <LifeBuoy className="h-4 w-4 shrink-0 text-[#5C5449]" />
                        <span>Support</span>
                      </button>
                    </SidebarSettingsAccordion>

                    <button
                      type="button"
                      onClick={() => setIsSettingsMenuOpen((prev) => !prev)}
                      aria-expanded={isSettingsMenuOpen}
                      aria-controls="mobile-sidebar-settings-panel"
                      className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#3D3830] bg-[#FAF7F2]/75 hover:bg-[#F4EFE6] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Settings className="h-4 w-4 shrink-0 text-[#5C5449]" />
                        <span>Settings</span>
                      </span>
                      <ChevronUp
                        className={`h-4 w-4 shrink-0 text-[#5C5449] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                          isSettingsMenuOpen ? 'rotate-180' : 'rotate-0'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </SurfaceCard>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileNavDrawer(false);
                      void handleSignOut();
                    }}
                    className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#7A3E36] hover:bg-[#FAF7F2]/70 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{isPreviewMode ? 'Exit Preview' : 'Sign Out'}</span>
                  </button>
                </div>
                </div>
              </aside>
            </div>
          )}

          {isFullBleedWorkspace ? (
            <main className="flex-1 min-h-0 w-full flex flex-col">
              <Outlet />
            </main>
          ) : (
            <div ref={mainScrollRef} className="relative flex-1 min-w-0 min-h-0 md:overflow-y-auto">
              {isPreviewMode && (
                <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 md:px-10 pt-5">
                  <SurfaceCard
                    level="feature"
                    radius="lg"
                    padding="none"
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs text-[#5C5449]"
                  >
                    <span>
                      <strong className="font-bold text-[#3D3830]">Design Preview Mode:</strong> Interactive sample workspace. Connect Supabase and sign in to run live AI consultations and save charts.
                    </span>
                    <AppButton variant="primary" size="xs" onClick={handleSignOut}>
                      Go to Sign In
                    </AppButton>
                  </SurfaceCard>
                </div>
              )}

              <main
                className={`mx-auto w-full max-w-6xl px-4 sm:px-6 md:px-10 py-6 md:py-8 ${
                  chartSwitchPulse > 0 ? 'animate-cc-chart-switch' : ''
                }`}
              >
                <Outlet />
              </main>
            </div>
          )}
        </div>

        {/* Workspace Sidebar Modules */}
        <SupportModal
          isOpen={showSupportModal}
          onClose={() => setShowSupportModal(false)}
        />
        <BackupModal
          isOpen={showBackupModal}
          onClose={() => setShowBackupModal(false)}
        />
        <AccountSettingsModal
          isOpen={showAccountSettingsModal}
          onClose={() => setShowAccountSettingsModal(false)}
        />

        {/* Forced Password Setup / Recovery Modal */}
        {(appUser?.must_change_password || isPasswordRecovery) && (
          <SetPasswordModal mode={isPasswordRecovery ? 'recovery' : 'onboarding'} />
        )}

        {!isFullBleedWorkspace && <FloatingScrollControls scrollContainerRef={mainScrollRef} />}
        <PendingOnboardingHydrator />
      </div>
    </AppShellContext.Provider>
    </MomentsProvider>
  );
};

export default AppLayout;
