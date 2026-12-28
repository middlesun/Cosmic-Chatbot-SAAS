import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MessageSquare, Sparkles, X } from 'lucide-react';
import { useWorkspaceActivity } from './WorkspaceActivityContext';
import { useSidebarTheme } from '../../lib/sidebarTheme';

/**
 * Lightweight live return & status dock shown ONLY while background Chat
 * streaming or Mini-App generations are active/completed outside the active view.
 */
interface WorkspaceActivityDockProps {
  hideDesktopFloating?: boolean;
}

const WorkspaceActivityDock: React.FC<WorkspaceActivityDockProps> = ({
  hideDesktopFloating = false,
}) => {
  const { chatActivity, appRuns, dismissAppRun } = useWorkspaceActivity();
  const location = useLocation();
  const navigate = useNavigate();
  const isDark = useSidebarTheme() === 'dark_obsidian';

  const isOnChat = location.pathname.startsWith('/app/chat');
  const showChatCard = !isOnChat && (chatActivity.isStreaming || chatActivity.completedUnread);

  const visibleAppRuns = appRuns.filter((run) => {
    const viewingThisApp = location.pathname === `/app/apps/${run.appSlug}`;
    if (run.status === 'running') return !viewingThisApp;
    return !run.viewed && !viewingThisApp;
  });

  if (!showChatCard && visibleAppRuns.length === 0) {
    return null;
  }

  const cardBase = isDark
    ? 'bg-[#211E1A] text-[#F4EFE6] border-[#38332C] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.65)]'
    : 'bg-[#FFFFFF] text-[#3D3830] border-[#3D3830]/15 shadow-[0_12px_30px_-12px_rgba(61,56,48,0.22)]';

  const subText = isDark ? 'text-[#B0A799]' : 'text-[#6E665B]';

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)] sm:max-w-xs ${
        hideDesktopFloating ? 'lg:hidden' : ''
      }`}
    >
      {showChatCard && (
        <button
          type="button"
          onClick={() =>
            navigate(
              chatActivity.conversationId
                ? `/app/chat/${chatActivity.conversationId}`
                : '/app/chat'
            )
          }
          className={`pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-transform hover:-translate-y-0.5 cursor-pointer ${cardBase}`}
        >
          <span
            className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              isDark ? 'bg-[#332D24] text-[#DFC592]' : 'bg-[#F5EFE4] text-[#8B6A37]'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            {chatActivity.isStreaming ? (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#B8965A] ring-2 ring-[#211E1A] animate-pulse" />
            ) : (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#5A8F6B] ring-2 ring-[#211E1A]" />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12.5px] font-semibold leading-tight">
              {chatActivity.label}
            </span>
            <span className={`block text-[11px] leading-tight mt-0.5 ${subText}`}>
              {chatActivity.isStreaming ? 'Writing your response…' : 'Reply ready · Tap to return'}
            </span>
          </span>
        </button>
      )}

      {visibleAppRuns.slice(0, 3).map((run) => {
        const qs = new URLSearchParams();
        if (run.profileId) qs.set('profileId', run.profileId);
        if (run.partnerProfileId) qs.set('partnerProfileId', run.partnerProfileId);
        const queryString = qs.toString();
        const targetUrl = queryString
          ? `/app/apps/${run.appSlug}?${queryString}`
          : `/app/apps/${run.appSlug}`;
        return (
          <div
            key={run.runKey}
            className={`pointer-events-auto flex items-center gap-2 rounded-2xl border px-3 py-2 ${cardBase}`}
          >
            <button
              type="button"
              onClick={() => navigate(targetUrl)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                  run.status === 'error'
                    ? isDark
                      ? 'bg-[#3A2320] text-[#E69A8E]'
                      : 'bg-[#FBF1EE] text-[#9E4A3E]'
                    : run.status === 'ready'
                    ? isDark
                      ? 'bg-[#223328] text-[#8AC49A]'
                      : 'bg-[#EEF6F0] text-[#3E724D]'
                    : isDark
                    ? 'bg-[#332D24] text-[#DFC592]'
                    : 'bg-[#F5EFE4] text-[#8B6A37]'
                }`}
              >
                {run.status === 'running' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : run.status === 'ready' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1 truncate text-[12.5px] font-semibold leading-tight">
                  <Sparkles className="h-3 w-3 shrink-0 opacity-75" />
                  <span className="truncate">{run.appTitle}</span>
                </span>
                <span className={`block truncate text-[11px] leading-tight mt-0.5 ${subText}`}>
                  {run.status === 'running'
                    ? 'Generating in background…'
                    : run.status === 'ready'
                    ? 'Analysis ready · Open'
                    : 'Could not finish · View'}
                </span>
              </span>
            </button>
            {run.status !== 'running' && (
              <button
                type="button"
                aria-label={`Dismiss ${run.appTitle} status`}
                onClick={() => dismissAppRun(run.runKey)}
                className={`rounded-lg p-1 transition-colors cursor-pointer ${
                  isDark
                    ? 'text-[#8C8375] hover:bg-[#2F2B24] hover:text-[#F4EFE6]'
                    : 'text-[#8B8275] hover:bg-[#F3EDE3] hover:text-[#3D3830]'
                }`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default WorkspaceActivityDock;
