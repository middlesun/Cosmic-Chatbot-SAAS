import React, { useEffect, useState, useCallback } from 'react';
import {
  Server,
  Video,
  ListFilter,
  BookOpen,
  RefreshCw,
  Download,
  Key,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  X,
  Plus,
  Trash2,
} from 'lucide-react';
import KnowledgeSourcesAndImports from './knowledge/KnowledgeSourcesAndImports';
import KnowledgeReviewAndVideos from './knowledge/KnowledgeReviewAndVideos';
import KnowledgeMasterLibraries from './knowledge/KnowledgeMasterLibraries';
import KnowledgeBulkIoModal from './knowledge/KnowledgeBulkIoModal';

interface KnowledgeLibraryManagerProps {
  getAccessToken: () => Promise<string | null>;
}

export const KnowledgeLibraryManager: React.FC<KnowledgeLibraryManagerProps> = ({
  getAccessToken,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'health' | 'sources' | 'review' | 'registry' | 'libraries'>('health');

  // API & Health state
  const [ytSettings, setYtSettings] = useState<any | null>(null);
  const [apiLogs, setApiLogs] = useState<any[]>([]);
  const [staleSummary, setStaleSummary] = useState<any | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyLabelInput, setApiKeyLabelInput] = useState('');
  const [savingKeys, setSavingKeys] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [testingKeyId, setTestingKeyId] = useState<string | null>(null);
  const [removingKeyId, setRemovingKeyId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<any | null>(null);
  const [refreshingStale, setRefreshingStale] = useState(false);
  const [syncingTaxonomy, setSyncingTaxonomy] = useState(false);
  const [repairingLinks, setRepairingLinks] = useState(false);
  const [repairProgress, setRepairProgress] = useState<string | null>(null);
  const [publicationMode, setPublicationMode] = useState<'broad' | 'curated'>('broad');
  const [savingPublicationMode, setSavingPublicationMode] = useState(false);
  const [showBulkIoModal, setShowBulkIoModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [confirmClearKey, setConfirmClearKey] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadHealthData = useCallback(async () => {
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [setRes, logRes, staleRes, discRes] = await Promise.all([
        fetch('/api/admin/knowledge/youtube-settings', { headers }),
        fetch('/api/admin/knowledge/api-logs?limit=25', { headers }),
        fetch('/api/admin/knowledge/maintenance/stale-summary', { headers }),
        fetch('/api/admin/knowledge/discovery-settings', { headers }),
      ]);

      const [setData, logData, staleData, discData] = await Promise.all([
        setRes.ok ? setRes.json() : null,
        logRes.ok ? logRes.json() : { logs: [], quotaSum24h: 0 },
        staleRes.ok ? staleRes.json() : null,
        discRes.ok ? discRes.json() : null,
      ]);

      setYtSettings(setData);
      setApiLogs(logData.logs || []);
      setStaleSummary(staleData);
      if (discData?.publicationMode === 'curated' || discData?.publicationMode === 'broad') {
        setPublicationMode(discData.publicationMode);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  const handleChangePublicationMode = async (nextMode: 'broad' | 'curated') => {
    if (nextMode === publicationMode || savingPublicationMode) return;
    setSavingPublicationMode(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/discovery-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ publicationMode: nextMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update publication mode.');
      setPublicationMode(data.publicationMode === 'curated' ? 'curated' : 'broad');
      setBanner({
        type: 'success',
        message:
          data.publicationMode === 'curated'
            ? 'User Videos switched to Curated Only (Approved videos only).'
            : 'User Videos switched to Broad Discovery (Classified + Approved videos).',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed updating publication mode.',
      });
    } finally {
      setSavingPublicationMode(false);
    }
  };

  useEffect(() => {
    void loadHealthData();
  }, [loadHealthData]);

  const handleAddApiKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || savingKeys) return;
    setSavingKeys(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/youtube-settings/keys', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          apiKeys: apiKeyInput,
          label: apiKeyLabelInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.status) {
        setYtSettings(data.status);
        setApiKeyInput('');
        setApiKeyLabelInput('');
        const addedCount = Number(data.addedCount || 1);
        const skipped = Number(data.skippedDuplicates || 0);
        setBanner({
          type: 'success',
          message:
            skipped > 0
              ? `Added ${addedCount} YouTube API key${addedCount === 1 ? '' : 's'} (${skipped} duplicate skipped).`
              : `Added ${addedCount} YouTube Data API key${addedCount === 1 ? '' : 's'} securely.`,
        });
      } else {
        setBanner({ type: 'error', message: data.error || 'Failed saving API key(s).' });
      }
    } catch {
      setBanner({ type: 'error', message: 'Failed saving API key(s).' });
    } finally {
      setSavingKeys(false);
    }
  };

  const handleRemoveSingleKey = async (keyId: string) => {
    if (!keyId || removingKeyId) return;
    setRemovingKeyId(keyId);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/youtube-settings/keys/${encodeURIComponent(keyId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.status) {
        setYtSettings(data.status);
        setBanner({ type: 'success', message: 'Removed YouTube API key from failover pool.' });
      } else {
        setBanner({ type: 'error', message: data.error || 'Failed removing API key.' });
      }
    } catch {
      setBanner({ type: 'error', message: 'Failed removing API key.' });
    } finally {
      setRemovingKeyId(null);
    }
  };

  const handleClearApiKey = async () => {
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/youtube-settings/key', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.status) {
        setYtSettings(data.status);
        setConfirmClearKey(false);
        setBanner({ type: 'success', message: 'All stored YouTube Data API key overrides cleared.' });
      } else {
        setBanner({ type: 'error', message: data.error || 'Failed clearing API keys.' });
      }
    } catch {
      setBanner({ type: 'error', message: 'Failed clearing API keys.' });
    }
  };

  const handleTestConnection = async (keyId?: string) => {
    if (keyId) {
      setTestingKeyId(keyId);
    } else {
      setTestingConnection(true);
    }
    setTestResult(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/youtube-settings/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(keyId ? { keyId } : {}),
      });
      const data = await res.json();
      if (data.status) {
        setYtSettings(data.status);
      }
      setTestResult(data);
    } catch (err) {
      setTestResult({ ok: false, errorMessage: err instanceof Error ? err.message : 'Test failed' });
    } finally {
      setTestingConnection(false);
      setTestingKeyId(null);
    }
  };

  const handleRefreshStale = async () => {
    setRefreshingStale(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/maintenance/refresh-videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ limit: 50 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed refreshing stale videos.');
      setBanner({
        type: 'success',
        message: `Refreshed ${data.refreshedCount || 0} stale videos. Marked ${data.markedUnavailableCount || 0} unavailable.`,
      });
      await loadHealthData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed refreshing stale videos.',
      });
    } finally {
      setRefreshingStale(false);
    }
  };

  const handleSyncTaxonomy = async () => {
    setSyncingTaxonomy(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/libraries/sync-taxonomy', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Taxonomy sync failed.');
      setBanner({
        type: 'success',
        message: `Master taxonomy synced. Total generated: ${data.totalGenerated ?? 0}, Inserted: ${data.inserted ?? 0}.`,
      });
      await loadHealthData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Taxonomy sync failed.',
      });
    } finally {
      setSyncingTaxonomy(false);
    }
  };

  const handleRepairAndLinkAll = async () => {
    if (repairingLinks) return;
    setRepairingLinks(true);
    setRepairProgress('Syncing Master Taxonomy...');
    setBanner(null);

    try {
      const token = await getAccessToken();
      let offset = 0;
      let totalScanned = 0;
      let totalLinked = 0;
      let totalUpdated = 0;
      let insertedLibraries = 0;

      // Step 1: Sync Master Taxonomy in its own dedicated Worker call
      const syncRes = await fetch('/api/admin/knowledge/libraries/sync-taxonomy', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const syncData = await syncRes.json().catch(() => ({}));
      if (!syncRes.ok) {
        throw new Error(syncData.error || 'Master taxonomy sync failed.');
      }
      if (typeof syncData.inserted === 'number') {
        insertedLibraries = syncData.inserted;
      }

      // Step 2: Reclassify & link videos in Worker-safe batches of 100
      setRepairProgress('Linking videos to libraries...');
      for (let step = 0; step < 200; step++) {
        const res = await fetch('/api/admin/knowledge/videos/reclassify-all', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ offset, limit: 100, skipTaxonomySync: true }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed linking videos to libraries.');
        }

        totalScanned += Number(data.processedInBatch || 0);
        totalLinked += Number(data.linkedPairs || 0);
        totalUpdated += Number(data.updatedVideos || 0);

        const totalVideos = Number(data.totalVideos || totalScanned);
        setRepairProgress(`Linking videos (${Math.min(totalScanned, totalVideos)} / ${totalVideos})...`);

        if (!data.hasMore) break;
        offset = Number(data.nextOffset || offset + 100);
      }

      await loadHealthData();
      setBanner({
        type: 'success',
        message: `Synced taxonomy (+${insertedLibraries} new libraries) and created ${totalLinked} video-library links across ${totalScanned} videos (${totalUpdated} classifications updated).`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Bulk video link repair failed.',
      });
    } finally {
      setRepairingLinks(false);
      setRepairProgress(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-[#3D3830]">Knowledge Library Observatory</h2>
          <p className="text-xs text-[#5C5449]">Master astrological taxonomy, YouTube ingestion pipeline & AI editorial curation.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {staleSummary && staleSummary.staleVideos > 0 && (
            <button
              type="button"
              disabled={refreshingStale}
              onClick={handleRefreshStale}
              className="px-4 py-2.5 rounded-xl bg-[#B8965A]/15 border border-[#B8965A]/35 text-[#3D3830] font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingStale ? 'animate-spin' : ''}`} />
              Refresh {Math.min(50, staleSummary.staleVideos)} Stale Videos
            </button>
          )}

          <button
            type="button"
            disabled={syncingTaxonomy || repairingLinks}
            onClick={handleSyncTaxonomy}
            className="px-4 py-2.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-xs transition-colors flex items-center gap-2 border border-[#3D3830]/15 cursor-pointer disabled:opacity-50"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
            {syncingTaxonomy ? 'Syncing Taxonomy...' : 'Sync Master Taxonomy'}
          </button>

          <button
            type="button"
            disabled={repairingLinks || syncingTaxonomy}
            onClick={handleRepairAndLinkAll}
            className="px-4 py-2.5 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-[#FAF7F2] font-semibold text-xs transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${repairingLinks ? 'animate-spin' : ''}`} />
            {repairingLinks ? (repairProgress || 'Linking Videos...') : 'Sync & Link All Videos'}
          </button>

          <button
            type="button"
            onClick={() => setShowBulkIoModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-xs transition-colors shadow-md flex items-center gap-2 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export / Bulk Import
          </button>
        </div>
      </div>

      {staleSummary && (staleSummary.unlinkedClassifiedCount > 0 || staleSummary.placementLibraries === 0) && (
        <div className="p-4 rounded-2xl bg-[#B8965A]/15 border border-[#B8965A]/40 text-xs text-[#3D3830] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="h-4 w-4 text-[#8B6528] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#3D3830]">
                {staleSummary.placementLibraries === 0
                  ? 'Master Astrological Taxonomy has not been synced to the database yet'
                  : `${staleSummary.unlinkedClassifiedCount} classified video(s) have no saved library links`}
              </div>
              <p className="text-[11px] text-[#5C5449] mt-0.5">
                Syncing taxonomy and repairing links saves all deterministic library tags cleanly in the database so Admin filters and seeker shelves match identically.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={repairingLinks}
            onClick={handleRepairAndLinkAll}
            className="px-4 py-2 rounded-xl bg-[#3D3830] hover:bg-[#292520] text-[#FAF7F2] font-semibold text-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
          >
            {repairingLinks ? (repairProgress || 'Repairing...') : 'Fix Missing Library Links Now'}
          </button>
        </div>
      )}

      {banner && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between gap-3 border ${
            banner.type === 'error'
              ? 'bg-[#A94438]/10 border-[#A94438]/20 text-[#A94438]'
              : 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20 text-[#2D6A4F]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {banner.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#3D3830]/10">
        <button
          type="button"
          onClick={() => setActiveSubTab('registry')}
          className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'registry'
              ? 'bg-[#3D3830] text-[#FAF7F2] shadow-md'
              : 'bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]'
          }`}
        >
          <Video className="h-4 w-4" /> Videos
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('sources')}
          className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'sources'
              ? 'bg-[#3D3830] text-[#FAF7F2] shadow-md'
              : 'bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]'
          }`}
        >
          <Plus className="h-4 w-4" /> Import
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('review')}
          className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'review'
              ? 'bg-[#3D3830] text-[#FAF7F2] shadow-md'
              : 'bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]'
          }`}
        >
          <ListFilter className="h-4 w-4" /> Review
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('libraries')}
          className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'libraries'
              ? 'bg-[#3D3830] text-[#FAF7F2] shadow-md'
              : 'bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]'
          }`}
        >
          <BookOpen className="h-4 w-4" /> Libraries
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('health')}
          className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === 'health'
              ? 'bg-[#3D3830] text-[#FAF7F2] shadow-md'
              : 'bg-[#FDFBF7] text-[#5C5449] hover:bg-[#F1ECE3]'
          }`}
        >
          <Server className="h-4 w-4" /> API
        </button>
      </div>

      {/* Sub-Tab Views */}
      {activeSubTab === 'health' && (
        <div className="space-y-6">
          {/* YouTube API Credentials & Multi-Key Failover Pool Card */}
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-[#3D3830] text-[#FAF7F2]">
                  <Key className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#3D3830]">YouTube Data API v3 Configuration</h3>
                  <p className="text-xs text-[#5C5449]">
                    Configure one or multiple API keys with automatic quota and error failover.
                  </p>
                </div>
              </div>
              {ytSettings && (
                <div className="text-xs font-semibold text-[#5C5449] tabular-nums">
                  {ytSettings.activeHealthyKeys ?? ytSettings.totalConfiguredKeys ?? 0} of{' '}
                  {ytSettings.totalConfiguredKeys ?? 0} keys active
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-1">
                <div className="text-[11px] font-bold uppercase text-[#8B8275]">Primary Key &amp; Pool</div>
                <div className="text-sm font-bold text-[#3D3830] uppercase">
                  {loading
                    ? 'Loading...'
                    : ytSettings?.totalConfiguredKeys > 1
                    ? `${ytSettings.totalConfiguredKeys} Keys (${ytSettings.keySource})`
                    : ytSettings?.keySource || 'None'}
                </div>
                <div className="text-xs font-mono tabular-nums text-[#5C5449]">
                  {ytSettings?.maskedKey || 'No key configured'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/10 space-y-1">
                <div className="text-[11px] font-bold uppercase text-[#8B8275]">24h Quota Usage</div>
                <div className="text-sm font-bold text-[#3D3830] font-mono tabular-nums">
                  {ytSettings?.quotaUsedLast24h || 0} /{' '}
                  {((ytSettings?.totalConfiguredKeys || 1) * (ytSettings?.estimatedDailyQuotaLimit || 10000)).toLocaleString()}{' '}
                  units
                </div>
                <div className="w-full bg-[#3D3830]/10 rounded-full h-2 mt-2 overflow-hidden">
                  <div
                    className="bg-[#B8965A] h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        ((ytSettings?.quotaUsedLast24h || 0) /
                          Math.max(
                            1,
                            (ytSettings?.totalConfiguredKeys || 1) *
                              (ytSettings?.estimatedDailyQuotaLimit || 10000)
                          )) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-col justify-end gap-2">
                <button
                  type="button"
                  disabled={testingConnection || Boolean(testingKeyId)}
                  onClick={() => void handleTestConnection()}
                  className="w-full py-2.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-xs transition-colors border border-[#3D3830]/15 cursor-pointer"
                >
                  {testingConnection
                    ? 'Testing All Keys...'
                    : (ytSettings?.totalConfiguredKeys || 0) > 1
                    ? 'Test All API Keys'
                    : 'Test API Connection'}
                </button>
                {ytSettings?.hasDatabaseOverride && (
                  confirmClearKey ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleClearApiKey()}
                        className="flex-1 py-2.5 rounded-xl bg-[#A94438] text-white font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Confirm Clear All
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearKey(false)}
                        className="flex-1 py-2.5 rounded-xl bg-[#F1ECE3] text-[#3D3830] font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearKey(true)}
                      className="w-full py-2.5 rounded-xl bg-[#A94438]/10 hover:bg-[#A94438]/20 text-[#A94438] font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Clear All DB Keys
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Configured Failover Key List */}
            {Array.isArray(ytSettings?.keys) && ytSettings.keys.length > 0 && (
              <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#3D3830]/10 bg-[#F1ECE3]/60 flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5449]">
                    Failover Priority Order
                  </span>
                  <span className="text-[11px] text-[#8B8275]">
                    Tried top-to-bottom automatically on quota or key failure
                  </span>
                </div>
                <div className="divide-y divide-[#3D3830]/10">
                  {ytSettings.keys.map((k: any, index: number) => (
                    <div
                      key={k.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-[#EAE3D7] text-[#3D3830] font-mono tabular-nums text-[11px] font-bold flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#3D3830] truncate">
                              {k.label || `API Key #${index + 1}`}
                            </span>
                            <span className="text-[10px] font-bold uppercase text-[#8B8275]">
                              {k.source === 'database' ? 'DB' : 'ENV'}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-[#5C5449]">
                            {k.maskedKey}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-semibold ${
                            k.status === 'cooldown' ? 'text-[#A94438]' : 'text-[#2D6A4F]'
                          }`}
                          title={k.lastErrorMessage || undefined}
                        >
                          {k.status === 'cooldown'
                            ? `Cooldown (${k.lastErrorCategory || 'error'})`
                            : 'Ready'}
                        </span>

                        <button
                          type="button"
                          disabled={testingConnection || testingKeyId === k.id}
                          onClick={() => void handleTestConnection(k.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EAE3D7] border border-[#3D3830]/15 text-[11px] font-semibold text-[#3D3830] transition-colors cursor-pointer"
                        >
                          {testingKeyId === k.id ? 'Testing...' : 'Test'}
                        </button>

                        {k.source === 'database' && (
                          <button
                            type="button"
                            disabled={removingKeyId === k.id}
                            onClick={() => void handleRemoveSingleKey(k.id)}
                            aria-label={`Remove ${k.label || k.maskedKey}`}
                            className="p-1.5 rounded-lg text-[#A94438] hover:bg-[#A94438]/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {testResult && (
              <div
                className={`p-4 rounded-2xl text-xs space-y-2 ${
                  testResult.ok
                    ? 'bg-[#2D6A4F]/10 text-[#2D6A4F] border border-[#2D6A4F]/20'
                    : 'bg-[#A94438]/10 text-[#A94438] border border-[#A94438]/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  {testResult.ok ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                  )}
                  <div>
                    <strong>
                      {testResult.ok ? 'Connection Verified Successfully' : 'Connection Failed'}:
                    </strong>{' '}
                    {testResult.errorMessage ||
                      (Array.isArray(testResult.results) && testResult.results.length > 1
                        ? `${testResult.workingKeysCount || 0} of ${testResult.results.length} keys healthy (Latency: ${testResult.latencyMs}ms)`
                        : `Latency: ${testResult.latencyMs}ms`)}
                  </div>
                </div>
                {Array.isArray(testResult.results) && testResult.results.length > 1 && (
                  <div className="pl-8 space-y-1 text-[11px]">
                    {testResult.results.map((r: any) => (
                      <div key={r.id} className="flex items-center justify-between gap-3">
                        <span className="font-mono">
                          {r.label} ({r.maskedKey})
                        </span>
                        <span className="font-semibold">
                          {r.ok ? `OK (${r.latencyMs}ms)` : `${r.errorCategory || 'Failed'}: ${r.errorMessage || 'Error'}`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Add One or Multiple Keys Form */}
            <form onSubmit={handleAddApiKeys} className="pt-4 border-t border-[#3D3830]/10 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <textarea
                  rows={2}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste one or multiple YouTube Data API v3 keys (one per line or comma-separated)..."
                  className="md:col-span-2 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2.5 text-xs font-mono text-[#3D3830] placeholder:font-sans focus:outline-none focus:border-[#4A453D]"
                />
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    value={apiKeyLabelInput}
                    onChange={(e) => setApiKeyLabelInput(e.target.value)}
                    placeholder="Optional label (e.g. Backup Project)"
                    className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                  />
                  <button
                    type="submit"
                    disabled={savingKeys || !apiKeyInput.trim()}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] disabled:opacity-50 text-[#FAF7F2] font-semibold text-xs shadow-md cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {savingKeys ? 'Encrypting & Adding...' : 'Add Encrypted Key(s)'}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* User Discovery Publication Mode */}
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-[#3D3830]">User Discovery Publication Mode</h3>
              <p className="text-xs text-[#5C5449]">
                Controls which videos appear in the seeker-facing Discover Yourself (/app/videos) experience. Needs Review, Excluded, and Unavailable videos never appear in either mode.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={savingPublicationMode}
                onClick={() => void handleChangePublicationMode('broad')}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  publicationMode === 'broad'
                    ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830] shadow-sm'
                    : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/15 hover:bg-[#F1ECE3]'
                }`}
              >
                <div className="text-xs font-bold">Broad Discovery (Classified + Approved)</div>
                <p className={`mt-1 text-[11px] ${publicationMode === 'broad' ? 'text-[#FAF7F2]/80' : 'text-[#5C5449]'}`}>
                  Shows automatically classified videos alongside manually approved ones—ideal for live testing &amp; curation.
                </p>
              </button>
              <button
                type="button"
                disabled={savingPublicationMode}
                onClick={() => void handleChangePublicationMode('curated')}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                  publicationMode === 'curated'
                    ? 'bg-[#3D3830] text-[#FAF7F2] border-[#3D3830] shadow-sm'
                    : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/15 hover:bg-[#F1ECE3]'
                }`}
              >
                <div className="text-xs font-bold">Curated Only (Approved Only)</div>
                <p className={`mt-1 text-[11px] ${publicationMode === 'curated' ? 'text-[#FAF7F2]/80' : 'text-[#5C5449]'}`}>
                  Strict editorial gate showing only videos explicitly marked Approved.
                </p>
              </button>
            </div>
          </div>

          {/* Recent API Error Inspector */}
          <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70">
              <h3 className="text-base font-bold text-[#3D3830]">Recent API Error Inspector</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#3D3830]/10 bg-[#FAF7F2] text-[11px] font-bold text-[#8B8275] uppercase tracking-wider">
                    <th className="py-3 px-6">Operation</th>
                    <th className="py-3 px-4">Error Category</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Message</th>
                    <th className="py-3 px-6 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#3D3830]/10 text-xs text-[#3D3830]">
                  {apiLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-[#8B8275]">
                        No API errors or quota logs recorded.
                      </td>
                    </tr>
                  ) : (
                    apiLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#F5EFE6]/50">
                        <td className="py-3 px-6 font-mono font-bold text-[11px]">{log.operation}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-[#A94438]/10 text-[#A94438] text-[10px] font-bold">
                            {log.error_category || 'info'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px]">{log.status_code || '—'}</td>
                        <td className="py-3 px-4 text-[#5C5449] truncate max-w-xs">{log.error_message || 'Success'}</td>
                        <td className="py-3 px-6 text-right text-[#8B8275]">
                          {new Date(log.created_at).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubTab === 'sources' && (
        <KnowledgeSourcesAndImports
          getAccessToken={getAccessToken}
          onNavigateTab={(tab) => setActiveSubTab(tab)}
        />
      )}
      {activeSubTab === 'review' && <KnowledgeReviewAndVideos getAccessToken={getAccessToken} defaultMode="review" />}
      {activeSubTab === 'registry' && <KnowledgeReviewAndVideos getAccessToken={getAccessToken} defaultMode="registry" />}
      {activeSubTab === 'libraries' && <KnowledgeMasterLibraries getAccessToken={getAccessToken} />}

      {showBulkIoModal && (
        <KnowledgeBulkIoModal
          getAccessToken={getAccessToken}
          onClose={() => setShowBulkIoModal(false)}
          onSuccess={() => { setShowBulkIoModal(false); void loadHealthData(); }}
        />
      )}
    </div>
  );
};
export default KnowledgeLibraryManager;
