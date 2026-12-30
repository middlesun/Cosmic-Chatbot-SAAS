import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BookmarkCheck,
  CheckCheck,
  Compass,
  Gift,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  formatRelativeTimestamp,
  sanitizeInternalRoute,
  useNotifications,
  type UserNotificationItem,
} from './MomentsProvider';
import { AppButton, SkeletonBlock } from './ui/primitives';

export interface NotificationBellProps {
  /** Layout anchor mode: desktop top header, desktop sidebar (full-bleed routes), or mobile compact header */
  placement?: 'header' | 'sidebar' | 'mobile-header';
  /** Optional dark styling when mounted inside the Dark Obsidian sidebar */
  isDarkSidebar?: boolean;
  /** Callback invoked after navigating to a notification route (e.g. closing mobile nav drawer) */
  onAfterNavigate?: () => void;
  className?: string;
}

export function renderNotificationEventIcon(eventKey: string): {
  icon: React.ReactNode;
  wrapperClass: string;
} {
  switch (eventKey) {
    case 'account.created':
      return {
        icon: <Sparkles className="h-4 w-4 text-[#DFC592]" />,
        wrapperClass: 'bg-[#2A2621] border-[#B8965A]/35',
      };
    case 'chart.saved':
      return {
        icon: <BookmarkCheck className="h-4 w-4 text-[#8B7355]" />,
        wrapperClass: 'bg-[#F7F1E5] border-[rgba(184,150,90,0.28)]',
      };
    case 'chart.activated':
      return {
        icon: <Sparkles className="h-4 w-4 text-[#B8965A]" />,
        wrapperClass: 'bg-[#F7F1E5] border-[rgba(184,150,90,0.38)]',
      };
    case 'chart.preparation.completed':
      return {
        icon: <Compass className="h-4 w-4 text-[#8B7355]" />,
        wrapperClass: 'bg-[#F7F1E5] border-[rgba(184,150,90,0.35)]',
      };
    case 'chart.preparation.failed':
    case 'consultation.failed':
      return {
        icon: <AlertCircle className="h-4 w-4 text-[#7A3E36]" />,
        wrapperClass: 'bg-[#F9EFEA] border-[#7A3E36]/25',
      };
    case 'consultation.published':
      return {
        icon: <Sparkles className="h-4 w-4 text-[#DFC592]" />,
        wrapperClass: 'bg-[#2A2621] border-[#B8965A]/35',
      };
    case 'consultation.extended':
      return {
        icon: <RefreshCw className="h-4 w-4 text-[#5C5449]" />,
        wrapperClass: 'bg-[#EFEAE0] border-[rgba(61,56,48,0.12)]',
      };
    case 'wallet.topup.online':
    case 'wallet.topup.manual':
    case 'refund.completed':
      return {
        icon: <Wallet className="h-4 w-4 text-[#2D6A4F]" />,
        wrapperClass: 'bg-[#2D6A4F]/10 border-[#2D6A4F]/25',
      };
    case 'wallet.bonus.granted':
    case 'referral.reward.granted':
      return {
        icon: <Gift className="h-4 w-4 text-[#B8965A]" />,
        wrapperClass: 'bg-[#F7F1E5] border-[rgba(184,150,90,0.34)]',
      };
    case 'chart.deleted':
      return {
        icon: <Trash2 className="h-4 w-4 text-[#6E665B]" />,
        wrapperClass: 'bg-[#EFEAE0] border-[rgba(61,56,48,0.12)]',
      };
    case 'account.deletion.requested':
      return {
        icon: <ShieldCheck className="h-4 w-4 text-[#5C5449]" />,
        wrapperClass: 'bg-[#EFEAE0] border-[rgba(61,56,48,0.12)]',
      };
    default:
      return {
        icon: <Bell className="h-4 w-4 text-[#5C5449]" />,
        wrapperClass: 'bg-[#EFEAE0] border-[rgba(61,56,48,0.12)]',
      };
  }
}

