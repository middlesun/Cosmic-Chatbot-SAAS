import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  Plus,
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Video,
  Pencil,
  X,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';

interface KnowledgeSourcesAndImportsProps {
  getAccessToken: () => Promise<string | null>;
}

export const KnowledgeSourcesAndImports: React.FC<KnowledgeSourcesAndImportsProps> = ({
  getAccessToken,
}) => {
  const [sources, setSources] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [libraries, setLibraries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // New import form state
  const [inputUrls, setInputUrls] = useState('');
  const [defaultTradition, setDefaultTradition] = useState('vedic');
  const [defaultLibrarySlug, setDefaultLibrarySlug] = useState('');
  const [libraryFilter, setLibraryFilter] = useState('');
  const [editorialNotes, setEditorialNotes] = useState('');
  const [startingImport, setStartingImport] = useState(false);

  // Source inline delete & edit state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState<any | null>(null);
  const [editLibraryFilter, setEditLibraryFilter] = useState('');
  const [savingSource, setSavingSource] = useState(false);

  // Active runner job state
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [runnerRunning, setRunnerRunning] = useState(false);
  const runnerTimerRef = useRef<any>(null);
  const stepInFlightRef = useRef(false);

  const loadData = useCallback(async () => {
    try {
      const token = await getAccessToken();
      const headers = { Authorization: `Bearer ${token}` };
      const [srcRes, jobRes, libRes] = await Promise.all([
        fetch('/api/admin/knowledge/sources', { headers }),
        fetch('/api/admin/knowledge/imports', { headers }),
        fetch('/api/admin/knowledge/libraries?compact=true', { headers }),
      ]);
      const [srcData, jobData, libData] = await Promise.all([
        srcRes.ok ? srcRes.json() : { sources: [] },
        jobRes.ok ? jobRes.json() : { jobs: [] },
        libRes.ok ? libRes.json() : { libraries: [] },
      ]);
      setSources(srcData.sources || []);
      setJobs(jobData.jobs || []);
      setLibraries(libData.libraries || []);
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load sources and import jobs',
      });
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredCreateLibraries = useMemo(() => {
    const q = libraryFilter.trim().toLowerCase();
    const list = q
      ? libraries.filter(
          (l) => l.title.toLowerCase().includes(q) || l.slug.toLowerCase().includes(q)
        )
      : libraries;
    return list.slice(0, 150);
  }, [libraries, libraryFilter]);

  const filteredEditLibraries = useMemo(() => {
    const q = editLibraryFilter.trim().toLowerCase();
    const list = q
      ? libraries.filter(
          (l) => l.title.toLowerCase().includes(q) || l.slug.toLowerCase().includes(q)
        )
      : libraries;
    return list.slice(0, 150);
  }, [libraries, editLibraryFilter]);

  const handleStartImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrls.trim()) {
      setBanner({
        type: 'error',
        message: 'Please enter at least one YouTube URL, channel handle, or playlist ID.',
      });
      return;
    }
    setStartingImport(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/imports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          urls: inputUrls,
          defaultTradition,
          defaultLibrarySlug: defaultLibrarySlug || null,
          editorialNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start import job');
      setInputUrls('');
      setEditorialNotes('');
      await loadData();
      const sourceSummary = Array.isArray(data.sources)
        ? data.sources.map((s: any) => `${s.source_type}: ${s.youtube_source_id}`).join(', ')
        : '';
      if (data.job?.id) {
        setActiveJobId(data.job.id);
        setRunnerRunning(true);
      }
      setBanner({
        type: 'success',
        message: sourceSummary
          ? `Import started (${sourceSummary}).`
          : 'Resumable import job created and started.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Import start failed',
      });
    } finally {
      setStartingImport(false);
    }
  };

  const handleReimportSource = async (source: any) => {
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/knowledge/imports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sourceId: source.id,
          defaultTradition: source.default_tradition,
          defaultLibrarySlug: source.default_library_slug || null,
          editorialNotes: source.editorial_notes || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to queue re-import');
      await loadData();
      if (data.job?.id) {
        setActiveJobId(data.job.id);
        setRunnerRunning(true);
      }
      setBanner({ type: 'success', message: `Queued re-import for ${source.title || source.youtube_source_id}.` });
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to start re-import',
      });
    }
  };

  // Runner loop for active job
  const stepJob = useCallback(async (jobId: string) => {
    if (stepInFlightRef.current) return;
    stepInFlightRef.current = true;
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/step`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ batchSize: 15 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Step failed');

      setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));

      if (data.job.status === 'completed' || data.job.status === 'failed' || data.job.status === 'paused') {
        setRunnerRunning(false);
        if (data.job.status === 'completed') {
          await loadData();
        }
      }
    } catch {
      setRunnerRunning(false);
    } finally {
      stepInFlightRef.current = false;
    }
  }, [getAccessToken, loadData]);

  useEffect(() => {
    if (!runnerRunning || !activeJobId) {
      if (runnerTimerRef.current) clearInterval(runnerTimerRef.current);
      return;
    }

    void stepJob(activeJobId);
    runnerTimerRef.current = setInterval(() => {
      void stepJob(activeJobId);
    }, 1500);

    return () => {
      if (runnerTimerRef.current) clearInterval(runnerTimerRef.current);
    };
  }, [runnerRunning, activeJobId, stepJob]);

  const handlePauseJob = async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/pause`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
        if (activeJobId === jobId) setRunnerRunning(false);
      }
    } catch {
      // ignore
    }
  };

  const handleResumeJob = async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/resume`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
        setActiveJobId(jobId);
        setRunnerRunning(true);
      }
    } catch {
      // ignore
    }
  };

  const handleRetryJob = async (jobId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/imports/${jobId}/retry`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.job) {
        setJobs((prev) => prev.map((j) => (j.id === jobId ? data.job : j)));
        setActiveJobId(jobId);
        setRunnerRunning(true);
      }
    } catch {
      // ignore
    }
  };

  const handleToggleSource = async (sourceId: string, currentEnabled: boolean) => {
    try {
      const token = await getAccessToken();
      await fetch(`/api/admin/knowledge/sources/${sourceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isEnabled: !currentEnabled }),
      });
      await loadData();
    } catch {
      setBanner({ type: 'error', message: 'Failed to update source status.' });
    }
  };

  const handleSaveSourceEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSource) return;
    setSavingSource(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/sources/${editingSource.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          defaultTradition: editingSource.default_tradition,
          defaultLibrarySlug: editingSource.default_library_slug || null,
          editorialNotes: editingSource.editorial_notes || '',
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to update source');
      }
      setEditingSource(null);
      setBanner({ type: 'success', message: 'Source settings updated.' });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save source changes',
      });
    } finally {
      setSavingSource(false);
    }
  };

  const handleDeleteSource = async (sourceId: string) => {
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/sources/${sourceId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to disable source');
      setConfirmDeleteId(null);
      setBanner({ type: 'success', message: 'Trusted source disabled.' });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to disable source',
      });
    }
  };

  const handleRefreshSourceMetadata = async (sourceId: string) => {
    setBanner(null);
    try {
      const token = await getAccessToken();
      const res = await fetch(`/api/admin/knowledge/maintenance/refresh-source/${sourceId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed refreshing source metadata.');
      setBanner({
        type: 'success',
        message: `Source metadata refreshed (${data.refreshedCount ?? 0} videos checked).`,
      });
      await loadData();
    } catch (err) {
      setBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed refreshing source metadata.',
      });
    }
  };

  const activeJob = jobs.find((j) => j.id === activeJobId) || jobs[0];

  return (
    <div className="space-y-8">
      {banner && (
        <div
          className={`p-4 rounded-2xl text-sm flex items-center justify-between gap-3 border ${
            banner.type === 'error'
              ? 'bg-[#A94438]/10 border-[#A94438]/20 text-[#A94438]'
              : 'bg-[#2D6A4F]/10 border-[#2D6A4F]/20 text-[#2D6A4F]'
          }`}
        >
          <div className="flex items-center gap-3">
            {banner.type === 'error' ? (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            )}
            <span>{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Import Submission Card */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-2xl bg-[#3D3830] text-[#FAF7F2]">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#3D3830]">Import Trusted Channels & Playlists</h3>
            <p className="text-xs text-[#5C5449]">Paste URLs, @handles, or playlist IDs below to discover and index videos.</p>
          </div>
        </div>

        <form onSubmit={handleStartImport} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">YouTube Source URLs / Handles (one per line or comma-separated)</label>
            <textarea
              rows={3}
              value={inputUrls}
              onChange={(e) => setInputUrls(e.target.value)}
              placeholder={'https://www.youtube.com/@astrologylover\nhttps://www.youtube.com/playlist?list=PL...'}
              className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40 font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Default Tradition</label>
              <CustomSelect
                value={defaultTradition}
                onChange={setDefaultTradition}
                options={[
                  { value: 'vedic', label: 'Vedic Sidereal' },
                  { value: 'western', label: 'Western Tropical' },
                  { value: 'shared', label: 'Shared / Foundational' },
                ]}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <label className="block text-xs font-semibold text-[#5C5449]">Default Library Assignment (Optional)</label>
                <input
                  type="text"
                  value={libraryFilter}
                  onChange={(e) => setLibraryFilter(e.target.value)}
                  placeholder="Filter libraries..."
                  className="w-36 rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] text-[#3D3830] focus:outline-none"
                />
              </div>
              <CustomSelect
                value={defaultLibrarySlug}
                onChange={setDefaultLibrarySlug}
                options={[
                  { value: '', label: 'None (Classifier determines automatically)' },
                  ...filteredCreateLibraries.map((l) => ({ value: l.slug, label: l.title, hint: l.slug })),
                ]}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5449] mb-1.5">Editorial Notes / Source Context</label>
            <input
              type="text"
              value={editorialNotes}
              onChange={(e) => setEditorialNotes(e.target.value)}
              placeholder="e.g. Master Parashari teachings on planet houses"
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2.5 text-xs text-[#3D3830] focus:outline-none focus:ring-2 focus:ring-[#B8965A]/40"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={startingImport || !inputUrls.trim()}
              className="px-6 py-3 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] font-semibold text-sm shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {startingImport ? 'Starting Import...' : 'Start Resumable Import'}
            </button>
          </div>
        </form>
      </div>

      {/* Live Resumable Runner Panel */}
      {activeJob && (
        <div className="rounded-3xl bg-[#25221E] text-[#F4EFE6] border border-white/10 p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#B8965A] font-bold mb-1">Active Import Runner</div>
              <h4 className="text-base font-bold text-[#F4EFE6] font-mono">Job ID: {activeJob.id}</h4>
              <div className="text-xs text-white/60 mt-0.5">Status: <span className="uppercase font-semibold text-[#B8965A]">{activeJob.status}</span></div>
            </div>

            <div className="flex items-center gap-2">
              {activeJob.status === 'running' || (activeJob.status === 'pending' && runnerRunning) ? (
                <button
                  type="button"
                  onClick={() => { setRunnerRunning(false); void handlePauseJob(activeJob.id); }}
                  className="px-4 py-2 rounded-xl bg-[#A94438]/20 border border-[#A94438]/40 hover:bg-[#A94438]/30 text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause Job
                </button>
              ) : activeJob.status === 'paused' || activeJob.status === 'pending' ? (
                <button
                  type="button"
                  onClick={() => { setActiveJobId(activeJob.id); setRunnerRunning(true); void handleResumeJob(activeJob.id); }}
                  className="px-4 py-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23533D] text-white font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  <Play className="h-3.5 w-3.5" /> Resume Job
                </button>
              ) : null}

              {activeJob.status === 'failed' && (
                <button
                  type="button"
                  onClick={() => void handleRetryJob(activeJob.id)}
                  className="px-4 py-2 rounded-xl bg-[#B8965A] hover:bg-[#A6834E] text-[#1F2229] font-semibold text-xs transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry Failed
                </button>
              )}
            </div>
          </div>

          {/* Counters Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 text-center">
            {Object.entries(activeJob.counters_json || {}).map(([key, val]) => (
              <div key={key} className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <div className="text-[10px] uppercase tracking-wide text-white/50 truncate">{key}</div>
                <div className="text-base font-bold text-[#F4EFE6] font-mono mt-0.5">{String(val)}</div>
              </div>
            ))}
          </div>

          {activeJob.last_error_message && (
            <div className="p-3 rounded-xl bg-[#A94438]/20 border border-[#A94438]/40 text-xs text-white/90">
              <strong>Error ({activeJob.last_error_code}):</strong> {activeJob.last_error_message}
            </div>
          )}
        </div>
      )}

      {/* Trusted Sources Table */}
      <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#3D3830]">Trusted Channels & Playlists ({sources.length})</h3>
          <button
            type="button"
            onClick={() => void loadData()}
            className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors"
            title="Refresh Sources"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#3D3830]/10 bg-[#FAF7F2] text-[11px] font-bold text-[#8B8275] uppercase tracking-wider">
                <th className="py-3 px-6">Source Type / Title</th>
                <th className="py-3 px-4">Tradition</th>
                <th className="py-3 px-4">Default Library</th>
                <th className="py-3 px-4">Last Imported</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#3D3830]/10 text-xs text-[#3D3830]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8B8275]">
                    Loading trusted sources...
                  </td>
                </tr>
              ) : sources.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#8B8275]">
                    No trusted sources imported yet. Add a channel or playlist above to begin.
                  </td>
                </tr>
              ) : (
                sources.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F5EFE6]/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="font-bold text-[#3D3830]">{s.title || s.youtube_source_id}</div>
                      <a
                        href={s.normalized_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-[#8B8275] hover:underline truncate block max-w-xs"
                      >
                        {s.normalized_url}
                      </a>
                    </td>
                    <td className="py-4 px-4 font-medium uppercase text-[11px]">{s.default_tradition}</td>
                    <td className="py-4 px-4 text-[#5C5449] font-mono text-[11px]">{s.default_library_slug || '—'}</td>
                    <td className="py-4 px-4 text-[#8B8275]">
                      {s.last_imported_at ? new Date(s.last_imported_at).toLocaleDateString() : 'Never'}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        s.is_enabled ? 'bg-[#2D6A4F]/10 text-[#2D6A4F]' : 'bg-[#8B8275]/10 text-[#8B8275]'
                      }`}>
                        {s.is_enabled ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      {confirmDeleteId === s.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDeleteSource(s.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#A94438] text-white text-[11px] font-semibold"
                          >
                            Confirm Disable
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded-lg bg-[#F1ECE3] text-[#3D3830] text-[11px] font-semibold"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleReimportSource(s)}
                            className="px-2.5 py-1.5 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] text-[#3D3830] font-semibold text-[11px] transition-colors"
                            title="Re-import Source Videos"
                          >
                            Re-import
                          </button>
                          <button
                            type="button"
                            onClick={() => { setEditingSource({ ...s }); setEditLibraryFilter(''); }}
                            className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors"
                            title="Edit Source Settings"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRefreshSourceMetadata(s.id)}
                            className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors"
                            title="Refresh Metadata"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleSource(s.id, s.is_enabled)}
                            className="p-2 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449] transition-colors"
                            title={s.is_enabled ? 'Disable' : 'Enable'}
                          >
                            {s.is_enabled ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(s.id)}
                            className="p-2 rounded-xl hover:bg-[#A94438]/10 text-[#A94438] transition-colors"
                            title="Disable Source"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Source Modal */}
      {editingSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D3830]/40 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveSourceEdit}
            className="w-full max-w-lg rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/15 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#3D3830] truncate">
                Edit Source: {editingSource.title || editingSource.youtube_source_id}
              </h4>
              <button
                type="button"
                onClick={() => setEditingSource(null)}
                className="p-1.5 rounded-xl hover:bg-[#3D3830]/10 text-[#5C5449]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Default Tradition</label>
                <CustomSelect
                  value={editingSource.default_tradition || 'vedic'}
                  onChange={(v) => setEditingSource({ ...editingSource, default_tradition: v })}
                  options={[
                    { value: 'vedic', label: 'Vedic Sidereal' },
                    { value: 'western', label: 'Western Tropical' },
                    { value: 'shared', label: 'Shared / Foundational' },
                  ]}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1 gap-2">
                  <label className="block text-xs font-semibold text-[#5C5449]">Default Library Assignment</label>
                  <input
                    type="text"
                    value={editLibraryFilter}
                    onChange={(e) => setEditLibraryFilter(e.target.value)}
                    placeholder="Filter libraries..."
                    className="w-36 rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] text-[#3D3830] focus:outline-none"
                  />
                </div>
                <CustomSelect
                  value={editingSource.default_library_slug || ''}
                  onChange={(v) => setEditingSource({ ...editingSource, default_library_slug: v })}
                  options={[
                    { value: '', label: 'None (Classifier determines automatically)' },
                    ...filteredEditLibraries.map((l) => ({ value: l.slug, label: l.title, hint: l.slug })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C5449] mb-1">Editorial Notes</label>
                <textarea
                  rows={3}
                  value={editingSource.editorial_notes || ''}
                  onChange={(e) => setEditingSource({ ...editingSource, editorial_notes: e.target.value })}
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 text-xs text-[#3D3830]"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-[#3D3830]/10 bg-[#FAF7F2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSource(null)}
                className="px-4 py-2 rounded-xl bg-[#F1ECE3] text-[#3D3830] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSource}
                className="px-5 py-2 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] text-xs font-semibold disabled:opacity-50"
              >
                {savingSource ? 'Saving...' : 'Save Source Settings'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default KnowledgeSourcesAndImports;
