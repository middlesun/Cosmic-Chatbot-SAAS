import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import CustomDatePicker from '../CustomDatePicker';

interface PortableExportStatus {
  profileId: string;
  profileLabel: string;
  packVersion: string;
  pricing: {
    packCredits: number;
    packUsdSuggested: number;
    temporalRefreshCredits: number;
  };
  isNatalUnlocked: boolean;
  unlockedTemporalDates: string[];
  snapshotReady: boolean;
  hasTemporalForToday: boolean;
  todayIso: string;
  userCreditsBalance: number;
  defaultIncludeCoordinates: boolean;
  sectionsSummary: Array<{ id: string; title: string; detail: string }>;
}

interface PortableExportDelivery {
  ok: boolean;
  markdown: string;
  filename: string;
  starterPrompt: string;
  creditsCharged: number;
  idempotentRedownload: boolean;
  cacheReused: boolean;
  includesTemporal: boolean;
  targetDateIso: string | null;
  redactedItemsCount: number;
  stats: {
    bytes: number;
    words: number;
    lines: number;
    estimatedTokens: number;
  };
}

interface PortableExportModalProps {
  profileId: string;
  profileLabel: string;
  onClose: () => void;
}

const DEFAULT_STARTER_PROMPT = `Read the attached CosmicCouncil Portable AI Chart Pack (.md).
- Treat §0–§4 as deterministic chart calculations; treat this instruction header separately from chart facts.
- Honor I01 non-subtraction: keep Support (S / T_S) and Constraint (C / T_C) strictly separate.
- Never invent overall scalar scores or event probability percentages (K10 non-composite rule).
- Respect Q08 birth-time sensitivity buckets, Rahu/Ketu null Shadbala/AV isolation, and [S]/[D]/[U] reliability tags.`;

