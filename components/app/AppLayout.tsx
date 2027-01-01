import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, matchPath, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronUp,
  Coins,
  Database,
  LifeBuoy,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  Settings,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import SetPasswordModal from './SetPasswordModal';
import SupportModal from './SupportModal';
import BackupModal from './BackupModal';
import AccountSettingsModal from './AccountSettingsModal';
import BirthChartModal from './BirthChartModal';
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
import { useSidebarTheme } from '../../lib/sidebarTheme';
import { WorkspaceActivityProvider } from './WorkspaceActivityContext';
import WorkspaceActivityDock from './WorkspaceActivityDock';
import { WorkspaceDirectoryProvider } from './WorkspaceDirectoryContext';
import WorkspaceSidebar from './WorkspaceSidebar';
import { isUnifiedWorkspaceRoute } from '../../lib/experienceDirectory';
import ChatWorkspace from './ChatWorkspace';
import {
  normalizeStorageScope,
  readScopedString,
  writeScopedString,
} from '../../lib/scopedStorage';

const APP_SIDEBAR_LOCK_KEY = 'cc_app_sidebar_locked';
const APP_SIDEBAR_OPEN_KEY = 'cc_app_sidebar_open';
/** Reversible switch: flip to false to restore the dual-sidebar legacy layout without code deletion. */
const UNIFIED_SINGLE_SIDEBAR_ENABLED = true;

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
  isDark?: boolean;
  children: React.ReactNode;
}> = ({ id, isOpen, isDark = false, children }) => {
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
          } space-y-0.5 pb-1 mb-1 border-b ${
            isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

const AppLayout: React.FC = () => {
  const { appUser, session, isPasswordRecovery, isPreviewMode, isForcedDemoMode, exitPreviewMode, signOut, getAccessToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isChatRoute = location.pathname.startsWith('/app/chat');
  const isIntelligenceRoute = location.pathname.startsWith('/app/intelligence');
  const isUnifiedWorkspace = isUnifiedWorkspaceRoute(location.pathname);
  const isFullBleedWorkspace = isChatRoute || isIntelligenceRoute;
  const chatRouteMatch = useMemo(
    () => matchPath('/app/chat/:conversationId', location.pathname),
    [location.pathname]
  );
  const chatRouteConversationId = isChatRoute
    ? chatRouteMatch?.params?.conversationId || undefined
    : undefined;
  const chatScopeKey = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const [hasMountedChat, setHasMountedChat] = useState<boolean>(isChatRoute);
  const keepAliveHostRef = useRef<HTMLDivElement | null>(null);
  const sidebarTheme = useSidebarTheme();
  const isDarkSidebar = sidebarTheme === 'dark_obsidian';

  const [isSidebarLocked, setIsSidebarLocked] = useState<boolean>(() => {
    return readScopedString(APP_SIDEBAR_LOCK_KEY, chatScopeKey) === 'true';
  });
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(() => {
    const savedOpen = readScopedString(APP_SIDEBAR_OPEN_KEY, chatScopeKey);
    if (savedOpen === 'true' || savedOpen === 'false') {
      return savedOpen === 'true';
    }
    return UNIFIED_SINGLE_SIDEBAR_ENABLED ? true : !isUnifiedWorkspace;
  });
  const [showMobileNavDrawer, setShowMobileNavDrawer] = useState(false);

  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showAccountSettingsModal, setShowAccountSettingsModal] = useState(false);
  const [isSettingsMenuOpen, setIsSettingsMenuOpen] = useState(false);
  const [mobileDrawerTab, setMobileDrawerTab] = useState<'chats' | 'app'>(
    isUnifiedWorkspace ? 'chats' : 'app'
  );
  const [mobileChatsHostEl, setMobileChatsHostEl] = useState<HTMLDivElement | null>(null);
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const suppressNextDrawerCloseRef = useRef(false);
  const prevPathnameRef = useRef<string>(location.pathname);
  const homeScrollKey = `cc_home_scroll_v1:${chatScopeKey}`;
  const fromHomeKey = `cc_from_home_v1:${chatScopeKey}`;
  const appsScrollKey = `cc_apps_scroll_v1:${chatScopeKey}`;
  const appsLastSlugKey = `cc_apps_last_slug_v1:${chatScopeKey}`;
  const appsLastCategoryKey = `cc_apps_last_category_v1:${chatScopeKey}`;
  const appsRestoreFocusKey = `cc_apps_restore_focus_v1:${chatScopeKey}`;
  const [showBackToHome, setShowBackToHome] = useState<boolean>(false);
  const activeProfileCtx = useOptionalActiveProfile();
  const activeProfileId = activeProfileCtx?.activeProfileId || '';
  const prevProfileIdRef = useRef<string>(activeProfileId);
  const [chartSwitchPulse, setChartSwitchPulse] = useState(0);
  const [profilePromptDismissedPath, setProfilePromptDismissedPath] = useState<string | null>(null);
  const [profilePromptReady, setProfilePromptReady] = useState(false);

  const isExcludedProfilePromptRoute =
    location.pathname.startsWith('/app/admin') ||
    location.pathname.startsWith('/app/login') ||
    location.pathname.startsWith('/app/profiles');

  // Wait briefly after initial auth/profile load so existing users never see a flicker before /api/profiles resolves.
  useEffect(() => {
    if (isPreviewMode || !session || !activeProfileCtx || activeProfileCtx.isLoading) {
      setProfilePromptReady(false);
      return;
    }
    if (activeProfileCtx.error || activeProfileCtx.profiles.length > 0) {
      setProfilePromptReady(false);
      setProfilePromptDismissedPath(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setProfilePromptReady(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    isPreviewMode,
    session,
    activeProfileCtx,
    activeProfileCtx?.isLoading,
    activeProfileCtx?.error,
    activeProfileCtx?.profiles.length,
  ]);

  const showForcedBirthChartPopup =
    Boolean(session) &&
    !isPreviewMode &&
    !isExcludedProfilePromptRoute &&
    !appUser?.must_change_password &&
    !isPasswordRecovery &&
    profilePromptReady &&
    Boolean(activeProfileCtx) &&
    !activeProfileCtx!.isLoading &&
    !activeProfileCtx!.error &&
    activeProfileCtx!.profiles.length === 0 &&
    profilePromptDismissedPath !== location.pathname;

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
  // (skipped when switching top-level Home / Chat / Apps room tabs inside the drawer)
  useEffect(() => {
    if (suppressNextDrawerCloseRef.current) {
      suppressNextDrawerCloseRef.current = false;
      return;
    }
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

  // Reset chat keep-alive state and re-sync sidebar prefs on account switch or sign-out
  useEffect(() => {
    setHasMountedChat(isChatRoute);
    setIsSidebarLocked(readScopedString(APP_SIDEBAR_LOCK_KEY, chatScopeKey) === 'true');
    const savedOpen = readScopedString(APP_SIDEBAR_OPEN_KEY, chatScopeKey);
    if (savedOpen === 'true' || savedOpen === 'false') {
      setIsDesktopSidebarOpen(savedOpen === 'true');
    } else {
      setIsDesktopSidebarOpen(UNIFIED_SINGLE_SIDEBAR_ENABLED ? true : !isUnifiedWorkspace);
    }
  }, [chatScopeKey]);

  // Lazily mount ChatWorkspace on first visit to /app/chat, and auto-collapse legacy outer rail only when dual-sidebar mode is active
  useEffect(() => {
    if (isChatRoute) {
      setHasMountedChat(true);
    }
    if (!UNIFIED_SINGLE_SIDEBAR_ENABLED && isUnifiedWorkspace) {
      const savedOpen = readScopedString(APP_SIDEBAR_OPEN_KEY, chatScopeKey);
      if (savedOpen !== 'true' && savedOpen !== 'false') {
        setIsDesktopSidebarOpen(false);
      }
    }
  }, [isChatRoute, isUnifiedWorkspace, chatScopeKey]);

  // Keep hidden ChatWorkspace inert so it cannot steal keyboard focus or interactions while browsing Apps
  useEffect(() => {
    const el = keepAliveHostRef.current;
    if (!el) return;
    (el as HTMLDivElement & { inert: boolean }).inert = !isChatRoute;
  }, [isChatRoute, hasMountedChat]);

  // Track & restore /app/home and /app/apps scroll position cleanly when returning from visited pages
  useEffect(() => {
    const isHomeNow = location.pathname === '/app/home' || location.pathname === '/app' || location.pathname === '/app/dashboard';
    const isAppsHomeNow = location.pathname === '/app/apps' || location.pathname === '/app/apps/';
    const isAppDetailNow = location.pathname.startsWith('/app/apps/') && !isAppsHomeNow;
    const prevPath = prevPathnameRef.current;
    const wasHome = prevPath === '/app/home' || prevPath === '/app' || prevPath === '/app/dashboard';
    const wasAppsHome = prevPath === '/app/apps' || prevPath === '/app/apps/';
    const wasAppDetail = prevPath.startsWith('/app/apps/') && !wasAppsHome;
    prevPathnameRef.current = location.pathname;

    if (wasHome && !isHomeNow) {
      try {
        window.sessionStorage.setItem(fromHomeKey, '1');
      } catch {
        // Ignore storage errors
      }
      setShowBackToHome(true);
    } else if (isHomeNow) {
      try {
        window.sessionStorage.removeItem(fromHomeKey);
      } catch {
        // Ignore storage errors
      }
      setShowBackToHome(false);
    } else {
      try {
        setShowBackToHome(window.sessionStorage.getItem(fromHomeKey) === '1');
      } catch {
        setShowBackToHome(false);
      }
    }

    // Clear stale apps restore state when user leaves the Apps Store <-> App Detail flow
    if (!isAppsHomeNow && !isAppDetailNow) {
      try {
        window.sessionStorage.removeItem(appsRestoreFocusKey);
        window.sessionStorage.removeItem(appsLastSlugKey);
        window.sessionStorage.removeItem(appsLastCategoryKey);
        window.sessionStorage.removeItem(appsScrollKey);
      } catch {
        // Ignore storage errors
      }
    }

    if (isHomeNow && !isFullBleedWorkspace) {
      let savedOffset = 0;
      try {
        savedOffset = Number(window.sessionStorage.getItem(homeScrollKey) || '0') || 0;
      } catch {
        savedOffset = 0;
      }
      if (savedOffset > 0) {
        const restore = () => {
          if (window.innerWidth >= 768 && mainScrollRef.current) {
            mainScrollRef.current.scrollTop = savedOffset;
          } else {
            window.scrollTo({ top: savedOffset, left: 0, behavior: 'auto' });
          }
        };
        const r1 = window.requestAnimationFrame(restore);
        const t1 = window.setTimeout(restore, 140);
        const t2 = window.setTimeout(restore, 380);
        return () => {
          window.cancelAnimationFrame(r1);
          window.clearTimeout(t1);
          window.clearTimeout(t2);
        };
      }
    }

    if (isAppsHomeNow && !isFullBleedWorkspace) {
      let shouldRestoreApps = wasAppDetail;
      let savedOffset = 0;
      try {
        if (window.sessionStorage.getItem(appsRestoreFocusKey) === '1') {
          shouldRestoreApps = true;
        }
        savedOffset = Number(window.sessionStorage.getItem(appsScrollKey) || '0') || 0;
      } catch {
        savedOffset = 0;
      }
      if (shouldRestoreApps && savedOffset > 0) {
        let cancelled = false;
        const cancelOnUserInput = () => {
          cancelled = true;
          window.clearTimeout(t1);
          window.clearTimeout(t2);
        };
        const restore = () => {
          if (cancelled) return;
          if (window.innerWidth >= 768 && mainScrollRef.current) {
            mainScrollRef.current.scrollTop = savedOffset;
          } else {
            window.scrollTo({ top: savedOffset, left: 0, behavior: 'auto' });
          }
        };
        window.addEventListener('wheel', cancelOnUserInput, { passive: true, once: true });
        window.addEventListener('touchstart', cancelOnUserInput, { passive: true, once: true });
        const r1 = window.requestAnimationFrame(restore);
        const t1 = window.setTimeout(restore, 140);
        const t2 = window.setTimeout(restore, 380);
        return () => {
          cancelled = true;
          window.removeEventListener('wheel', cancelOnUserInput);
          window.removeEventListener('touchstart', cancelOnUserInput);
          window.cancelAnimationFrame(r1);
          window.clearTimeout(t1);
          window.clearTimeout(t2);
        };
      }
    }

    if (!isFullBleedWorkspace && mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    if (window.innerWidth >= 768 && window.scrollY > 0) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    return undefined;
  }, [location.pathname, isFullBleedWorkspace, homeScrollKey, fromHomeKey, appsScrollKey, appsLastSlugKey, appsLastCategoryKey, appsRestoreFocusKey]);

  // Continuously capture /app/home and /app/apps scroll position so returning restores exact vertical spot
  useEffect(() => {
    const isHomeNow = location.pathname === '/app/home' || location.pathname === '/app' || location.pathname === '/app/dashboard';
    const isAppsHomeNow = location.pathname === '/app/apps' || location.pathname === '/app/apps/';
    if (!isHomeNow && !isAppsHomeNow) return;
    const targetKey = isAppsHomeNow ? appsScrollKey : homeScrollKey;
    let timer: number | null = null;
    const persistScroll = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const y =
          window.innerWidth >= 768 && mainScrollRef.current
            ? mainScrollRef.current.scrollTop
            : window.scrollY || document.documentElement.scrollTop || 0;
        try {
          window.sessionStorage.setItem(targetKey, String(Math.round(Math.max(0, y))));
        } catch {
          // Ignore storage errors
        }
      }, 80);
    };
    const scroller = mainScrollRef.current;
    window.addEventListener('scroll', persistScroll, { passive: true });
    scroller?.addEventListener('scroll', persistScroll, { passive: true });
    return () => {
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener('scroll', persistScroll);
      scroller?.removeEventListener('scroll', persistScroll);
    };
  }, [location.pathname, homeScrollKey, appsScrollKey]);

  const handleToggleDesktopSidebar = () => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      writeScopedString(APP_SIDEBAR_OPEN_KEY, chatScopeKey, String(next));
      return next;
    });
  };

  const handleToggleSidebarLock = () => {
    setIsSidebarLocked((prev) => {
      const next = !prev;
      writeScopedString(APP_SIDEBAR_LOCK_KEY, chatScopeKey, String(next));
      writeScopedString(APP_SIDEBAR_OPEN_KEY, chatScopeKey, String(isDesktopSidebarOpen));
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
  } rounded-[12px] py-2.5 text-[13px] font-semibold cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap cursor-pointer ${
    isDarkSidebar
      ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
      : 'text-[#5C5449] hover:bg-[#FFFFFF]/80 hover:text-[#3D3830]'
  }`;

  const renderUnifiedSettingsPanel = (inMobileDrawer: boolean) => {
    const closeIfMobile = () => {
      if (inMobileDrawer) setShowMobileNavDrawer(false);
    };
    const rowBase = `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none cursor-pointer ${
      isDarkSidebar
        ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
        : 'text-[#3D3830] hover:bg-[#EFEAE0]/75'
    }`;
    const iconTone = isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]';

    return (
      <div className="space-y-3">
        <p
          className={`px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] ${
            isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#6E665B]'
          }`}
        >
          Account &amp; Settings
        </p>

        {isPreviewMode ? (
          <div
            className={`rounded-2xl px-3.5 py-3 text-xs ${
              isDarkSidebar
                ? 'bg-[#181D23] text-[#9AA2AC] border border-[rgba(236,231,222,0.08)]'
                : 'bg-[#F7F1E5] border border-[#B8965A]/25 text-[#5C5449]'
            }`}
          >
            <p className={`font-bold ${isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
              Design Preview Mode
            </p>
            <button
              type="button"
              onClick={() => {
                closeIfMobile();
                void handleSignOut();
              }}
              className={`mt-1.5 font-semibold underline underline-offset-4 cc-focus-ring rounded cursor-pointer ${
                isDarkSidebar ? 'text-[#D6BF94]' : 'text-[#3D3830]'
              }`}
            >
              Go to Sign In
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              setShowAccountSettingsModal(true);
            }}
            className={`w-full flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left transition-colors motion-reduce:transition-none cursor-pointer ${
              isDarkSidebar
                ? 'bg-[#181D23] hover:bg-[#1F252D] border border-[rgba(236,231,222,0.06)]'
                : 'bg-[#FFFFFF] hover:bg-[#FAF7F2] border border-[rgba(61,56,48,0.10)] shadow-[var(--cc-shadow-xs)]'
            }`}
          >
            <UserAvatar size="sm" />
            <div className="min-w-0 flex-1">
              <p
                className={`truncate text-xs font-bold ${
                  isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                }`}
              >
                {getUserProfileDisplayLabel(appUser, 'Signed In')}
              </p>
              {appUser?.email && (
                <p
                  className={`truncate text-[11px] ${
                    isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#6E665B]'
                  }`}
                >
                  {appUser.email}
                </p>
              )}
            </div>
          </button>
        )}

        <div
          className={`rounded-2xl p-1.5 space-y-0.5 ${
            isDarkSidebar
              ? 'bg-[#181D23] border border-[rgba(236,231,222,0.06)]'
              : 'bg-[#FFFFFF] border border-[rgba(61,56,48,0.10)] shadow-[var(--cc-shadow-xs)]'
          }`}
        >
          <NavLink
            to="/app/billing"
            onClick={closeIfMobile}
            className={({ isActive }) =>
              `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none ${
                isDarkSidebar
                  ? isActive
                    ? 'bg-[#1F252D] text-[#ECE7DE]'
                    : 'text-[#ECE7DE] hover:bg-[#1B2027]'
                  : isActive
                  ? 'bg-[#EAE3D7]/80 text-[#3D3830]'
                  : 'text-[#3D3830] hover:bg-[#EFEAE0]/75'
              }`
            }
          >
            <Coins
              className={`h-4 w-4 shrink-0 ${
                isLowCredits
                  ? isDarkSidebar
                    ? 'text-[#E09589]'
                    : 'text-[#7A3E36]'
                  : isDarkSidebar
                  ? 'text-[#CBB894]'
                  : 'text-[#8B7355]'
              }`}
            />
            <span className="flex-1">Balance</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-mono tabular-nums ${
                isLowCredits
                  ? isDarkSidebar
                    ? 'bg-[#7A3E36]/30 text-[#F2B8AF] font-semibold'
                    : 'border border-[#7A3E36]/25 bg-[#7A3E36]/10 text-[#7A3E36] font-semibold'
                  : isDarkSidebar
                  ? 'bg-[#0B0E11] text-[#ECE7DE]'
                  : 'border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] text-[#3D3830]'
              }`}
            >
              {isLowCredits ? 'Low · ' : ''}
              <AnimatedBalanceText value={displayBalanceLabel} />
            </span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              setShowAccountSettingsModal(true);
            }}
            className={rowBase}
          >
            <Settings className={`h-4 w-4 shrink-0 ${iconTone}`} />
            <span>App settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              setShowBackupModal(true);
            }}
            className={rowBase}
          >
            <Database className={`h-4 w-4 shrink-0 ${iconTone}`} />
            <span>Data</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              setShowSupportModal(true);
            }}
            className={rowBase}
          >
            <LifeBuoy className={`h-4 w-4 shrink-0 ${iconTone}`} />
            <span>Support</span>
          </button>
        </div>

        {Boolean(appUser?.is_admin && !isPreviewMode) && (
          <div
            className={`pt-2 border-t ${
              isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
            }`}
          >
            <NavLink
              to="/app/admin"
              onClick={closeIfMobile}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none ${
                  isDarkSidebar
                    ? isActive
                      ? 'bg-[#1F252D] text-[#ECE7DE]'
                      : 'text-[#ECE7DE] hover:bg-[#1B2027]'
                    : isActive
                    ? 'bg-[#EAE3D7]/80 text-[#3D3830]'
                    : 'text-[#3D3830] hover:bg-[#EFEAE0]/75'
                }`
              }
            >
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#CBB894]' : 'text-[#8B7355]'}`}
              />
              <span>Admin</span>
            </NavLink>
          </div>
        )}

        <div
          className={`pt-2 border-t ${
            isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              closeIfMobile();
              void handleSignOut();
            }}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none cursor-pointer ${
              isDarkSidebar
                ? 'text-[#DF9689] hover:bg-[#7A3E36]/20 hover:text-[#F4C4BC]'
                : 'text-[#7A3E36] hover:bg-[#EFEAE0]/75'
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{isPreviewMode ? 'Exit Preview' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <MomentsProvider>
    <WorkspaceActivityProvider>
    <WorkspaceDirectoryProvider>
    <AppShellContext.Provider
      value={{
        openSupport: () => setShowSupportModal(true),
        openBackup: () => setShowBackupModal(true),
        openAccountSettings: () => setShowAccountSettingsModal(true),
        openMobileNav: () => {
          setMobileDrawerTab(isUnifiedWorkspaceRoute(location.pathname) ? 'chats' : 'app');
          setShowMobileNavDrawer(true);
        },
        closeMobileNav: () => setShowMobileNavDrawer(false),
        isMobileNavOpen: showMobileNavDrawer,
        mobileChatsHostEl: showMobileNavDrawer && isChatRoute && !isUnifiedWorkspace ? mobileChatsHostEl : null,
      }}
    >
      <div
        className={`relative cc-paper-atmosphere text-[#3D3830] font-sans flex overflow-x-clip ${
          isFullBleedWorkspace ? 'h-[100dvh] overflow-hidden' : 'min-h-screen md:h-[100dvh] md:overflow-hidden'
        }`}
      >
        {/* SINGLE UNIFIED SIDEBAR (desktop md+) — reversible via UNIFIED_SINGLE_SIDEBAR_ENABLED */}
        {UNIFIED_SINGLE_SIDEBAR_ENABLED && (
          <div className="hidden md:flex h-full shrink-0">
            <WorkspaceSidebar
              collapsed={!isDesktopSidebarOpen}
              isSidebarLocked={isSidebarLocked}
              onToggleCollapse={handleToggleDesktopSidebar}
              onToggleLock={handleToggleSidebarLock}
              showBrandHeader
              showNotificationBell={isFullBleedWorkspace}
              displayBalanceLabel={displayBalanceLabel}
              isLowCredits={isLowCredits}
              showAdminLink={Boolean(appUser?.is_admin && !isPreviewMode)}
              settingsPanel={renderUnifiedSettingsPanel(false)}
            />
          </div>
        )}

        {/* LEGACY DESKTOP OUTER SIDEBAR (preserved intact behind UNIFIED_SINGLE_SIDEBAR_ENABLED) */}
        {!UNIFIED_SINGLE_SIDEBAR_ENABLED && (
        <aside
          aria-label="Workspace navigation"
          data-sidebar-theme={sidebarTheme}
          className={`hidden md:flex flex-col shrink-0 h-full border-r transition-[width,background-color] duration-[180ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isDarkSidebar
              ? 'bg-[#0E1114] text-[#ECE7DE] border-[rgba(236,231,222,0.06)]'
              : 'bg-[#EFEAE0] text-[#3D3830] border-[rgba(61,56,48,0.10)] shadow-[inset_-1px_0_0_rgba(255,255,255,0.45)]'
          } ${isDesktopSidebarOpen ? 'w-[264px]' : 'w-[60px]'}`}
        >
          {/* Sidebar Top Row: Brand + Lock Pin + Hamburger Toggle */}
          <div
            className={`flex ${
              isDesktopSidebarOpen
                ? 'items-center justify-between px-3.5 py-3.5'
                : 'flex-col items-center gap-1.5 px-2 py-2.5'
            } border-b ${isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'}`}
          >
            {isDesktopSidebarOpen && (
              <Link
                to="/app/home"
                className={`font-['Plus_Jakarta_Sans',sans-serif] text-xl font-bold tracking-[-0.025em] truncate ${
                  isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                }`}
              >
                CosmicCouncil
              </Link>
            )}

            <div
              className={`flex items-center ${
                isDesktopSidebarOpen ? 'gap-1.5' : 'flex-col gap-1.5'
              } shrink-0`}
            >
              {isFullBleedWorkspace && (
                <NotificationBell placement="sidebar" isDarkSidebar={isDarkSidebar} />
              )}

              <button
                type="button"
                onClick={handleToggleDesktopSidebar}
                aria-label={isDesktopSidebarOpen ? 'Collapse navigation menu' : 'Expand navigation menu'}
                className={`p-2 rounded-[10px] active:translate-y-[0.5px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                  isDarkSidebar
                    ? 'bg-[#181D23] text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[rgba(61,56,48,0.22)] hover:bg-[#FDFBF7]'
                }`}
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
                className={`p-2 rounded-[10px] cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
                  isSidebarLocked
                    ? isDarkSidebar
                      ? 'bg-[rgba(194,176,139,0.14)] text-[#D6BF94] hover:bg-[rgba(194,176,139,0.20)]'
                      : 'border border-[#8B7355]/45 bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(61,56,48,0.06)] hover:bg-[#EFE4CF]'
                    : isDarkSidebar
                    ? 'bg-[#181D23] text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                    : 'border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF]/80 text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF] hover:border-[rgba(61,56,48,0.20)]'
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
          <SidebarProfileSwitcher collapsed={!isDesktopSidebarOpen} isDark={isDarkSidebar} />

          {/* Multi-Level Expandable Workspace Navigation */}
          <SidebarNavTree
            collapsed={!isDesktopSidebarOpen}
            isDark={isDarkSidebar}
            showAdminLink={Boolean(appUser?.is_admin && !isPreviewMode)}
            onRequestExpandSidebar={() => {
              setIsDesktopSidebarOpen(true);
              writeScopedString(APP_SIDEBAR_OPEN_KEY, chatScopeKey, 'true');
            }}
          />

          {/* Bottom Anchored Utility Controls: Profile ID, Collapsible Settings (Credits, App settings, Data, Support), Sign Out */}
          <div
            className={`mt-auto border-t px-2.5 py-3 space-y-1.5 ${
              isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
            }`}
          >
            {isPreviewMode ? (
              isDesktopSidebarOpen && (
                <div
                  className={`mb-1 rounded-xl px-3 py-2 text-[11px] ${
                    isDarkSidebar
                      ? 'bg-[#181D23] text-[#9AA2AC]'
                      : 'bg-[#F7F1E5] border border-[#B8965A]/25 text-[#5C5449]'
                  }`}
                >
                  <p className={`font-bold ${isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'}`}>
                    Design Preview Mode
                  </p>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className={`mt-1 font-semibold underline underline-offset-4 cc-focus-ring rounded cursor-pointer ${
                      isDarkSidebar ? 'text-[#D6BF94]' : 'text-[#3D3830]'
                    }`}
                  >
                    Go to Sign In
                  </button>
                </div>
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
                  } rounded-xl text-left transition-colors cursor-pointer ${
                    isDarkSidebar ? 'hover:bg-[#1B2027]' : 'hover:bg-[rgba(250,247,242,0.65)]'
                  }`}
                >
                  <UserAvatar size="sm" />
                  {isDesktopSidebarOpen && (
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-xs font-semibold ${
                          isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                        }`}
                      >
                        {getUserProfileDisplayLabel(appUser, 'Signed In')}
                      </p>
                    </div>
                  )}
                </button>
              </Tooltip>
            )}

            <div
              className={`rounded-2xl p-1 ${
                isDarkSidebar
                  ? 'bg-[#181D23]'
                  : 'bg-[#FFFFFF] border border-[rgba(61,56,48,0.10)] shadow-[var(--cc-shadow-xs)]'
              }`}
            >
              <SidebarSettingsAccordion
                id="desktop-sidebar-settings-panel"
                isOpen={isSettingsMenuOpen}
                isDark={isDarkSidebar}
              >
                <NavLink
                  to="/app/billing"
                  aria-label={isLowCredits ? 'Wallet balance (Low)' : 'Wallet balance'}
                  className={({ isActive }) =>
                    `group w-full flex items-center ${
                      isDesktopSidebarOpen ? 'gap-3 px-2.5' : 'justify-center px-0'
                    } rounded-[10px] py-2 text-[13px] cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap ${
                      isDarkSidebar
                        ? isActive
                          ? 'bg-[#1F252D] text-[#ECE7DE] font-bold'
                          : 'text-[#ECE7DE] font-semibold hover:bg-[#1B2027]'
                        : isActive
                        ? 'bg-[#EFEAE0] text-[#3D3830] font-bold'
                        : 'text-[#3D3830] font-semibold hover:bg-[#F5F1E9]'
                    }`
                  }
                >
                  <Coins
                    className={`h-4 w-4 shrink-0 ${
                      isLowCredits
                        ? isDarkSidebar
                          ? 'text-[#E09589]'
                          : 'text-[#7A3E36]'
                        : isDarkSidebar
                        ? 'text-[#CBB894]'
                        : 'text-[#5C5449]'
                    }`}
                  />
                  {isDesktopSidebarOpen && (
                    <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                      <span>Balance</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-mono tabular-nums whitespace-nowrap ${
                          isLowCredits
                            ? isDarkSidebar
                              ? 'bg-[#7A3E36]/30 text-[#F2B8AF] font-semibold'
                              : 'border border-[#7A3E36]/25 bg-[#7A3E36]/10 text-[#7A3E36] font-semibold'
                            : isDarkSidebar
                            ? 'bg-[#0B0E11] text-[#ECE7DE]'
                            : 'border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] text-[#3D3830]'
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
                  className={`${desktopActionBtnClass} !py-2 !px-2.5 ${
                    isDarkSidebar ? '!text-[#ECE7DE] hover:!bg-[#1B2027]' : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                  }`}
                >
                  <Settings className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`} />
                  {isDesktopSidebarOpen && <span>App settings</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setShowBackupModal(true)}
                  aria-label="Data"
                  className={`${desktopActionBtnClass} !py-2 !px-2.5 ${
                    isDarkSidebar ? '!text-[#ECE7DE] hover:!bg-[#1B2027]' : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                  }`}
                >
                  <Database className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`} />
                  {isDesktopSidebarOpen && <span>Data</span>}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSupportModal(true)}
                  aria-label="Support"
                  className={`${desktopActionBtnClass} !py-2 !px-2.5 ${
                    isDarkSidebar ? '!text-[#ECE7DE] hover:!bg-[#1B2027]' : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                  }`}
                >
                  <LifeBuoy className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`} />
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
                } rounded-[10px] py-2 text-[13px] font-semibold cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap cursor-pointer ${
                  isDarkSidebar
                    ? 'text-[#ECE7DE] bg-[#1F252D] hover:bg-[#262E38]'
                    : 'text-[#3D3830] bg-[rgba(250,247,242,0.85)] hover:bg-[#EFEAE0]/70'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Settings className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#CBB894]' : 'text-[#5C5449]'}`} />
                  {isDesktopSidebarOpen && <span>Settings</span>}
                </span>
                {isDesktopSidebarOpen && (
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                      isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'
                    } ${isSettingsMenuOpen ? 'rotate-180' : 'rotate-0'}`}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label={isPreviewMode ? 'Exit Preview' : 'Sign Out'}
              className={`w-full flex items-center ${
                isDesktopSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } rounded-xl py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                isDarkSidebar
                  ? 'text-[#DF9689] hover:bg-[#7A3E36]/20 hover:text-[#F4C4BC]'
                  : 'text-[#7A3E36] hover:bg-[rgba(250,247,242,0.65)]'
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {isDesktopSidebarOpen && (
                <span>{isPreviewMode ? 'Exit Preview' : 'Sign Out'}</span>
              )}
            </button>
          </div>
        </aside>
        )}

        {/* LEGACY PERSISTENT UNIFIED CHAT | APPS WORKSPACE SIDEBAR (preserved intact behind UNIFIED_SINGLE_SIDEBAR_ENABLED) */}
        {!UNIFIED_SINGLE_SIDEBAR_ENABLED && isUnifiedWorkspace && (
          <div className="hidden lg:flex h-full shrink-0">
            <WorkspaceSidebar />
          </div>
        )}

        {/* MAIN VIEWPORT AREA */}
        <div
          className={`flex-1 min-w-0 flex flex-col ${
            isFullBleedWorkspace ? 'h-full overflow-hidden' : 'md:h-full md:overflow-hidden'
          }`}
        >
          {/* Mobile Compact Top Header (hidden on full-bleed Chat & Chart Intelligence workspaces) */}
          {!isFullBleedWorkspace && (
            <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-1.5 min-[410px]:gap-2.5 border-b border-[rgba(61,56,48,0.10)] bg-[rgba(239,234,224,0.90)] backdrop-blur-md px-3 min-[410px]:px-4 py-2.5 shadow-[0_1px_4px_rgba(61,56,48,0.04)]">
              <div className="flex items-center gap-1.5 min-[410px]:gap-2.5 min-w-0 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowMobileNavDrawer(true)}
                  aria-label="Open menu"
                  className="inline-flex h-[34px] w-[34px] min-[410px]:h-9 min-[410px]:w-9 items-center justify-center rounded-[10px] border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] cc-control-transition cc-focus-ring motion-reduce:transition-none shrink-0"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <Link
                  to="/app/home"
                  className="font-['Plus_Jakarta_Sans',sans-serif] text-[15px] min-[390px]:text-[16px] sm:text-lg font-bold tracking-[-0.025em] text-[#3D3830] whitespace-nowrap shrink-0"
                >
                  CosmicCouncil
                </Link>
              </div>

              <div className="flex items-center gap-1.5 min-[410px]:gap-2 shrink-0">
                <Link
                  to="/app/billing"
                  aria-label={isLowCredits ? 'Wallet balance low' : 'Wallet balance'}
                  className={`inline-flex items-center gap-1 min-[410px]:gap-1.5 rounded-full border px-2 min-[410px]:px-2.5 py-1.5 text-[11px] min-[410px]:text-xs font-mono tabular-nums whitespace-nowrap cc-control-transition cc-focus-ring motion-reduce:transition-none ${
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
            <header className="hidden md:flex shrink-0 items-center justify-end gap-3 h-14 px-6 md:px-10 border-b border-[rgba(61,56,48,0.08)] bg-[rgba(250,247,242,0.88)] backdrop-blur-md z-20">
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
          {showMobileNavDrawer && UNIFIED_SINGLE_SIDEBAR_ENABLED && (
            <div className="fixed inset-0 z-[60] flex md:hidden">
              <div
                className="fixed inset-0 bg-[rgba(11,14,17,0.65)] backdrop-blur-[2px]"
                onClick={() => setShowMobileNavDrawer(false)}
              />
              <div className="relative z-10 flex w-[312px] max-w-[88vw] h-full shadow-[0_18px_42px_-12px_rgba(8,10,12,0.60)]">
                <WorkspaceSidebar
                  inMobileDrawer
                  showBrandHeader
                  showNotificationBell
                  onCloseMobileDrawer={() => setShowMobileNavDrawer(false)}
                  displayBalanceLabel={displayBalanceLabel}
                  isLowCredits={isLowCredits}
                  showAdminLink={Boolean(appUser?.is_admin && !isPreviewMode)}
                  settingsPanel={renderUnifiedSettingsPanel(true)}
                  onNavigate={() => setShowMobileNavDrawer(false)}
                  onPreserveMobileDrawerOnNavigate={() => {
                    suppressNextDrawerCloseRef.current = true;
                  }}
                />
              </div>
            </div>
          )}

          {/* Legacy Mobile Slide-Over Navigation Drawer (preserved intact behind UNIFIED_SINGLE_SIDEBAR_ENABLED) */}
          {showMobileNavDrawer && !UNIFIED_SINGLE_SIDEBAR_ENABLED && (
            <div className={`fixed inset-0 z-[60] flex ${isUnifiedWorkspace ? 'lg:hidden' : 'md:hidden'}`}>
              <div
                className="fixed inset-0 bg-[rgba(11,14,17,0.65)] backdrop-blur-[2px]"
                onClick={() => setShowMobileNavDrawer(false)}
              />
              <aside
                data-sidebar-theme={sidebarTheme}
                className={`relative z-10 flex w-[312px] max-w-[88vw] h-full flex-col border-r shadow-[0_18px_42px_-12px_rgba(8,10,12,0.60)] ${
                  isDarkSidebar
                    ? 'bg-[#13171B] text-[#ECE7DE] border-[rgba(236,231,222,0.06)]'
                    : 'bg-[#EFEAE0] text-[#3D3830] border-[rgba(61,56,48,0.12)]'
                }`}
              >
                <div
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b shrink-0 ${
                    isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[rgba(61,56,48,0.10)]'
                  }`}
                >
                  {isUnifiedWorkspace ? (
                    <div
                      role="tablist"
                      aria-label="Mobile drawer view"
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                          e.preventDefault();
                          setMobileDrawerTab((prev) => (prev === 'chats' ? 'app' : 'chats'));
                        }
                      }}
                      className={`flex flex-1 items-center gap-1 rounded-xl p-0.5 ${
                        isDarkSidebar
                          ? 'bg-[#0B0E11]'
                          : 'bg-[#EAE3D7]/80 border border-[#3D3830]/10'
                      }`}
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mobileDrawerTab === 'chats'}
                        onClick={() => setMobileDrawerTab('chats')}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
                          mobileDrawerTab === 'chats'
                            ? isDarkSidebar
                              ? 'cc-brass-pill'
                              : 'bg-[#FAF7F2] text-[#3D3830] shadow-[0_1px_2px_rgba(61,56,48,0.06)] border border-[#3D3830]/10'
                            : isDarkSidebar
                            ? 'text-[#9AA2AC] hover:text-[#ECE7DE]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Chat &amp; Apps
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mobileDrawerTab === 'app'}
                        onClick={() => setMobileDrawerTab('app')}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors motion-reduce:transition-none cursor-pointer ${
                          mobileDrawerTab === 'app'
                            ? isDarkSidebar
                              ? 'cc-brass-pill'
                              : 'bg-[#FAF7F2] text-[#3D3830] shadow-[0_1px_2px_rgba(61,56,48,0.06)] border border-[#3D3830]/10'
                            : isDarkSidebar
                            ? 'text-[#9AA2AC] hover:text-[#ECE7DE]'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Account
                      </button>
                    </div>
                  ) : (
                    <Link
                      to="/app/home"
                      onClick={() => setShowMobileNavDrawer(false)}
                      className={`font-['Plus_Jakarta_Sans',sans-serif] text-xl font-bold tracking-[-0.025em] truncate ${
                        isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                      }`}
                    >
                      CosmicCouncil
                    </Link>
                  )}
                  <div className="flex items-center gap-1 shrink-0">
                    {!isUnifiedWorkspace && (
                      <NotificationBell
                        placement="sidebar"
                        isDarkSidebar={isDarkSidebar}
                        onAfterNavigate={() => setShowMobileNavDrawer(false)}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setShowMobileNavDrawer(false)}
                      aria-label="Close navigation menu"
                      className={`p-1.5 rounded-full cc-control-transition cc-focus-ring motion-reduce:transition-none cursor-pointer ${
                        isDarkSidebar
                          ? 'text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                          : 'text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF]/70'
                      }`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Persistent Chat | Apps workspace sidebar inside mobile drawer */}
                {isUnifiedWorkspace && (
                  <div
                    className={
                      mobileDrawerTab === 'chats' ? 'flex-1 min-h-0 flex flex-col' : 'hidden'
                    }
                  >
                    <WorkspaceSidebar
                      inMobileDrawer
                      onNavigate={() => setShowMobileNavDrawer(false)}
                      onPreserveMobileDrawerOnNavigate={() => {
                        suppressNextDrawerCloseRef.current = true;
                      }}
                    />
                  </div>
                )}

                {/* App navigation view (kept mounted via CSS hidden when viewing Chat & Apps) */}
                <div
                  ref={setMobileChatsHostEl}
                  className={
                    !isUnifiedWorkspace || mobileDrawerTab === 'app'
                      ? 'flex-1 min-h-0 flex flex-col overflow-y-auto'
                      : 'hidden'
                  }
                >
                  {isChatRoute && (
                    <div
                      className={`flex items-center justify-between px-4 py-2.5 border-b ${
                        isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[rgba(61,56,48,0.08)]'
                      }`}
                    >
                      <Link
                        to="/app/home"
                        onClick={() => setShowMobileNavDrawer(false)}
                        className={`font-['Plus_Jakarta_Sans',sans-serif] text-lg font-bold tracking-[-0.025em] truncate ${
                          isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                        }`}
                      >
                        CosmicCouncil
                      </Link>
                      <NotificationBell
                        placement="sidebar"
                        isDarkSidebar={isDarkSidebar}
                        onAfterNavigate={() => setShowMobileNavDrawer(false)}
                      />
                    </div>
                  )}

                  <SidebarProfileSwitcher
                    isDark={isDarkSidebar}
                    onNavigate={() => setShowMobileNavDrawer(false)}
                  />

                  <SidebarNavTree
                    isDark={isDarkSidebar}
                    showAdminLink={Boolean(appUser?.is_admin && !isPreviewMode)}
                    onNavigate={() => setShowMobileNavDrawer(false)}
                    scrollActiveIntoView={showMobileNavDrawer && mobileDrawerTab === 'app'}
                  />

                <div
                  className={`mt-auto border-t p-3 space-y-1.5 ${
                    isDarkSidebar ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
                  }`}
                >
                  {!isPreviewMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileNavDrawer(false);
                        setShowAccountSettingsModal(true);
                      }}
                      className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors motion-reduce:transition-none ${
                        isDarkSidebar ? 'hover:bg-[#1B2027]' : 'hover:bg-[#FAF7F2]/70'
                      }`}
                    >
                      <UserAvatar size="sm" />
                      <span
                        className={`truncate text-xs font-semibold ${
                          isDarkSidebar ? 'text-[#ECE7DE]' : 'text-[#3D3830]'
                        }`}
                      >
                        {getUserProfileDisplayLabel(appUser, 'Signed In')}
                      </span>
                    </button>
                  )}

                  <div
                    className={`rounded-2xl p-1 ${
                      isDarkSidebar
                        ? 'bg-[#181D23]'
                        : 'bg-[#FFFFFF] border border-[rgba(61,56,48,0.10)] shadow-[var(--cc-shadow-xs)]'
                    }`}
                  >
                    <SidebarSettingsAccordion
                      id="mobile-sidebar-settings-panel"
                      isOpen={isSettingsMenuOpen}
                      isDark={isDarkSidebar}
                    >
                      <NavLink
                        to="/app/billing"
                        onClick={() => setShowMobileNavDrawer(false)}
                        className={({ isActive }) =>
                          `w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none ${
                            isDarkSidebar
                              ? isActive
                                ? 'bg-[#1F252D] text-[#ECE7DE]'
                                : 'text-[#ECE7DE] hover:bg-[#1B2027]'
                              : isActive
                              ? 'bg-[#EAE3D7]/80 text-[#3D3830]'
                              : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                          }`
                        }
                      >
                        <Coins
                          className={`h-4 w-4 shrink-0 ${
                            isLowCredits
                              ? isDarkSidebar
                                ? 'text-[#E09589]'
                                : 'text-[#7A3E36]'
                              : isDarkSidebar
                              ? 'text-[#CBB894]'
                              : 'text-[#5C5449]'
                          }`}
                        />
                        <span className="flex-1">Balance</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-mono tabular-nums ${
                            isLowCredits
                              ? isDarkSidebar
                                ? 'bg-[#7A3E36]/30 text-[#F2B8AF] font-semibold'
                                : 'border border-[#7A3E36]/25 bg-[#7A3E36]/10 text-[#7A3E36] font-semibold'
                              : isDarkSidebar
                              ? 'bg-[#0B0E11] text-[#ECE7DE]'
                              : 'border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] text-[#3D3830]'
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
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold cursor-pointer ${
                          isDarkSidebar
                            ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                            : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                        }`}
                      >
                        <Settings className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`} />
                        <span>App settings</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileNavDrawer(false);
                          setShowBackupModal(true);
                        }}
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold cursor-pointer ${
                          isDarkSidebar
                            ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                            : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                        }`}
                      >
                        <Database className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`} />
                        <span>Data</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setShowMobileNavDrawer(false);
                          setShowSupportModal(true);
                        }}
                        className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold cursor-pointer ${
                          isDarkSidebar
                            ? 'text-[#ECE7DE] hover:bg-[#1B2027]'
                            : 'text-[#3D3830] hover:bg-[#ECE7DE]'
                        }`}
                      >
                        <LifeBuoy className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'}`} />
                        <span>Support</span>
                      </button>
                    </SidebarSettingsAccordion>

                    <button
                      type="button"
                      onClick={() => setIsSettingsMenuOpen((prev) => !prev)}
                      aria-expanded={isSettingsMenuOpen}
                      aria-controls="mobile-sidebar-settings-panel"
                      className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none cursor-pointer ${
                        isDarkSidebar
                          ? 'text-[#ECE7DE] bg-[#1F252D] hover:bg-[#262E38]'
                          : 'text-[#3D3830] bg-[#FAF7F2]/75 hover:bg-[#ECE7DE]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Settings className={`h-4 w-4 shrink-0 ${isDarkSidebar ? 'text-[#CBB894]' : 'text-[#5C5449]'}`} />
                        <span>Settings</span>
                      </span>
                      <ChevronUp
                        className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                          isDarkSidebar ? 'text-[#9AA2AC]' : 'text-[#5C5449]'
                        } ${isSettingsMenuOpen ? 'rotate-180' : 'rotate-0'}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setShowMobileNavDrawer(false);
                      void handleSignOut();
                    }}
                    className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer ${
                      isDarkSidebar
                        ? 'text-[#DF9689] hover:bg-[#7A3E36]/20 hover:text-[#F4C4BC]'
                        : 'text-[#7A3E36] hover:bg-[#FAF7F2]/70'
                    }`}
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{isPreviewMode ? 'Exit Preview' : 'Sign Out'}</span>
                  </button>
                </div>
                </div>
              </aside>
            </div>
          )}

          {/* Lazy keep-alive ChatWorkspace host (preserves live SSE stream, tabs, drafts, attachments & scroll across App switches) */}
          {hasMountedChat && (
            <div
              ref={keepAliveHostRef}
              aria-hidden={!isChatRoute}
              className={
                isChatRoute
                  ? 'flex-1 min-h-0 w-full flex flex-col'
                  : 'hidden'
              }
            >
              <ChatWorkspace
                key={chatScopeKey}
                isWorkspaceVisible={isChatRoute}
                routeConversationId={chatRouteConversationId}
              />
            </div>
          )}

          {isChatRoute ? null : isFullBleedWorkspace ? (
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
                {(() => {
                  const isHomeRoute =
                    location.pathname === '/app/home' ||
                    location.pathname === '/app' ||
                    location.pathname === '/app/dashboard';
                  const isAppDetailRoute =
                    location.pathname.startsWith('/app/apps/') &&
                    location.pathname !== '/app/apps/';

                  if (isAppDetailRoute) {
                    return (
                      <div className="mb-3 sm:mb-4">
                        <button
                          type="button"
                          onClick={() => {
                            let target = '/app/apps';
                            try {
                              const savedCat = window.sessionStorage.getItem(appsLastCategoryKey);
                              if (savedCat && savedCat !== 'all') {
                                target = `/app/apps?category=${encodeURIComponent(savedCat)}`;
                              }
                              if (window.sessionStorage.getItem(appsLastSlugKey)) {
                                window.sessionStorage.setItem(appsRestoreFocusKey, '1');
                              }
                            } catch {
                              // Ignore storage errors
                            }
                            navigate(target);
                          }}
                          className="inline-flex h-7 items-center gap-1.5 rounded-lg px-1 text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back to Apps</span>
                        </button>
                      </div>
                    );
                  }

                  if (showBackToHome && !isHomeRoute) {
                    return (
                      <div className="mb-3 sm:mb-4">
                        <button
                          type="button"
                          onClick={() => navigate('/app/home')}
                          className="inline-flex h-7 items-center gap-1.5 rounded-lg px-1 text-[12px] font-semibold text-[#6A5736] hover:text-[#2D2923] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BFA980]"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Back to Home</span>
                        </button>
                      </div>
                    );
                  }

                  return null;
                })()}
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

        {/* Global Birth Chart Onboarding Popup when signed-in user has no saved profile */}
        <BirthChartModal
          isOpen={showForcedBirthChartPopup}
          title="Enter birth details to unlock"
          isFirstChart
          isPreviewMode={false}
          getAccessToken={getAccessToken}
          onClose={() => setProfilePromptDismissedPath(location.pathname)}
          onCreated={(createdProfile) => {
            setProfilePromptDismissedPath(null);
            setProfilePromptReady(false);
            if (activeProfileCtx) {
              activeProfileCtx.setActiveProfileId(createdProfile.id);
              void activeProfileCtx.refreshProfiles();
            }
            try {
              window.dispatchEvent(
                new CustomEvent('cc-onboarding-profile-ready', {
                  detail: { profile: createdProfile },
                })
              );
            } catch {
              // Non-fatal
            }
          }}
        />

        <WorkspaceActivityDock
          hideDesktopFloating={
            UNIFIED_SINGLE_SIDEBAR_ENABLED ? isDesktopSidebarOpen : isUnifiedWorkspace
          }
        />
        {!isFullBleedWorkspace && <FloatingScrollControls scrollContainerRef={mainScrollRef} />}
        <PendingOnboardingHydrator />
      </div>
    </AppShellContext.Provider>
    </WorkspaceDirectoryProvider>
    </WorkspaceActivityProvider>
    </MomentsProvider>
  );
};

export default AppLayout;
