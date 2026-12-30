import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronRight,
  Clock,
  Compass,
  HeartHandshake,
  Home,
  Info,
  LayoutGrid,
  MessageSquare,
  NotebookPen,
  Orbit,
  Play,
  PlaySquare,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import Tooltip from '../Tooltip';
import { useAuth } from '../AuthContext';
import {
  normalizeStorageScope,
  readScopedString,
  writeScopedString,
} from '../../../lib/scopedStorage';
import {
  SIDEBAR_NAV_SCHEMA,
  findActiveAncestorGroupIds,
  isSidebarGroupDirectlyActive,
  isSidebarLinkActive,
  type SidebarGroupNode,
  type SidebarIconName,
  type SidebarLinkNode,
  type SidebarNavSchema,
  type SidebarTreeNode,
} from './sidebarNavSchema';

const SIDEBAR_EXPANDED_GROUPS_KEY = 'cc_sidebar_expanded_groups_v1';

function readStoredExpandedGroups(scopeKey: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = readScopedString(SIDEBAR_EXPANDED_GROUPS_KEY, scopeKey);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

function writeStoredExpandedGroups(scopeKey: string, ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    writeScopedString(SIDEBAR_EXPANDED_GROUPS_KEY, scopeKey, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

function renderSidebarIcon(icon: SidebarIconName | undefined, className = 'h-4 w-4 shrink-0 text-[#8B7355]') {
  switch (icon) {
    case 'home':
      return <Home className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'play-square':
      return <PlaySquare className={className} />;
    case 'message-square':
      return <MessageSquare className={className} />;
    case 'users':
      return <Users className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'orbit':
      return <Orbit className={className} />;
    case 'heart-handshake':
      return <HeartHandshake className={className} />;
    case 'layout-grid':
      return <LayoutGrid className={className} />;
    case 'scroll-text':
      return <ScrollText className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'notebook-pen':
      return <NotebookPen className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'bookmark':
      return <Bookmark className={className} />;
    case 'info':
      return <Info className={className} />;
    default:
      return null;
  }
}

function getSidebarOrbClass(isDark: boolean, isActive: boolean, size: 'md' | 'sm' | 'rail' = 'md'): string {
  const dims =
    size === 'rail'
      ? 'h-9 w-9 rounded-[10px]'
      : size === 'sm'
      ? 'h-[26px] w-[26px] rounded-[7px]'
      : 'h-8 w-8 rounded-[9px]';
  if (isDark) {
    return `flex ${dims} shrink-0 items-center justify-center cc-glass-orb cc-sidebar-orb ${
      isActive
        ? 'cc-sidebar-orb-active text-[#E6D1A5]'
        : 'text-[#8D949E] group-hover:text-[#D5C096] group-hover/link:text-[#D5C096]'
    }`;
  }
  return `flex ${dims} shrink-0 items-center justify-center cc-glass-orb-light cc-sidebar-orb-light ${
    isActive
      ? 'cc-sidebar-orb-light-active text-[#6E5327]'
      : 'text-[#7E6B4C] group-hover:text-[#5B492D] group-hover/link:text-[#5B492D]'
  }`;
}

interface SidebarAccordionProps {
  id: string;
  isExpanded: boolean;
  depth: number;
  isDark?: boolean;
  children: React.ReactNode;
}

const SidebarAccordion: React.FC<SidebarAccordionProps> = ({
  id,
  isExpanded,
  depth,
  isDark = false,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    (el as HTMLDivElement & { inert: boolean }).inert = !isExpanded;
  }, [isExpanded]);

  return (
    <div
      id={id}
      ref={containerRef}
      aria-hidden={!isExpanded}
      className={`grid transition-[grid-template-rows,opacity] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isExpanded
          ? 'grid-rows-[1fr] opacity-100'
          : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      }`}
    >
      <div className="overflow-hidden min-h-0">
        <div
          className={`transition-transform duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isExpanded ? 'translate-y-0' : '-translate-y-1.5'
          } ${
            depth === 0
              ? `mt-1 mb-1.5 rounded-xl p-1.5 space-y-0.5 ${
                  isDark ? 'cc-sidebar-subwell-dark' : 'cc-sidebar-subwell-light'
                }`
              : `ml-3 mt-1 mb-1 rounded-lg p-1 space-y-0.5 ${
                  isDark ? 'bg-[#0B0F13]/55' : 'bg-[#DED5C5]/45'
                }`
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export interface SidebarCollapseRegionProps {
  id?: string;
  isExpanded: boolean;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}

/**
 * Shared smooth grid-rows accordion used across Home, Chat, and Apps sidebar sections
 * so expand/collapse easing, opacity fade, slide, and inert handling stay identical everywhere.
 */
export const SidebarCollapseRegion: React.FC<SidebarCollapseRegionProps> = ({
  id,
  isExpanded,
  className = '',
  innerClassName = '',
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    (el as HTMLDivElement & { inert: boolean }).inert = !isExpanded;
  }, [isExpanded]);

  return (
    <div
      id={id}
      ref={containerRef}
      aria-hidden={!isExpanded}
      className={`grid transition-[grid-template-rows,opacity] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isExpanded
          ? 'grid-rows-[1fr] opacity-100'
          : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      } ${className}`}
    >
      <div className="overflow-hidden min-h-0">
        <div
          className={`transition-transform duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isExpanded ? 'translate-y-0' : '-translate-y-1.5'
          } ${innerClassName}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export interface SidebarNavTreeProps {
  schema?: SidebarNavSchema;
  collapsed?: boolean;
  isDark?: boolean;
  showAdminLink?: boolean;
  onNavigate?: () => void;
  /** Called when a user clicks an expandable icon in collapsed desktop rail mode */
  onRequestExpandSidebar?: () => void;
  /** True when inside mobile drawer so active item scrolls into view on open */
  scrollActiveIntoView?: boolean;
  /** True when embedded inside an outer scrollable sidebar container */
  embedded?: boolean;
}

const SidebarNavTree: React.FC<SidebarNavTreeProps> = ({
  schema = SIDEBAR_NAV_SCHEMA,
  collapsed = false,
  isDark = false,
  showAdminLink = false,
  onNavigate,
  onRequestExpandSidebar,
  scrollActiveIntoView = false,
  embedded = false,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { appUser, session, isPreviewMode } = useAuth();
  const scopeKey = normalizeStorageScope(appUser?.id || session?.user?.id, isPreviewMode);
  const navRef = useRef<HTMLElement | null>(null);

  const [expandedGroupIds, setExpandedGroupIds] = useState<Set<string>>(() =>
    readStoredExpandedGroups(scopeKey)
  );

  useEffect(() => {
    setExpandedGroupIds(readStoredExpandedGroups(scopeKey));
  }, [scopeKey]);

  const activeAncestors = useMemo(
    () =>
      findActiveAncestorGroupIds(
        schema,
        location.pathname,
        location.search,
        location.hash
      ),
    [schema, location.pathname, location.search, location.hash]
  );

  // Scroll active link into view when mobile drawer opens
  useEffect(() => {
    if (!scrollActiveIntoView) return;
    const timer = window.setTimeout(() => {
      const container = navRef.current;
      if (!container) return;
      const activeEl = container.querySelector('[data-nav-active="true"]');
      if (activeEl && 'scrollIntoView' in activeEl) {
        (activeEl as HTMLElement).scrollIntoView({ block: 'nearest' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [scrollActiveIntoView, location.pathname, location.search, location.hash]);

  const toggleGroup = useCallback(
    (groupId: string) => {
      setExpandedGroupIds((prev) => {
        const next = new Set(prev);
        if (next.has(groupId)) {
          next.delete(groupId);
        } else {
          next.add(groupId);
        }
        writeStoredExpandedGroups(scopeKey, next);
        return next;
      });
    },
    [scopeKey]
  );

  const handleCollapsedGroupClick = useCallback(
    (group: SidebarGroupNode) => {
      if (group.to) {
        navigate(group.to);
      } else if (onRequestExpandSidebar) {
        setExpandedGroupIds((prev) => {
          const next = new Set(prev);
          next.add(group.id);
          writeStoredExpandedGroups(scopeKey, next);
          return next;
        });
        onRequestExpandSidebar();
      }
    },
    [navigate, onRequestExpandSidebar, scopeKey]
  );

  const activeAncestorSet = useMemo(() => new Set(activeAncestors), [activeAncestors]);

  const renderLeafLink = (
    node: SidebarLinkNode,
    depth: number,
    animIndex = 0,
    parentExpanded = false
  ) => {
    const active = isSidebarLinkActive(
      node,
      location.pathname,
      location.search,
      location.hash
    );

    if (collapsed && depth === 0) {
      return (
        <Tooltip key={node.id} content={node.label} placement="right" className="w-full">
          <Link
            to={node.to}
            onClick={onNavigate}
            aria-label={node.label}
            aria-current={active ? 'page' : undefined}
            data-nav-active={active ? 'true' : undefined}
            className="group w-full flex items-center justify-center py-0.5 cc-focus-ring rounded-[11px] whitespace-nowrap"
          >
            <span className={getSidebarOrbClass(isDark, active, 'rail')}>
              {renderSidebarIcon(node.icon, 'h-[15px] w-[15px] shrink-0')}
            </span>
          </Link>
        </Tooltip>
      );
    }

    const paddingClass =
      depth === 0
        ? 'min-h-[44px] px-2 py-1.5 text-[14px]'
        : depth === 1
        ? 'min-h-[38px] px-2 py-1.5 text-[13.5px]'
        : 'min-h-[36px] px-2 py-1 text-[13px]';

    const weightClass = active ? 'font-bold' : 'font-semibold';
    const subEnterClass = depth >= 1 && parentExpanded ? 'cc-sidebar-sub-item-open' : '';

    return (
      <Link
        key={node.id}
        to={node.to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        data-nav-active={active ? 'true' : undefined}
        style={
          depth >= 1 && parentExpanded
            ? { animationDelay: `${Math.min(animIndex * 24, 120)}ms` }
            : undefined
        }
        className={`group cc-sidebar-row cc-focus-ring w-full flex items-center ${
          depth === 0 ? 'gap-2.5 rounded-xl' : 'gap-2.5 rounded-[9px]'
        } whitespace-nowrap ${paddingClass} ${weightClass} ${subEnterClass} ${
          active
            ? isDark
              ? 'cc-sidebar-row-active-dark'
              : 'bg-[#FFFFFF] text-[#2F2A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)] border border-[rgba(61,56,48,0.12)]'
            : depth === 0
            ? isDark
              ? 'text-[#B5AEA3] hover:bg-[#191E26]/85 hover:text-[#F2ECE0]'
              : 'text-[#4C453B] hover:bg-[rgba(255,255,255,0.68)] hover:text-[#2F2A22] border border-transparent'
            : isDark
            ? 'text-[#9F988D] hover:bg-[#191F27]/90 hover:text-[#EDE6D9]'
            : 'text-[#5A5247] hover:bg-[#FFFFFF]/70 hover:text-[#2F2A22] border border-transparent'
        }`}
      >
        {depth === 0 && node.icon && (
          <span className={getSidebarOrbClass(isDark, active, 'md')}>
            {renderSidebarIcon(node.icon, 'h-[15px] w-[15px] shrink-0')}
          </span>
        )}
        {depth >= 1 && node.icon && (
          <span className={getSidebarOrbClass(isDark, active, 'sm')}>
            {renderSidebarIcon(node.icon, 'h-[13px] w-[13px] shrink-0')}
          </span>
        )}
        {depth >= 1 && !node.icon && (
          <span
            aria-hidden="true"
            className="flex h-[18px] w-[18px] shrink-0 items-center justify-center"
          >
            <span
              className={`rounded-full transition-[background-color,transform,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                active
                  ? isDark
                    ? 'h-1.5 w-1.5 bg-[#D6BF94] shadow-[0_0_8px_rgba(214,191,148,0.55)]'
                    : 'h-1.5 w-1.5 bg-[#A68449]'
                  : isDark
                  ? 'h-1 w-1 bg-[rgba(158,152,142,0.45)] group-hover:scale-125 group-hover:bg-[#CBB894]'
                  : 'h-1 w-1 bg-[rgba(110,102,91,0.50)] group-hover:scale-125 group-hover:bg-[#5C5449]'
              }`}
            />
          </span>
        )}
        <span className="truncate whitespace-nowrap">{node.label}</span>
      </Link>
    );
  };

  const renderTreeNode = (
    node: SidebarTreeNode,
    depth: number,
    animIndex = 0,
    parentExpanded = false
  ): React.ReactNode => {
    if (node.kind === 'link') {
      return renderLeafLink(node, depth, animIndex, parentExpanded);
    }

    const isDirectlyActive = isSidebarGroupDirectlyActive(
      node,
      location.pathname,
      location.search,
      location.hash
    );
    const hasActiveDescendant = activeAncestorSet.has(node.id);

    if (collapsed && depth === 0) {
      const isRailActive = isDirectlyActive || hasActiveDescendant;
      return (
        <Tooltip key={node.id} content={node.label} placement="right" className="w-full">
          <button
            type="button"
            onClick={() => handleCollapsedGroupClick(node)}
            aria-label={node.label}
            aria-current={isDirectlyActive ? 'page' : undefined}
            data-nav-active={isRailActive ? 'true' : undefined}
            className="group w-full flex items-center justify-center py-0.5 rounded-[11px] cc-focus-ring whitespace-nowrap cursor-pointer"
          >
            <span className={getSidebarOrbClass(isDark, isRailActive, 'rail')}>
              {renderSidebarIcon(node.icon, 'h-[15px] w-[15px] shrink-0')}
            </span>
          </button>
        </Tooltip>
      );
    }

    const isExpanded = expandedGroupIds.has(node.id);
    const showSolidPill =
      (!isExpanded && (isDirectlyActive || hasActiveDescendant)) ||
      (isExpanded && isDirectlyActive && !hasActiveDescendant);
    const isOrbHighlighted = showSolidPill || isDirectlyActive || hasActiveDescendant;

    const linkPaddingClass =
      depth === 0
        ? 'min-h-[44px] pl-2 pr-1 py-1.5 text-[14px]'
        : depth === 1
        ? 'min-h-[38px] pl-2 pr-1 py-1.5 text-[13.5px]'
        : 'min-h-[36px] pl-2 pr-1 py-1 text-[13px]';

    const groupWeightClass =
      showSolidPill || isDirectlyActive || hasActiveDescendant ? 'font-bold' : 'font-semibold';

    const panelId = `sidebar-group-panel-${node.id}`;
    const subEnterClass = depth >= 1 && parentExpanded ? 'cc-sidebar-sub-item-open' : '';

    const groupBullet = depth >= 1 && !node.icon && (
      <span
        aria-hidden="true"
        className="flex h-[18px] w-[18px] shrink-0 items-center justify-center"
      >
        <span
          className={`rounded-full transition-[background-color,transform,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isDirectlyActive || hasActiveDescendant
              ? isDark
                ? 'h-1.5 w-1.5 bg-[#D6BF94] shadow-[0_0_8px_rgba(214,191,148,0.55)]'
                : 'h-1.5 w-1.5 bg-[#A68449]'
              : isDark
              ? 'h-1 w-1 bg-[rgba(158,152,142,0.45)] group-hover/link:scale-125 group-hover/link:bg-[#CBB894]'
              : 'h-1 w-1 bg-[rgba(110,102,91,0.50)] group-hover/link:scale-125 group-hover/link:bg-[#5C5449]'
          }`}
        />
      </span>
    );

    return (
      <div
        key={node.id}
        className={subEnterClass}
        style={
          depth >= 1 && parentExpanded
            ? { animationDelay: `${Math.min(animIndex * 24, 120)}ms` }
            : undefined
        }
      >
        <div
          data-nav-active={showSolidPill ? 'true' : undefined}
          className={`cc-sidebar-row w-full flex items-stretch ${
            depth === 0 ? 'rounded-xl' : 'rounded-[9px]'
          } whitespace-nowrap ${groupWeightClass} ${
            showSolidPill
              ? isDark
                ? 'cc-sidebar-row-active-dark'
                : 'bg-[#FFFFFF] text-[#2F2A22] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)] border border-[rgba(61,56,48,0.12)]'
              : hasActiveDescendant
              ? isDark
                ? 'text-[#EFE8DA]'
                : 'border border-transparent text-[#2F2A22]'
              : depth === 0
              ? isDark
                ? 'text-[#B5AEA3]'
                : 'border border-transparent text-[#4C453B]'
              : isDark
              ? 'text-[#9F988D]'
              : 'border border-transparent text-[#5A5247]'
          }`}
        >
          {node.to ? (
            <Link
              to={node.to}
              onClick={onNavigate}
              aria-current={isDirectlyActive ? 'page' : undefined}
              className={`group/link flex-1 min-w-0 flex items-center gap-2.5 rounded-l-xl transition-colors duration-[200ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CBB894] focus-visible:ring-inset ${linkPaddingClass} ${
                showSolidPill
                  ? isDark
                    ? 'text-[#F5F0E6] hover:bg-[#232A35]/70'
                    : 'text-[#2F2A22] hover:bg-[#ECE7DE]/55'
                  : hasActiveDescendant
                  ? isDark
                    ? 'text-[#E8E1D4] hover:bg-[#191E26]/85 hover:text-[#F5F0E6]'
                    : 'text-[#2F2A22] hover:bg-[rgba(250,247,242,0.65)]'
                  : depth === 0
                  ? isDark
                    ? 'hover:bg-[#191E26]/85 hover:text-[#EAE3D7]'
                    : 'hover:bg-[rgba(255,255,255,0.65)] hover:text-[#2F2A22]'
                  : isDark
                  ? 'hover:bg-[#191F27]/90 hover:text-[#E4DDD0]'
                  : 'hover:bg-[#FFFFFF]/65 hover:text-[#2F2A22]'
              }`}
            >
              {depth === 0 && node.icon && (
                <span className={getSidebarOrbClass(isDark, isOrbHighlighted, 'md')}>
                  {renderSidebarIcon(node.icon, 'h-[15px] w-[15px] shrink-0')}
                </span>
              )}
              {depth >= 1 && node.icon && (
                <span className={getSidebarOrbClass(isDark, isOrbHighlighted, 'sm')}>
                  {renderSidebarIcon(node.icon, 'h-[13px] w-[13px] shrink-0')}
                </span>
              )}
              {groupBullet}
              <span className="truncate whitespace-nowrap">{node.label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => toggleGroup(node.id)}
              className={`group/link flex-1 min-w-0 flex items-center gap-2.5 rounded-l-xl text-left transition-colors duration-[200ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CBB894] focus-visible:ring-inset ${linkPaddingClass} ${
                showSolidPill
                  ? isDark
                    ? 'text-[#F5F0E6]'
                    : 'text-[#2F2A22]'
                  : hasActiveDescendant
                  ? isDark
                    ? 'text-[#E8E1D4] hover:bg-[#191E26]/85 hover:text-[#F5F0E6]'
                    : 'text-[#2F2A22] hover:bg-[rgba(250,247,242,0.65)]'
                  : depth === 0
                  ? isDark
                    ? 'hover:bg-[#191E26]/85 hover:text-[#EAE3D7]'
                    : 'hover:bg-[rgba(255,255,255,0.65)] hover:text-[#2F2A22]'
                  : isDark
                  ? 'hover:bg-[#191F27]/90 hover:text-[#E4DDD0]'
                  : 'hover:bg-[#FFFFFF]/65 hover:text-[#2F2A22]'
              }`}
            >
              {depth === 0 && node.icon && (
                <span className={getSidebarOrbClass(isDark, isOrbHighlighted, 'md')}>
                  {renderSidebarIcon(node.icon, 'h-[15px] w-[15px] shrink-0')}
                </span>
              )}
              {depth >= 1 && node.icon && (
                <span className={getSidebarOrbClass(isDark, isOrbHighlighted, 'sm')}>
                  {renderSidebarIcon(node.icon, 'h-[13px] w-[13px] shrink-0')}
                </span>
              )}
              {groupBullet}
              <span className="truncate whitespace-nowrap">{node.label}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleGroup(node.id)}
            aria-expanded={isExpanded}
            aria-controls={panelId}
            aria-label={isExpanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
            className={`shrink-0 w-9 flex items-center justify-center rounded-r-xl transition-colors duration-[200ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CBB894] focus-visible:ring-inset ${
              isDark
                ? showSolidPill
                  ? 'text-[#A69F92] hover:text-[#E6D1A5] hover:bg-[#232A35]/70'
                  : 'text-[#736E64] hover:text-[#D5C096] hover:bg-[#191E26]/85'
                : showSolidPill
                ? 'text-[#6E665B] hover:text-[#2F2A22] hover:bg-[#EFEAE0]/60'
                : 'text-[#7D7468] hover:text-[#2F2A22] hover:bg-[#FFFFFF]/75'
            }`}
          >
            <ChevronRight
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isExpanded
                  ? isDark
                    ? 'rotate-90 text-[#D6BF94]'
                    : 'rotate-90 text-[#7A5F32]'
                  : 'rotate-0'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <SidebarAccordion id={panelId} isExpanded={isExpanded} depth={depth} isDark={isDark}>
          {node.children.map((child, idx) => renderTreeNode(child, depth + 1, idx, isExpanded))}
        </SidebarAccordion>
      </div>
    );
  };

  return (
    <nav
      ref={navRef}
      aria-label="Primary sidebar navigation"
      className={`${
        embedded || (schema.topShortcuts.length === 0 && schema.bottomGroups.length === 0)
          ? 'px-0 py-0 space-y-2'
          : 'flex-1 overflow-y-auto cc-sidebar-scroll px-2.5 py-2 space-y-2'
      } ${collapsed ? 'no-scrollbar' : ''}`}
    >
      {/* Top Standalone Shortcuts — scrollable area above EXPLORE YOUR CHART with hidden scrollbar */}
      {schema.topShortcuts.length > 0 && (
        <div className="max-h-[268px] overflow-y-auto no-scrollbar space-y-0.5 pr-0.5">
          {schema.topShortcuts.map((item, idx) => renderLeafLink(item, 0, idx, false))}
        </div>
      )}

      {/* Labeled Domain Sections */}
      {schema.sections.map((section, sectionIdx) => {
        const showDivider = sectionIdx > 0 || schema.topShortcuts.length > 0;
        return (
          <div
            key={section.id}
            className={`space-y-1 ${
              showDivider
                ? `pt-3.5 mt-2.5 border-t ${
                    isDark ? 'border-[rgba(204,187,152,0.08)]' : 'border-[#3D3830]/10'
                  }`
                : ''
            }`}
          >
            {!collapsed && (
              <p
                className={`px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap ${
                  isDark ? 'text-[#726C63]' : 'text-[#7A7165]'
                }`}
              >
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.children.map((node, idx) => renderTreeNode(node, 0, idx, false))}
            </div>
          </div>
        );
      })}

      {/* Bottom About CosmicCouncil Group */}
      {schema.bottomGroups.length > 0 && (
        <div
          className={`pt-3 mt-2.5 border-t space-y-0.5 ${
            isDark ? 'border-[rgba(204,187,152,0.08)]' : 'border-[#3D3830]/10'
          }`}
        >
          {schema.bottomGroups.map((node, idx) => renderTreeNode(node, 0, idx, false))}
        </div>
      )}

      {/* Conditional Admin Panel Link */}
      {showAdminLink && (
        <div
          className={`pt-2.5 mt-2.5 border-t ${
            isDark ? 'border-[rgba(204,187,152,0.08)]' : 'border-[#3D3830]/10'
          }`}
        >
          <Tooltip content={collapsed ? 'Admin panel' : undefined} placement="right" className="w-full">
            <NavLink
              to="/app/admin"
              onClick={onNavigate}
              aria-label="Admin"
              className={({ isActive }) =>
                `group cc-sidebar-row cc-focus-ring w-full flex items-center ${
                  collapsed
                    ? 'justify-center px-0 py-0.5 rounded-[11px]'
                    : 'gap-2.5 px-2 py-1.5 min-h-[44px] rounded-xl text-[14px]'
                } whitespace-nowrap ${
                  collapsed
                    ? ''
                    : isActive
                    ? isDark
                      ? 'cc-sidebar-row-active-dark font-bold'
                      : 'bg-[#FFFFFF] text-[#2F2A22] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.08)] border border-[rgba(61,56,48,0.12)]'
                    : isDark
                    ? 'text-[#B5AEA3] font-semibold hover:bg-[#191E26]/85 hover:text-[#F2ECE0]'
                    : 'text-[#4C453B] font-semibold border border-transparent hover:bg-[rgba(255,255,255,0.68)] hover:text-[#2F2A22]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={getSidebarOrbClass(isDark, isActive, collapsed ? 'rail' : 'md')}>
                    <ShieldCheck className="h-[15px] w-[15px] shrink-0" />
                  </span>
                  {!collapsed && <span className="whitespace-nowrap">Admin</span>}
                </>
              )}
            </NavLink>
          </Tooltip>
        </div>
      )}
    </nav>
  );
};

export default SidebarNavTree;