export function formatUnreadBadgeCount(count: number): string {
  if (count <= 0) return '';
  if (count > 99) return '99+';
  return String(count);
}

const NotificationBell: React.FC<NotificationBellProps> = ({
  placement = 'header',
  isDarkSidebar = false,
  onAfterNavigate,
  className = '',
}) => {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
    markAllRead,
    isPreviewMode,
  } = useNotifications();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [nudgeKey, setNudgeKey] = useState(0);
  const [desktopPos, setDesktopPos] = useState<{
    top: number;
    left?: number;
    right?: number;
    maxHeight: number;
  } | null>(null);
  const prevUnreadRef = useRef<number>(unreadCount);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const desktopPopoverRef = useRef<HTMLDivElement | null>(null);
  const mobileSheetRef = useRef<HTMLDivElement | null>(null);

  // Gentle bell nudge only when unread count actually increases
  useEffect(() => {
    if (unreadCount > prevUnreadRef.current && prevUnreadRef.current >= 0) {
      setNudgeKey((k) => k + 1);
    }
    prevUnreadRef.current = unreadCount;
  }, [unreadCount]);

  // Anchor desktop popover via fixed coordinates in a portal so sidebar overflow/backdrop-filter never clips it
  useLayoutEffect(() => {
    if (!isOpen) {
      setDesktopPos(null);
      return;
    }
    const updatePosition = () => {
      const btn = triggerRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const panelWidth = Math.min(380, vw - 24);
      const margin = 12;

      if (placement === 'sidebar') {
        const preferredLeft = rect.right + 10;
        const left =
          preferredLeft + panelWidth <= vw - margin
            ? preferredLeft
            : Math.max(margin, vw - panelWidth - margin);
        const top = Math.max(margin, Math.min(rect.top, vh - Math.min(500, vh - margin * 2) - margin));
        setDesktopPos({
          top,
          left,
          maxHeight: Math.max(240, vh - top - margin),
        });
      } else {
        const right = Math.max(margin, vw - rect.right);
        const top = Math.max(margin, rect.bottom + 8);
        setDesktopPos({
          top,
          right,
          maxHeight: Math.max(240, vh - top - margin),
        });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, placement]);

  // Close on outside click & Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (wrapperRef.current?.contains(target)) return;
      if (desktopPopoverRef.current?.contains(target)) return;
      if (mobileSheetRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (next && !isPreviewMode) {
      void refresh({ silent: notifications.length > 0 });
    }
  };

  const handleItemClick = (item: UserNotificationItem) => {
    if (!item.read_at && !isPreviewMode) {
      void markRead(item.id);
    }
    const route = sanitizeInternalRoute(item.action_url);
    setIsOpen(false);
    if (route) {
      navigate(route);
      onAfterNavigate?.();
    }
  };

  const handleViewAll = () => {
    setIsOpen(false);
    navigate('/app/account?tab=activity');
    onAfterNavigate?.();
  };

  const badgeText = formatUnreadBadgeCount(unreadCount);

  const inboxContent = (
    <div className="flex flex-col max-h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-[rgba(61,56,48,0.10)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#3D3830] truncate">
            Notifications
          </h2>
          {unreadCount > 0 && (
            <span className="inline-flex items-center rounded-full bg-[#B8965A]/15 border border-[#B8965A]/30 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#5C4928]">
              {unreadCount} new
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isPreviewMode && unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1.5 text-[11.5px] font-semibold text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EFEAE0]/75 cc-control-transition cc-btn-press cc-focus-ring cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark all read</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close notifications"
            className="p-1.5 rounded-full text-[#6E665B] hover:text-[#3D3830] hover:bg-[#EFEAE0]/75 cc-control-transition cc-focus-ring cursor-pointer md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Feed */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain max-h-[62dvh] md:max-h-[380px]">
        {isPreviewMode ? (
          <div className="px-5 py-10 text-center flex flex-col items-center">
            <span className="h-11 w-11 rounded-full bg-[#EFEAE0] border border-[rgba(61,56,48,0.10)] flex items-center justify-center text-[#8B7355]">
              <Bell className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-bold text-[#3D3830]">Preview mode inbox</p>
            <p className="mt-1 text-xs text-[#6E665B] max-w-[240px] leading-relaxed">
              Sign in to receive live chart updates, completed consultations, and account confirmations.
            </p>
            <AppButton
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => {
                setIsOpen(false);
                navigate('/app/login');
                onAfterNavigate?.();
              }}
            >
              Go to Sign In
            </AppButton>
          </div>
        ) : loading && notifications.length === 0 ? (
          <div className="p-4 space-y-3" aria-label="Loading notifications">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="flex items-start gap-3">
                <SkeletonBlock rounded="md" className="h-9 w-9 shrink-0" />
                <div className="flex-1 space-y-2 pt-0.5 min-w-0">
                  <SkeletonBlock rounded="sm" className="h-3.5 w-3/4" />
                  <SkeletonBlock rounded="sm" className="h-3 w-full" />
                  <SkeletonBlock rounded="sm" className="h-2.5 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="px-5 py-9 text-center flex flex-col items-center">
            <span className="h-10 w-10 rounded-full bg-[#F9EFEA] border border-[#7A3E36]/20 flex items-center justify-center text-[#7A3E36]">
              <AlertCircle className="h-4.5 w-4.5" />
            </span>
            <p className="mt-3 text-sm font-bold text-[#3D3830]">Couldn’t load notifications</p>
            <p className="mt-1 text-xs text-[#6E665B] max-w-[240px] leading-relaxed">{error}</p>
            <AppButton
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => void refresh()}
              leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Retry
            </AppButton>
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-11 text-center flex flex-col items-center">
            <span className="h-11 w-11 rounded-full bg-[#EFEAE0] border border-[rgba(61,56,48,0.10)] flex items-center justify-center text-[#8B7355]">
              <Bell className="h-5 w-5" />
            </span>
            <p className="mt-3 text-sm font-bold text-[#3D3830]">You’re all caught up</p>
            <p className="mt-1 text-xs text-[#6E665B] max-w-[230px] leading-relaxed">
              Chart milestones, consultations, and wallet updates will appear right here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[rgba(61,56,48,0.08)]" role="list">
            {notifications.slice(0, 20).map((item) => {
              const isUnread = !item.read_at;
              const { icon, wrapperClass } = renderNotificationEventIcon(item.event_key);
              const relative = formatRelativeTimestamp(item.created_at);
              const hasRoute = Boolean(sanitizeInternalRoute(item.action_url));

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`w-full flex items-start gap-3 px-4 py-3.5 text-left cc-control-transition cc-focus-ring cursor-pointer min-w-0 ${
                      isUnread
                        ? 'bg-[#F7F1E5]/62 hover:bg-[#F7F1E5]/90'
                        : 'bg-[#FFFFFF] hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <span
                      className={`h-9 w-9 rounded-[11px] border flex items-center justify-center shrink-0 mt-0.5 ${wrapperClass}`}
                    >
                      {icon}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-[13px] leading-snug line-clamp-2 ${
                            isUnread
                              ? 'font-bold text-[#3D3830]'
                              : 'font-semibold text-[#5C5449]'
                          }`}
                        >
                          {item.title}
                        </p>
                        {isUnread && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 rounded-full bg-[#B8965A] shrink-0 mt-1.5"
                          />
                        )}
                      </div>

                      {item.body && (
                        <p className="mt-0.5 text-xs text-[#6E665B] leading-relaxed line-clamp-2">
                          {item.body}
                        </p>
                      )}

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#6E665B]">
                        <span className="tabular-nums">{relative}</span>
                        {hasRoute && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#8B7355]">
                            Open
                            <ArrowRight className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-[rgba(61,56,48,0.10)] bg-[#FAF7F2]/80 px-4 py-2.5 shrink-0 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:pb-2.5">
        <button
          type="button"
          onClick={handleViewAll}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold text-[#3D3830] hover:bg-[#EFEAE0]/75 cc-control-transition cc-btn-press cc-focus-ring cursor-pointer"
        >
          <span>View all activity</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#8B7355]" />
        </button>
      </div>
    </div>
  );

  return (
    <div ref={wrapperRef} className={`relative shrink-0 ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
        }
        className={`relative inline-flex items-center justify-center rounded-[10px] border cc-control-transition cc-btn-press cc-focus-ring motion-reduce:transition-none cursor-pointer shrink-0 ${
          placement === 'mobile-header'
            ? 'h-9 w-9'
            : 'p-2'
        } ${
          isDarkSidebar
            ? isOpen
              ? 'border-transparent bg-[#332D24] text-[#DFC592]'
              : 'border-transparent bg-[#26231F] text-[#F4EFE6] hover:bg-[#2F2B24]'
            : isOpen
            ? 'border-[#B8965A]/55 bg-[#F7F1E5] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_6px_rgba(61,56,48,0.08)]'
            : 'border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(61,56,48,0.05)] hover:border-[rgba(61,56,48,0.24)] hover:bg-[#FDFBF7]'
        }`}
      >
        <Bell
          key={nudgeKey}
          className={`h-4 w-4 ${nudgeKey > 0 ? 'cc-bell-nudge' : ''}`}
        />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className={`absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B8965A] text-[#FAF7F2] text-[10px] font-bold tabular-nums leading-none flex items-center justify-center border-[1.5px] shadow-[0_1px_3px_rgba(27,25,22,0.3)] ${
              isDarkSidebar ? 'border-[#1B1916]' : 'border-[#FAF7F2]'
            }`}
          >
            {badgeText}
          </span>
        )}
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            {/* Mobile Full-Width Pure White Sheet (<768px — zero overflow on 375px) */}
            <div className="md:hidden fixed inset-0 z-[95] flex flex-col justify-end">
              <div
                className="fixed inset-0 bg-[#25221E]/45 backdrop-blur-xs"
                onClick={() => setIsOpen(false)}
                aria-hidden="true"
              />
              <div
                ref={mobileSheetRef}
                role="dialog"
                aria-modal="true"
                aria-label="Notifications"
                className="relative z-10 w-full max-w-full max-h-[82dvh] rounded-t-[24px] bg-[#FFFFFF] border-t border-[rgba(61,56,48,0.12)] shadow-[0_-12px_36px_-10px_rgba(37,34,30,0.28)] overflow-hidden flex flex-col animate-cc-sheet-up"
              >
                <div className="flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
                  <span className="h-1 w-9 rounded-full bg-[#D6CEC2]" />
                </div>
                {inboxContent}
              </div>
            </div>

            {/* Desktop Pure White Dropdown Popover (>=768px, fixed via portal to escape sidebar clipping) */}
            {desktopPos && (
              <div
                ref={desktopPopoverRef}
                role="dialog"
                aria-label="Notifications"
                style={{
                  top: `${desktopPos.top}px`,
                  left: desktopPos.left !== undefined ? `${desktopPos.left}px` : undefined,
                  right: desktopPos.right !== undefined ? `${desktopPos.right}px` : undefined,
                  maxHeight: `${desktopPos.maxHeight}px`,
                }}
                className="hidden md:flex flex-col fixed z-[95] w-[380px] max-w-[calc(100vw-2rem)] rounded-[20px] bg-[#FFFFFF] border border-[rgba(61,56,48,0.12)] shadow-[var(--cc-highlight-top),var(--cc-shadow-float)] overflow-hidden animate-cc-dropdown-down"
              >
                {inboxContent}
              </div>
            )}
          </>,
          document.body
        )}
    </div>
  );
};

export default NotificationBell;
