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
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        isExpanded
          ? 'grid-rows-[1fr] opacity-100'
          : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      }`}
    >
      <div className="overflow-hidden min-h-0">
        <div
          className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            isExpanded ? 'translate-y-0' : '-translate-y-1.5'
          } ${
            depth === 0
              ? 'space-y-0.5 pt-0.5 pb-1'
              : `ml-[27px] pl-2 border-l space-y-0.5 pt-0.5 pb-1 ${
                  isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
                }`
          }`}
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

  const renderLeafLink = (node: SidebarLinkNode, depth: number) => {
    const active = isSidebarLinkActive(
      node,
      location.pathname,
      location.search,
      location.hash
    );

    const iconClass = (isActiveItem: boolean) =>
      `h-4 w-4 shrink-0 ${
        isDark
          ? isActiveItem
            ? 'text-[#CBB894]'
            : 'text-[#9AA2AC] group-hover:text-[#ECE7DE]'
          : 'text-[#8B7355]'
      }`;

    if (collapsed && depth === 0) {
      return (
        <Tooltip key={node.id} content={node.label} placement="right" className="w-full">
          <Link
            to={node.to}
            onClick={onNavigate}
            aria-label={node.label}
            aria-current={active ? 'page' : undefined}
            data-nav-active={active ? 'true' : undefined}
            className={`group w-full flex items-center justify-center px-0 rounded-[10px] py-2.5 cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap ${
              active
                ? isDark
                  ? 'bg-[#1F252D] text-[#ECE7DE]'
                  : 'bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.07)] border border-[rgba(61,56,48,0.12)]'
                : isDark
                ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                : 'text-[#5C5449] hover:bg-[rgba(255,255,255,0.65)] hover:text-[#3D3830] border border-transparent'
            }`}
          >
            {renderSidebarIcon(node.icon, iconClass(active))}
          </Link>
        </Tooltip>
      );
    }

    const paddingClass =
      depth === 0
        ? 'px-3 py-2 text-[13px]'
        : depth === 1
        ? 'pl-6 pr-2.5 py-1.5 text-[12.5px]'
        : 'pl-2.5 pr-2 py-1.5 text-[12.5px]';

    const weightClass = active
      ? 'font-bold'
      : depth <= 1
      ? 'font-semibold'
      : 'font-medium';

    return (
      <Link
        key={node.id}
        to={node.to}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        data-nav-active={active ? 'true' : undefined}
        className={`group w-full flex items-center ${depth === 0 ? 'gap-2.5' : 'gap-2'} rounded-[10px] cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap ${paddingClass} ${weightClass} ${
          active
            ? isDark
              ? 'bg-[#1F252D] text-[#ECE7DE]'
              : 'bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.07)] border border-[rgba(61,56,48,0.12)]'
            : depth === 0
            ? isDark
              ? 'text-[#ECE7DE]/90 hover:bg-[#1B2027] hover:text-[#ECE7DE]'
              : 'text-[#3D3830] hover:bg-[rgba(255,255,255,0.65)] border border-transparent'
            : isDark
            ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
            : 'text-[#5C5449] hover:bg-[#FFFFFF]/60 hover:text-[#3D3830] border border-transparent'
        }`}
      >
        {depth === 0 && node.icon && renderSidebarIcon(node.icon, iconClass(active))}
        {depth >= 1 && (
          <span
            aria-hidden="true"
            className={`shrink-0 rounded-full transition-colors motion-reduce:transition-none ${
              depth === 1 ? 'h-1.5 w-1.5' : 'h-1 w-1'
            } ${
              active
                ? isDark
                  ? 'bg-[#D6BF94]'
                  : 'bg-[#B8965A]'
                : isDark
                ? 'bg-[rgba(154,162,172,0.55)] group-hover:bg-[#CBB894]'
                : 'bg-[rgba(110,102,91,0.65)] group-hover:bg-[#5C5449]'
            }`}
          />
        )}
        <span className="whitespace-nowrap">{node.label}</span>
      </Link>
    );
  };

  const renderTreeNode = (node: SidebarTreeNode, depth: number): React.ReactNode => {
    if (node.kind === 'link') {
      return renderLeafLink(node, depth);
    }

    const isDirectlyActive = isSidebarGroupDirectlyActive(
      node,
      location.pathname,
      location.search,
      location.hash
    );
    const hasActiveDescendant = activeAncestorSet.has(node.id);

    const groupIconClass = (isActiveItem: boolean) =>
      `h-4 w-4 shrink-0 ${
        isDark
          ? isActiveItem
            ? 'text-[#CBB894]'
            : 'text-[#9AA2AC] group-hover:text-[#ECE7DE] group-hover/link:text-[#ECE7DE]'
          : 'text-[#8B7355]'
      }`;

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
            className={`group w-full flex items-center justify-center px-0 rounded-[10px] py-2.5 cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap cursor-pointer ${
              isRailActive
                ? isDark
                  ? 'bg-[#1F252D] text-[#ECE7DE]'
                  : 'bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.07)] border border-[rgba(61,56,48,0.12)]'
                : isDark
                ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                : 'text-[#5C5449] hover:bg-[rgba(255,255,255,0.65)] hover:text-[#3D3830] border border-transparent'
            }`}
          >
            {renderSidebarIcon(node.icon, groupIconClass(isRailActive))}
          </button>
        </Tooltip>
      );
    }

    const isExpanded = expandedGroupIds.has(node.id);
    const showSolidPill =
      (!isExpanded && (isDirectlyActive || hasActiveDescendant)) ||
      (isExpanded && isDirectlyActive && !hasActiveDescendant);

    const linkPaddingClass =
      depth === 0
        ? 'pl-3 pr-1 py-2 text-[13px]'
        : depth === 1
        ? 'pl-6 pr-1 py-1.5 text-[12.5px]'
        : 'pl-2.5 pr-1 py-1.5 text-[12.5px]';

    const groupWeightClass =
      showSolidPill || isDirectlyActive
        ? 'font-bold'
        : depth <= 1
        ? 'font-semibold'
        : hasActiveDescendant
        ? 'font-semibold'
        : 'font-medium';

    const panelId = `sidebar-group-panel-${node.id}`;

    const groupBullet = depth >= 1 && (
      <span
        aria-hidden="true"
        className={`shrink-0 rounded-full transition-colors motion-reduce:transition-none ${
          depth === 1 ? 'h-1.5 w-1.5' : 'h-1 w-1'
        } ${
          isDirectlyActive || hasActiveDescendant
            ? isDark
              ? 'bg-[#D6BF94]'
              : 'bg-[#B8965A]'
            : isDark
            ? 'bg-[rgba(154,162,172,0.55)] group-hover/link:bg-[#CBB894]'
            : 'bg-[rgba(110,102,91,0.65)] group-hover/link:bg-[#5C5449]'
        }`}
      />
    );

    return (
      <div key={node.id} className="space-y-0.5">
        <div
          data-nav-active={showSolidPill ? 'true' : undefined}
          className={`w-full flex items-stretch rounded-[10px] cc-control-transition motion-reduce:transition-none whitespace-nowrap ${groupWeightClass} ${
            showSolidPill
              ? isDark
                ? 'bg-[#1F252D] text-[#ECE7DE]'
                : 'bg-[#FFFFFF] text-[#3D3830] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.07)] border border-[rgba(61,56,48,0.12)]'
              : hasActiveDescendant
              ? isDark
                ? 'text-[#ECE7DE]'
                : 'border border-transparent text-[#3D3830]'
              : depth === 0
              ? isDark
                ? 'text-[#ECE7DE]/90'
                : 'border border-transparent text-[#3D3830]'
              : isDark
              ? 'text-[#9AA2AC]'
              : 'border border-transparent text-[#5C5449]'
          }`}
        >
          {node.to ? (
            <Link
              to={node.to}
              onClick={onNavigate}
              aria-current={isDirectlyActive ? 'page' : undefined}
              className={`group/link flex-1 min-w-0 flex items-center ${
                depth === 0 ? 'gap-2.5' : 'gap-2'
              } rounded-l-xl transition-colors motion-reduce:transition-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CBB894] focus-visible:ring-inset ${linkPaddingClass} ${
                showSolidPill
                  ? isDark
                    ? 'text-[#ECE7DE] hover:bg-[#262E38]'
                    : 'text-[#3D3830] hover:bg-[#ECE7DE]/60'
                  : hasActiveDescendant || depth === 0
                  ? isDark
                    ? 'text-[#ECE7DE]/90 hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                    : 'text-[#3D3830] hover:bg-[rgba(250,247,242,0.65)]'
                  : isDark
                  ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                  : 'text-[#5C5449] hover:bg-[#FAF7F2]/60 hover:text-[#3D3830]'
              }`}
            >
              {depth === 0 && node.icon && renderSidebarIcon(node.icon, groupIconClass(showSolidPill || isDirectlyActive))}
              {groupBullet}
              <span className="whitespace-nowrap">{node.label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => toggleGroup(node.id)}
              className={`group/link flex-1 min-w-0 flex items-center ${
                depth === 0 ? 'gap-2.5' : 'gap-2'
              } rounded-l-xl text-left transition-colors motion-reduce:transition-none whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CBB894] focus-visible:ring-inset ${linkPaddingClass} ${
                showSolidPill
                  ? isDark
                    ? 'text-[#ECE7DE]'
                    : 'text-[#3D3830]'
                  : hasActiveDescendant || depth === 0
                  ? isDark
                    ? 'text-[#ECE7DE]/90 hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                    : 'text-[#3D3830] hover:bg-[rgba(250,247,242,0.65)]'
                  : isDark
                  ? 'text-[#9AA2AC] hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                  : 'text-[#5C5449] hover:bg-[#FAF7F2]/60 hover:text-[#3D3830]'
              }`}
            >
              {depth === 0 && node.icon && renderSidebarIcon(node.icon, groupIconClass(showSolidPill || isDirectlyActive))}
              {groupBullet}
              <span className="whitespace-nowrap">{node.label}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleGroup(node.id)}
            aria-expanded={isExpanded}
            aria-controls={panelId}
            aria-label={isExpanded ? `Collapse ${node.label}` : `Expand ${node.label}`}
            className={`shrink-0 w-9 flex items-center justify-center rounded-r-xl transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CBB894] focus-visible:ring-inset ${
              isDark
                ? showSolidPill
                  ? 'text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#262E38]'
                  : 'text-[#9AA2AC] hover:text-[#ECE7DE] hover:bg-[#1B2027]'
                : showSolidPill
                ? 'text-[#6E665B] hover:text-[#3D3830] hover:bg-[#EFEAE0]/60'
                : 'text-[#6E665B] hover:text-[#3D3830] hover:bg-[#FFFFFF]/75'
            }`}
          >
            <ChevronRight
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                isExpanded
                  ? isDark
                    ? 'rotate-90 text-[#ECE7DE]'
                    : 'rotate-90 text-[#3D3830]'
                  : 'rotate-0'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <SidebarAccordion id={panelId} isExpanded={isExpanded} depth={depth} isDark={isDark}>
          {node.children.map((child) => renderTreeNode(child, depth + 1))}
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
          : 'flex-1 overflow-y-auto px-2.5 py-2 space-y-2'
      } ${collapsed ? 'no-scrollbar' : ''}`}
    >
      {/* Top Standalone Shortcuts */}
      {schema.topShortcuts.length > 0 && (
        <div className="space-y-0.5">
          {schema.topShortcuts.map((item) => renderLeafLink(item, 0))}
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
                ? `pt-2.5 mt-2 border-t ${
                    isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
                  }`
                : ''
            }`}
          >
            {!collapsed && (
              <p
                className={`px-3 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap ${
                  isDark ? 'text-[#9AA2AC]' : 'text-[#6E665B]'
                }`}
              >
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.children.map((node) => renderTreeNode(node, 0))}
            </div>
          </div>
        );
      })}

      {/* Bottom About CosmicCouncil Group */}
      {schema.bottomGroups.length > 0 && (
        <div
          className={`pt-2.5 mt-2 border-t space-y-0.5 ${
            isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
          }`}
        >
          {schema.bottomGroups.map((node) => renderTreeNode(node, 0))}
        </div>
      )}

      {/* Conditional Admin Panel Link */}
      {showAdminLink && (
        <div
          className={`pt-2 mt-2 border-t ${
            isDark ? 'border-[rgba(236,231,222,0.06)]' : 'border-[#3D3830]/10'
          }`}
        >
          <Tooltip content={collapsed ? 'Admin panel' : undefined} placement="right" className="w-full">
            <NavLink
              to="/app/admin"
              onClick={onNavigate}
              aria-label="Admin"
              className={({ isActive }) =>
                `group w-full flex items-center ${
                  collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
                } rounded-[10px] py-2 text-[13px] cc-control-transition cc-focus-ring motion-reduce:transition-none whitespace-nowrap ${
                  isActive
                    ? isDark
                      ? 'bg-[#1F252D] text-[#ECE7DE] font-bold'
                      : 'bg-[#FFFFFF] text-[#3D3830] font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_1px_3px_rgba(61,56,48,0.07)] border border-[rgba(61,56,48,0.12)]'
                    : isDark
                    ? 'text-[#9AA2AC] font-semibold hover:bg-[#1B2027] hover:text-[#ECE7DE]'
                    : 'text-[#5C5449] font-semibold border border-transparent hover:bg-[rgba(255,255,255,0.65)] hover:text-[#3D3830]'
                }`
              }
            >
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${isDark ? 'text-[#CBB894]' : 'text-[#8B7355]'}`}
              />
              {!collapsed && <span className="whitespace-nowrap">Admin</span>}
            </NavLink>
          </Tooltip>
        </div>
      )}
    </nav>
  );
};

export default SidebarNavTree;
