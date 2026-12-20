import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Compass,
  Loader2,
  RefreshCw,
  X,
} from 'lucide-react';
import { useAuth, type AstrologyMode } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import ChartViewer, {
  type CompiledChartJson,
  type DailyTransitsPayload,
  type NatalTruthDossierClient,
} from './ChartViewer';
import { PREVIEW_CHART_JSON, PREVIEW_DAILY_TRANSITS } from './previewFixtures';

interface CachedBirthChartPayload {
  chart: CompiledChartJson;
  dailyTransits: DailyTransitsPayload | null;
  gender: string | null;
  dossier: NatalTruthDossierClient | null;
}

const chatBirthChartCache = new Map<string, CachedBirthChartPayload>();

export interface ChatBirthChartDrawerProps {
  isOpen: boolean;
  profileId: string | null;
  profileLabel?: string | null;
  initialMode?: AstrologyMode;
  onClose: () => void;
}

export const ChatBirthChartDrawer: React.FC<ChatBirthChartDrawerProps> = ({
  isOpen,
  profileId,
  profileLabel,
  initialMode = 'vedic',
  onClose,
}) => {
  const { isPreviewMode, getAccessToken } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();

  const [payload, setPayload] = useState<CachedBirthChartPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadChart = useCallback(
    async (force = false) => {
      if (!profileId) {
        setPayload(null);
        setError('Select a birth profile to view its chart.');
        return;
      }

      if (isPreviewMode) {
        setPayload({
          chart: PREVIEW_CHART_JSON,
          dailyTransits: PREVIEW_DAILY_TRANSITS,
          gender: 'male',
          dossier: null,
        });
        setError(null);
        return;
      }

      if (!force && chatBirthChartCache.has(profileId)) {
        setPayload(chatBirthChartCache.get(profileId) ?? null);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const token = await getAccessToken();
        if (!token) {
          setError('Please sign in again to load your birth chart.');
          return;
        }
        const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = (await res.json().catch(() => ({}))) as {
          profile?: {
            chart_json?: CompiledChartJson | null;
            gender?: string | null;
            natal_truth_dossier_json?: NatalTruthDossierClient | null;
          };
          dailyTransits?: DailyTransitsPayload | null;
          error?: string;
        };

        if (!res.ok || !data.profile?.chart_json) {
          setError(data.error || 'Unable to load this birth chart right now.');
          return;
        }

        const nextPayload: CachedBirthChartPayload = {
          chart: data.profile.chart_json,
          dailyTransits: data.dailyTransits ?? null,
          gender: data.profile.gender ?? null,
          dossier: data.profile.natal_truth_dossier_json ?? null,
        };
        chatBirthChartCache.set(profileId, nextPayload);
        setPayload(nextPayload);
      } catch {
        setError('Unable to load this birth chart right now.');
      } finally {
        setLoading(false);
      }
    },
    [profileId, isPreviewMode, getAccessToken]
  );

  useEffect(() => {
    if (!isOpen) return;
    void loadChart();
  }, [isOpen, loadChart]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label="Birth Chart"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close birth chart"
        onClick={onClose}
        className="fixed inset-0 bg-[#1F1C18]/35 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Drawer Panel */}
      <div className="relative z-10 flex h-full w-full max-w-5xl flex-col bg-[#FAF7F2] shadow-[-24px_0_64px_-24px_rgba(31,28,24,0.28)] border-l border-[#3D3830]/12">
        {/* Clean Header */}
        <header className="flex items-center justify-between gap-3 border-b border-[#3D3830]/10 bg-[#FDFBF7]/95 backdrop-blur-md px-4 sm:px-6 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="h-4 w-4 text-[#B8965A] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-cc-display text-sm sm:text-base font-semibold text-[#3D3830] truncate leading-tight">
                {profileLabel ? `${profileLabel} — Birth Chart` : 'Birth Chart'}
              </h2>
              <p className="text-[11px] text-[#8B8275] leading-tight hidden sm:block">
                Lagna, Navamsa, planets, dashas &amp; key placements
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/app/birth-chart"
              onClick={() => {
                if (profileId && activeProfileCtx?.setActiveProfileId) {
                  activeProfileCtx.setActiveProfileId(profileId);
                }
                onClose();
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-2.5 py-1.5 text-[11.5px] font-medium text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors whitespace-nowrap"
            >
              <span className="hidden sm:inline">Full page</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#8B8275]" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close birth chart drawer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Main Birth Chart Body */}
        <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6">
          {loading ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-sm text-[#5C5449]">
              <Loader2 className="h-6 w-6 animate-spin text-[#B8965A]" />
              <span>Loading birth chart…</span>
            </div>
          ) : error ? (
            <div className="mx-auto max-w-md rounded-2xl border border-[#7A3E36]/20 bg-[#F9F1EE] p-5 text-center space-y-3 mt-8">
              <AlertCircle className="h-6 w-6 text-[#7A3E36] mx-auto" />
              <p className="text-sm text-[#5C5449]">{error}</p>
              <button
                type="button"
                onClick={() => void loadChart(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          ) : payload ? (
            <ChartViewer
              chart={payload.chart}
              dailyTransits={payload.dailyTransits}
              initialMode={initialMode}
              profileId={profileId || undefined}
              gender={payload.gender}
              dossier={payload.dossier}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ChatBirthChartDrawer;
