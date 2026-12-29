import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  createSeedDesignGovernanceRegistry,
  isDecisionStale,
  type DesignGovernanceItem,
  type DesignSectionKey,
  type GovernanceEnvelope,
} from '../../lib/designGovernance';
import { useAuth } from '../app/AuthContext';
import { HOME_BUTTON_STYLES } from '../app/home/HomeVisualPrimitives';
import {
  ApprovalsQueueView,
  DecisionHistoryView,
  ExpandedPreviewModal,
  GovernanceItemCard,
} from './designSystem/DesignControlCentreViews';

const LOCAL_DRAFT_STORAGE_KEY = 'cc_design_governance_local_draft_v1';

const TABS: Array<{ key: DesignSectionKey; label: string }> = [
  { key: 'foundations', label: 'Foundations' },
  { key: 'components', label: 'Components' },
  { key: 'patterns', label: 'Composite Patterns' },
  { key: 'pages', label: 'Pages & Layouts' },
  { key: 'approvals', label: 'Design Approvals' },
  { key: 'history', label: 'Decision History' },
];

const DesignControlCentreCore: React.FC<{
  getAccessToken: () => Promise<string | null>;
}> = ({ getAccessToken }) => {
  const [activeTab, setActiveTab] = useState<DesignSectionKey>('approvals');
  const [envelope, setEnvelope] = useState<GovernanceEnvelope>(() => {
    const seed = createSeedDesignGovernanceRegistry();
    return {
      registry: seed,
      syncState: 'local_draft',
      storageSource: 'seed',
      dbVersion: null,
      repoVersion: seed.registryVersion,
      dbChecksum: null,
      repoChecksum: seed.checksum,
      driftDetails: null,
      supabaseAvailable: false,
      devRepoWriteAllowed: Boolean(import.meta.env.DEV),
    };
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [expanded, setExpanded] = useState<{ item: DesignGovernanceItem; mode: 'desktop' | 'mobile' } | null>(null);

  const loadRegistry = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const endpoint = '/api/admin/design-governance';
      const headers: Record<string, string> = {};
      const token = await getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(endpoint, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as GovernanceEnvelope;
      if (data?.registry?.items) {
        setEnvelope(data);
      }
    } catch {
      // Fallback safely to local draft or seed so UI stays inspectable
      try {
        const cached = localStorage.getItem(LOCAL_DRAFT_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.items) {
            setEnvelope((prev) => ({
              ...prev,
              registry: parsed,
              syncState: 'local_draft',
              storageSource: 'local_draft',
              driftDetails: 'Showing local browser draft (server persistence unavailable).',
            }));
          }
        }
      } catch {
        // ignore
      }
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadRegistry();
  }, [loadRegistry]);

  const handleSubmitDecision = async (params: {
    itemIds: string[];
    decision: 'approved' | 'rejected' | 'revision_requested' | 'needs_confirmation';
    feedback: string;
    selectedVariantId?: string | null;
    familyBatchLabel?: string;
  }) => {
    setBusy(true);
    setNotice(null);
    const reviewedRevisions: Record<string, number> = {};
    for (const id of params.itemIds) {
      const it = envelope.registry.items.find((x) => x.id === id);
      if (it) reviewedRevisions[id] = it.designRevision;
    }

    try {
      const endpoint = '/api/admin/design-governance/decisions';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const token = await getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...params,
          expectedVersion: envelope.registry.registryVersion,
          reviewedRevisions,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setNotice({
          kind: 'warn',
          text: json.error || 'Conflict detected — registry changed elsewhere. Refresh before saving.',
        });
        return;
      }
      if (!res.ok) {
        throw new Error(json.error || 'Unable to save decision.');
      }
      setEnvelope(json as GovernanceEnvelope);
      setNotice({
        kind: 'ok',
        text: `Saved ${json.updatedCount || params.itemIds.length} decision(s) as registry v${json.registry.registryVersion}.`,
      });
      try {
        localStorage.removeItem(LOCAL_DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to save design decision.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSyncToRepo = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin/design-governance/sync-to-repo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Repo sync failed.');
      setNotice({
        kind: 'ok',
        text: `Repository snapshot updated to v${json.syncedVersion} (${json.checksum}).`,
      });
      await loadRegistry();
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Repo sync unavailable.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(envelope.registry, null, 2) + '\n'], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `design-governance-v${envelope.registry.registryVersion}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    const items = envelope.registry.items;
    const approved = items.filter((i) => i.approvalStatus === 'approved' && !isDecisionStale(i)).length;
    const pending = items.length - approved;
    return { total: items.length, approved, pending };
  }, [envelope.registry.items]);

  const sectionItems = useMemo(() => {
    if (activeTab === 'approvals' || activeTab === 'history') return [];
    return envelope.registry.items
      .filter((i) => i.section === activeTab)
      .sort((a, b) => a.priority - b.priority);
  }, [activeTab, envelope.registry.items]);

  const syncBadgeMeta = {
    synced: { label: 'Synced', cls: 'bg-[#2D6A4F]/12 text-[#1F4E3A] border-[#2D6A4F]/28' },
    db_ahead: { label: 'DB Ahead of Repo', cls: 'bg-[#B8965A]/18 text-[#6A5226] border-[#B8965A]/40' },
    repo_ahead: { label: 'Repo Ahead of DB', cls: 'bg-[#3B5998]/12 text-[#2A4270] border-[#3B5998]/28' },
    diverged: { label: 'Diverged', cls: 'bg-[#7A3E36]/14 text-[#642C25] border-[#7A3E36]/30' },
    local_draft: { label: 'Local Draft', cls: 'bg-[#EFEAE0] text-[#5C5449] border-[#3D3830]/20' },
  }[envelope.syncState];

  return (
    <div className="space-y-5 pb-12 font-sans">
      {/* Studio Header */}
      <header className="rounded-3xl border border-[#3D3830]/12 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                Design Control Centre · Contemporary Royal
              </span>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${syncBadgeMeta.cls}`}>
                <ShieldCheck className="h-3 w-3" />
                <span>{syncBadgeMeta.label}</span>
                <span className="font-mono opacity-80">v{envelope.registry.registryVersion}</span>
              </span>
            </div>
            <h1 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#2D2923] leading-tight">
              Visual Approval Studio
            </h1>
            <p className="text-[13px] text-[#5C5449] max-w-2xl leading-relaxed">
              Review real components and side-by-side mobile (390px) &amp; desktop (1440px) compositions by design family. Approved decisions persist with version checks and drive automated checks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {envelope.devRepoWriteAllowed && envelope.syncState === 'db_ahead' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSyncToRepo()}
                className={`${HOME_BUTTON_STYLES.brass} h-9 px-3.5 text-[12px]`}
              >
                Sync to Repo
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              className={`${HOME_BUTTON_STYLES.ivory} h-9 px-3.5 text-[12px]`}
            >
              <Download className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() => void loadRegistry()}
              disabled={loading || busy}
              className={`${HOME_BUTTON_STYLES.ivory} h-9 px-3.5 text-[12px]`}
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#8B7355] ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Review progress + Retained lab links */}
        <div className="pt-3 border-t border-[#3D3830]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px]">
          <div className="flex items-center gap-3">
            <div className="h-2 w-40 rounded-full bg-[#EFEAE0] overflow-hidden">
              <div
                className="h-full bg-[#2D6A4F] transition-all"
                style={{ width: `${stats.total ? Math.round((stats.approved / stats.total) * 100) : 0}%` }}
              />
            </div>
            <span className="text-[#5C5449]">
              <strong className="text-[#2D2923]">{stats.approved}</strong> approved ·{' '}
              <strong className="text-[#2D2923]">{stats.pending}</strong> awaiting review
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11.5px]">
            <span className="text-[#8B8275]">Retained labs:</span>
            <a href="/font-lab" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#6A5736] hover:underline">
              /font-lab <ExternalLink className="h-3 w-3" />
            </a>
            <a href="/banner-test" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#6A5736] hover:underline">
              /banner-test <ExternalLink className="h-3 w-3" />
            </a>
            <a href="/card-workshop" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#6A5736] hover:underline">
              /card-workshop <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* 6-Section Tab Navigation */}
        <nav className="flex flex-wrap items-center gap-1.5 pt-1" aria-label="Design Control Centre sections">
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`h-9 px-4 rounded-full text-[12.5px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1B2027] text-[#FAF7F2]'
                    : 'bg-[#EFEAE0] text-[#5C5449] hover:text-[#2D2923]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Sync Drift / Status Feedback */}
      {envelope.driftDetails && (
        <div className="rounded-2xl border border-[#B8965A]/40 bg-[#B8965A]/12 px-4 py-3 text-[12.5px] text-[#6A5226] flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{envelope.driftDetails}</span>
        </div>
      )}

      {notice && (
        <div
          className={`rounded-2xl border px-4 py-3 text-[12.5px] flex items-center gap-2.5 ${
            notice.kind === 'ok'
              ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#1F4E3A]'
              : notice.kind === 'warn'
              ? 'border-[#B8965A]/40 bg-[#B8965A]/14 text-[#6A5226]'
              : 'border-[#7A3E36]/30 bg-[#7A3E36]/10 text-[#642C25]'
          }`}
        >
          {notice.kind === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Active Section Content */}
      {activeTab === 'approvals' ? (
        <ApprovalsQueueView
          families={envelope.registry.families}
          items={envelope.registry.items}
          busy={busy}
          onSubmitDecision={handleSubmitDecision}
          onJumpToItem={(it) => setActiveTab(it.section)}
        />
      ) : activeTab === 'history' ? (
        <DecisionHistoryView
          history={envelope.registry.decisionHistory}
          items={envelope.registry.items}
          busy={busy}
          onReopen={async (itemId) => {
            await handleSubmitDecision({
              itemIds: [itemId],
              decision: 'revision_requested',
              feedback: 'Re-opened from Decision History for updated review.',
            });
          }}
        />
      ) : (
        <div className="space-y-5">
          {sectionItems.map((item) => (
            <GovernanceItemCard
              key={item.id}
              item={item}
              busy={busy}
              onSubmitDecision={handleSubmitDecision}
              onExpandPreview={(target, mode) => setExpanded({ item: target, mode })}
            />
          ))}
        </div>
      )}

      <ExpandedPreviewModal
        item={expanded?.item || null}
        initialMode={expanded?.mode || 'desktop'}
        onClose={() => setExpanded(null)}
      />
    </div>
  );
};

export const AdminDesignSystemReference: React.FC = () => {
  const { getAccessToken } = useAuth();
  return <DesignControlCentreCore getAccessToken={getAccessToken} />;
};

export default AdminDesignSystemReference;