function triggerMarkdownDownload(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const PortableExportModal: React.FC<PortableExportModalProps> = ({
  profileId,
  profileLabel,
  onClose,
}) => {
  const { getAccessToken, refreshUser, isPreviewMode } = useAuth();
  const [activeTab, setActiveTab] = useState<'full' | 'temporal'>('full');
  const [status, setStatus] = useState<PortableExportStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [includeCoordinates, setIncludeCoordinates] = useState(false);
  const [targetDateIso, setTargetDateIso] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [lastStarterPrompt, setLastStarterPrompt] = useState<string>(DEFAULT_STARTER_PROMPT);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setError(null);
    if (isPreviewMode) {
      setStatus({
        profileId,
        profileLabel,
        packVersion: 'portable_md.v2',
        pricing: { packCredits: 2500, packUsdSuggested: 24, temporalRefreshCredits: 250 },
        isNatalUnlocked: false,
        unlockedTemporalDates: [],
        snapshotReady: false,
        hasTemporalForToday: false,
        todayIso: new Date().toISOString().slice(0, 10),
        userCreditsBalance: 0,
        defaultIncludeCoordinates: false,
        sectionsSummary: [
          {
            id: '§0',
            title: 'Conventions & Birth Foundation',
            detail: 'Ayanamsa, True/Mean node convention, house frames, and birth-time precision.',
          },
          {
            id: '§1',
            title: 'Chart Bedrock',
            detail: 'Planets, dignities, Vargas, Shadbala, Ashtakavarga, houses, KP, and Dashas.',
          },
          {
            id: '§2',
            title: 'Yogas, Doshas & Reconciliations',
            detail: 'Relational structure, configuration modifiers, conflict checks, and interned dictionary.',
          },
          {
            id: '§3',
            title: 'Domain Deliverability & K10 Verdicts',
            detail: 'Pre-adjudicated 9-domain evidence with non-composite epistemic rules.',
          },
          {
            id: '§4',
            title: 'Temporal Layer (T01–T08 + K09)',
            detail: 'Active Dashas, Gochar transits, multi-clock convergence, and refreshable target dates.',
          },
        ],
      });
      setLoadingStatus(false);
      return;
    }

    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/intelligence/profiles/${encodeURIComponent(profileId)}/portable-export/status`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load export availability.');
      } else {
        setStatus(data as PortableExportStatus);
        if (typeof data.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.todayIso)) {
          setTargetDateIso(data.todayIso);
        }
      }
    } catch {
      setError('Network error while checking export availability.');
    } finally {
      setLoadingStatus(false);
    }
  }, [getAccessToken, isPreviewMode, profileId, profileLabel]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleDownloadFull = async () => {
    if (isPreviewMode) {
      setError('Sign in to unlock and download your Portable AI Chart (.md) file.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/intelligence/profiles/${encodeURIComponent(profileId)}/portable-export/natal`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            includeCoordinates,
            targetDateIso: status?.todayIso || undefined,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not assemble Portable AI Chart (.md).');
        return;
      }
      const delivery = data as PortableExportDelivery;
      triggerMarkdownDownload(delivery.markdown, delivery.filename);
      if (delivery.starterPrompt) {
        setLastStarterPrompt(delivery.starterPrompt);
      }
      setNotice(
        delivery.idempotentRedownload
          ? `Downloaded ${delivery.filename} (${formatBytes(delivery.stats.bytes)}, ~${delivery.stats.estimatedTokens.toLocaleString()} tokens) · Free re-download (0 credits).`
          : `Unlocked & downloaded ${delivery.filename} (${formatBytes(delivery.stats.bytes)}) · ${delivery.creditsCharged.toLocaleString()} credits used. Future re-downloads are free.`
      );
      void refreshUser();
      void loadStatus();
    } catch {
      setError('Network error during export. Any unused charge is automatically refunded.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadTemporal = async () => {
    if (isPreviewMode) {
      setError('Sign in to generate a Future-Date Temporal Refresh (.md) file.');
      return;
    }
    if (!targetDateIso || !/^\d{4}-\d{2}-\d{2}$/.test(targetDateIso)) {
      setError('Please pick a valid target date first.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(
        `/api/intelligence/profiles/${encodeURIComponent(profileId)}/portable-export/temporal`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            targetDateIso,
            includeCoordinates,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not generate Temporal Refresh (.md).');
        return;
      }
      const delivery = data as PortableExportDelivery;
      triggerMarkdownDownload(delivery.markdown, delivery.filename);
      setNotice(
        delivery.idempotentRedownload
          ? `Downloaded ${delivery.filename} (${formatBytes(delivery.stats.bytes)}) · Free re-download (0 credits).`
          : `Generated & downloaded ${delivery.filename} (${formatBytes(delivery.stats.bytes)}) · ${delivery.creditsCharged.toLocaleString()} credits used.`
      );
      void refreshUser();
      void loadStatus();
    } catch {
      setError('Network error during temporal refresh. Any deducted credits are refunded automatically.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyStarterPrompt = async () => {
    try {
      await navigator.clipboard.writeText(lastStarterPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setError('Clipboard access was blocked by your browser.');
    }
  };

  const isSelectedDateUnlocked = Boolean(
    status?.unlockedTemporalDates.includes(targetDateIso)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#3D3830]/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="portable-export-title"
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-[#3D3830]/15 bg-[#FAF7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#3D3830]/10 bg-[#EAE3D7]/80 px-5 py-4 backdrop-blur-md">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#8B8275]">
              Portable AI Chart Pack
            </p>
            <h2
              id="portable-export-title"
              className="mt-0.5 text-lg font-semibold text-[#3D3830] truncate"
            >
              Export {profileLabel} (.md)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#3D3830]/10 bg-[#F1ECE3] p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('full');
                setError(null);
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'full'
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs border border-[#3D3830]/10'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-[#B8965A]" />
              <span>Lifetime Chart (.md)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('temporal');
                setError(null);
              }}
              className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'temporal'
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs border border-[#3D3830]/10'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              <CalendarClock className="h-3.5 w-3.5 text-[#B8965A]" />
              <span>Temporal Refresh</span>
            </button>
          </div>

          {loadingStatus ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[#8B8275]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Checking chart snapshot readiness…</span>
            </div>
          ) : (
            <>
              {error && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#A94438]/25 bg-[#FDFBF7] p-3.5 text-xs text-[#7A3E36]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#A94438]" />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#2D6A4F]/25 bg-[#FDFBF7] p-3.5 text-xs text-[#2D6A4F]">
                  <Check className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

              {status && !status.snapshotReady && !isPreviewMode && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#B8965A]/30 bg-[#FDFBF7] p-3.5 text-xs text-[#5C5449]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#B8965A]" />
                  <span>
                    This profile’s verified Chart Intelligence snapshot is still preparing. No credits
                    will be charged until it is ready.
                  </span>
                </div>
              )}

              {activeTab === 'full' ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#3D3830]">
                          Full Natal + Temporal Pack (§0–§4)
                        </p>
                        <p className="mt-0.5 text-xs text-[#5C5449]">
                          Self-contained Markdown engineered for ChatGPT, Claude, Gemini, or local
                          LLMs, with starter instructions and epistemic guardrails built in.
                        </p>
                      </div>
                      {status?.isNatalUnlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#2D6A4F]/25 bg-[#2D6A4F]/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#2D6A4F]">
                          <Check className="h-3 w-3" />
                          Unlocked · Free Re-Download
                        </span>
                      ) : (
                        <div className="text-right">
                          <p className="font-mono tabular-nums text-sm font-semibold text-[#3D3830]">
                            {(status?.pricing.packCredits ?? 2500).toLocaleString()} credits
                          </p>
                          <p className="text-[11px] text-[#8B8275]">
                            One-time · ~${status?.pricing.packUsdSuggested ?? 24} value
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="divide-y divide-[#3D3830]/[0.08] border-t border-[#3D3830]/[0.08] pt-1">
                      {(status?.sectionsSummary ?? []).map((sec) => (
                        <div key={sec.id} className="flex items-start gap-2.5 py-2 text-xs">
                          <span className="font-mono tabular-nums font-semibold text-[#B8965A] shrink-0 w-6">
                            {sec.id}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-[#3D3830]">{sec.title}</p>
                            <p className="text-[#8B8275] leading-relaxed">{sec.detail}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Privacy option */}
                  <label className="flex items-start gap-2.5 rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5 py-3 text-xs text-[#5C5449] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCoordinates}
                      onChange={(e) => setIncludeCoordinates(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#3D3830]/30 accent-[#4A453D]"
                    />
                    <span>
                      <span className="font-medium text-[#3D3830]">
                        Include exact birth coordinates
                      </span>
                      <span className="block text-[11px] text-[#8B8275] mt-0.5">
                        Off by default for privacy — city, timezone, and all chart degrees stay
                        preserved. Internal IDs, secrets, and AI guesses are always stripped.
                      </span>
                    </span>
                  </label>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={submitting || (!status?.snapshotReady && !isPreviewMode)}
                      onClick={() => void handleDownloadFull()}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : status?.isNatalUnlocked ? (
                        <Download className="h-4 w-4" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                      <span>
                        {submitting
                          ? 'Preparing .md…'
                          : status?.isNatalUnlocked
                          ? 'Download Portable .md (Free)'
                          : `Unlock & Download (.md)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyStarterPrompt()}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#3D3830]/20 bg-[#FDFBF7] px-4 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#EAE3D7] transition-colors cursor-pointer"
                    >
                      {copiedPrompt ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                          <span>Prompt Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#8B8275]" />
                          <span>Copy AI Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] p-4 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#3D3830]">
                          Future-Date Temporal Refresh (§0 Link + §4)
                        </p>
                        <p className="mt-0.5 text-xs text-[#5C5449]">
                          Generates fresh `T01–T08` + `K09` transits and Dashas for any target date
                          without recomputing your Natal chart.
                        </p>
                      </div>
                      {isSelectedDateUnlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#2D6A4F]/25 bg-[#2D6A4F]/[0.08] px-2.5 py-1 text-[11px] font-medium text-[#2D6A4F]">
                          <Check className="h-3 w-3" />
                          Unlocked · Free
                        </span>
                      ) : (
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#3D3830]">
                          {(status?.pricing.temporalRefreshCredits ?? 250).toLocaleString()} credits
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#3D3830]">
                        Analysis Date
                      </label>
                      <CustomDatePicker
                        value={targetDateIso}
                        onChange={(next) => setTargetDateIso(next)}
                        placeholder="Select target date"
                        ariaLabel="Select target date for temporal refresh"
                        minYear={1900}
                        maxYear={2100}
                        surface="elevated"
                        showClear={false}
                        usePortal
                      />
                    </div>

                    {status && status.unlockedTemporalDates.length > 0 && (
                      <div className="pt-2 border-t border-[#3D3830]/[0.08]">
                        <p className="text-[11px] text-[#8B8275] mb-1.5">
                          Previously unlocked dates (free re-download):
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {status.unlockedTemporalDates.slice(0, 6).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setTargetDateIso(d)}
                              className={`rounded-full border px-2.5 py-1 font-mono tabular-nums text-[11px] transition-colors cursor-pointer ${
                                targetDateIso === d
                                  ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                                  : 'border-[#3D3830]/15 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <label className="flex items-start gap-2.5 rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-3.5 py-3 text-xs text-[#5C5449] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCoordinates}
                      onChange={(e) => setIncludeCoordinates(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#3D3830]/30 accent-[#4A453D]"
                    />
                    <span>
                      <span className="font-medium text-[#3D3830]">
                        Include exact birth coordinates
                      </span>
                      <span className="block text-[11px] text-[#8B8275] mt-0.5">
                        Redacted by default so your file stays safe to share across external AI
                        tools.
                      </span>
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={submitting || (!status?.snapshotReady && !isPreviewMode)}
                    onClick={() => void handleDownloadTemporal()}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>
                      {submitting
                        ? 'Generating refresh…'
                        : isSelectedDateUnlocked
                        ? `Re-Download ${targetDateIso} (.md · Free)`
                        : `Generate ${targetDateIso} Refresh (.md)`}
                    </span>
                  </button>
                </div>
              )}

              {/* Footer trust & balance */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3D3830]/10 pt-3 text-[11px] text-[#8B8275]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  <span>Automatic refund if generation fails · Zero duplicate charges</span>
                </span>
                {status && !isPreviewMode && (
                  <span className="font-mono tabular-nums text-[#5C5449]">
                    Balance: {status.userCreditsBalance.toLocaleString()} credits
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PortableExportModal;
