import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  History,
  Layers,
  Maximize2,
  Monitor,
  RotateCcw,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import {
  APPROVAL_STATUS_META,
  IMPLEMENTATION_STATUS_LABELS,
  REVIEW_PRIORITY_LABELS,
  VERIFICATION_STATUS_LABELS,
  isDecisionStale,
  type ApprovalStatus,
  type DesignDecisionRecord,
  type DesignFamilyMeta,
  type DesignGovernanceItem,
  type ReviewPriorityTier,
} from '../../../lib/designGovernance';
import { HOME_BUTTON_STYLES } from '../../app/home/HomeVisualPrimitives';
import { DesignPreviewSurface } from './DesignPreviews';

interface DecisionActionProps {
  busy: boolean;
  onSubmitDecision: (params: {
    itemIds: string[];
    decision: 'approved' | 'rejected' | 'revision_requested' | 'needs_confirmation';
    feedback: string;
    selectedVariantId?: string | null;
    familyBatchLabel?: string;
  }) => Promise<void>;
}

const StatusPill: React.FC<{ status: ApprovalStatus; stale?: boolean }> = ({ status, stale }) => {
  const meta = APPROVAL_STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${meta.badgeClass}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
      {stale && <span className="ml-0.5 text-[#823E1B] font-bold">· Stale</span>}
    </span>
  );
};

export const GovernanceItemCard: React.FC<
  {
    item: DesignGovernanceItem;
    onExpandPreview: (item: DesignGovernanceItem, initialMode: 'desktop' | 'mobile') => void;
  } & DecisionActionProps
> = ({ item, onExpandPreview, busy, onSubmitDecision }) => {
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [selectedVariant, setSelectedVariant] = useState<string>(
    item.selectedVariantId || item.variants[0]?.id || ''
  );
  const [feedback, setFeedback] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const stale = isDecisionStale(item);

  const submit = async (decision: 'approved' | 'rejected' | 'revision_requested' | 'needs_confirmation') => {
    await onSubmitDecision({
      itemIds: [item.id],
      decision,
      feedback: feedback.trim(),
      selectedVariantId: selectedVariant || null,
    });
    setFeedback('');
    setShowNoteInput(false);
  };

  return (
    <article className="rounded-3xl border border-[#3D3830]/12 bg-white overflow-hidden shadow-[0_1px_2px_rgba(24,20,16,0.03)]">
      {/* Header */}
      <div className="p-5 pb-4 flex flex-col md:flex-row md:items-start justify-between gap-3 border-b border-[#3D3830]/8">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={item.approvalStatus} stale={stale} />
            <span className="text-[11px] font-medium text-[#6E665B]">
              {IMPLEMENTATION_STATUS_LABELS[item.implementationStatus]}
            </span>
            <span className="text-[#3D3830]/25">·</span>
            <span className="text-[11px] font-medium text-[#6E665B]">
              {VERIFICATION_STATUS_LABELS[item.verificationStatus]}
            </span>
          </div>
          <h3 className="text-[18px] font-bold tracking-[-0.02em] text-[#2D2923] leading-snug">
            {item.title}
          </h3>
          <p className="text-[13px] text-[#5C5449] leading-relaxed max-w-3xl">{item.summary}</p>
        </div>

        {/* Viewport switcher */}
        {item.section !== 'pages' ? (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setViewportMode('desktop')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                viewportMode === 'desktop'
                  ? 'bg-[#1B2027] text-[#FAF7F2]'
                  : 'bg-[#EFEAE0] text-[#5C5449] hover:text-[#2D2923]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                viewportMode === 'mobile'
                  ? 'bg-[#1B2027] text-[#FAF7F2]'
                  : 'bg-[#EFEAE0] text-[#5C5449] hover:text-[#2D2923]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => onExpandPreview(item, viewportMode)}
              aria-label={`Expand ${item.title} preview`}
              className="h-8 w-8 rounded-full bg-[#EFEAE0] text-[#3D3830] hover:bg-[#E4DDD0] inline-flex items-center justify-center cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            {item.routePath && (
              <a
                href={item.routePath}
                target="_blank"
                rel="noreferrer"
                className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[11.5px]`}
              >
                <span>Open live</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onExpandPreview(item, 'desktop')}
              className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3 text-[11.5px]`}
            >
              <Maximize2 className="h-3 w-3 text-[#CCBB98]" />
              <span>Expand</span>
            </button>
          </div>
        )}
      </div>

      {/* Primary Visual Preview Canvas */}
      <div className="p-5 bg-[#FAF7F2]/60">
        {item.section === 'pages' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Independent Mobile 390px Frame */}
            <div className="lg:col-span-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C5449]">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-[#8B7355]" />
                  Mobile · 390×844
                </span>
                <button
                  type="button"
                  onClick={() => onExpandPreview(item, 'mobile')}
                  className="text-[#6A5736] hover:underline cursor-pointer"
                >
                  Inspect full
                </button>
              </div>
              <div className="rounded-2xl border border-[#3D3830]/14 bg-[#EFEAE0]/70 overflow-hidden aspect-[9/14] max-h-[420px] flex items-center justify-center">
                {item.routePath ? (
                  <iframe
                    title={`${item.title} mobile preview`}
                    src={item.routePath}
                    loading="lazy"
                    className="h-full w-full bg-white border-0"
                  />
                ) : (
                  <div className="p-5 text-center space-y-2">
                    <p className="text-[12px] font-semibold text-[#5C5449]">Mobile route preview</p>
                    <p className="text-[11px] text-[#8B8275]">Open the live route or click Inspect full.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Independent Desktop 1440px Frame */}
            <div className="lg:col-span-8 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C5449]">
                <span className="inline-flex items-center gap-1.5">
                  <Monitor className="h-3.5 w-3.5 text-[#8B7355]" />
                  Desktop · 1440×900
                </span>
                <button
                  type="button"
                  onClick={() => onExpandPreview(item, 'desktop')}
                  className="text-[#6A5736] hover:underline cursor-pointer"
                >
                  Inspect full
                </button>
              </div>
              <div className="rounded-2xl border border-[#3D3830]/14 bg-[#EFEAE0]/70 overflow-hidden aspect-[16/10] max-h-[420px] flex items-center justify-center">
                {item.routePath ? (
                  <iframe
                    title={`${item.title} desktop preview`}
                    src={item.routePath}
                    loading="lazy"
                    className="h-full w-full bg-white border-0"
                  />
                ) : (
                  <div className="p-6 text-center space-y-2">
                    <p className="text-[12.5px] font-semibold text-[#5C5449]">Desktop route preview</p>
                    <p className="text-[11.5px] text-[#8B8275]">Open the live route or click Expand above.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className={viewportMode === 'mobile' ? 'max-w-[390px] mx-auto transition-all' : 'w-full transition-all'}>
            <DesignPreviewSurface previewKey={item.previewKey} viewportMode={viewportMode} />
          </div>
        )}
      </div>

      {/* Creative Guidance + Variant Selector + Approval Bar */}
      <div className="p-5 pt-4 space-y-4 border-t border-[#3D3830]/8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12px]">
          <div className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 border border-[#3D3830]/8">
            <p className="font-semibold text-[#2D2923] flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-[#8B7355]" />
              Mobile Experience
            </p>
            <p className="text-[#5C5449] mt-0.5 leading-relaxed">{item.mobileGuidance}</p>
          </div>
          <div className="rounded-xl bg-[#FAF7F2] px-3.5 py-2.5 border border-[#3D3830]/8">
            <p className="font-semibold text-[#2D2923] flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-[#8B7355]" />
              Desktop Experience
            </p>
            <p className="text-[#5C5449] mt-0.5 leading-relaxed">{item.desktopGuidance}</p>
          </div>
        </div>

        {/* Variant Selection when multiple choices exist */}
        {item.variants.length > 1 && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8B7355]">
              Choose Variant to Approve
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {item.variants.map((v) => {
                const active = selectedVariant === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVariant(v.id)}
                    className={`rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#8B7355] bg-[#CCBB98]/14'
                        : 'border-[#3D3830]/12 bg-[#FAF7F2]/70 hover:border-[#3D3830]/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-[#2D2923]">{v.label}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8B7355]">
                        {v.kind}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#5C5449] mt-1 leading-snug">{v.summary}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Open defects callout */}
        {item.openIssues && item.openIssues.length > 0 && (
          <div className="rounded-xl border border-[#B8965A]/30 bg-[#B8965A]/8 px-3.5 py-2.5 space-y-1">
            <p className="text-[11px] font-semibold text-[#6A5226] flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              Known notes &amp; tracked issues
            </p>
            <ul className="text-[11.5px] text-[#5C5449] space-y-0.5 list-disc list-inside">
              {item.openIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Approval Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit('approved')}
              className={`${HOME_BUTTON_STYLES.brass} h-9 px-4 text-[12px] disabled:opacity-50`}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{item.approvalStatus === 'approved' && !stale ? 'Re-confirm Approved' : 'Approve'}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setShowNoteInput((v) => !v)}
              className={`${HOME_BUTTON_STYLES.ivory} h-9 px-3.5 text-[12px]`}
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#C46B3B]" />
              <span>Request Revision</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void submit('rejected')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#7A3E36]/25 bg-[#7A3E36]/6 hover:bg-[#7A3E36]/12 h-9 px-3.5 text-[12px] font-semibold text-[#642C25] cursor-pointer disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Reject</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#6E665B] hover:text-[#2D2923] cursor-pointer"
          >
            <span>Implementation &amp; consumers ({item.consumerCount})</span>
            {showDetails ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Optional Feedback Composer */}
        {showNoteInput && (
          <div className="rounded-2xl border border-[#3D3830]/14 bg-[#FAF7F2] p-3.5 space-y-2.5">
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={2}
              placeholder="Explain what should change on mobile or desktop, or your preferred direction…"
              className="w-full rounded-xl border border-[#3D3830]/12 bg-white px-3 py-2 text-[12.5px] text-[#2D2923] placeholder:text-[#8B8275] focus:outline-none focus:border-[#8B7355]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNoteInput(false)}
                className="text-[12px] font-medium text-[#6E665B] px-3 py-1.5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !feedback.trim()}
                onClick={() => void submit('revision_requested')}
                className={`${HOME_BUTTON_STYLES.obsidian} h-8 px-3.5 text-[12px] disabled:opacity-45`}
              >
                Save Revision Request
              </button>
            </div>
          </div>
        )}

        {/* Secondary Technical Metadata (Collapsed by default) */}
        {showDetails && (
          <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-[11.5px] text-[#5C5449]">
            <div className="space-y-1.5">
              <p><strong className="text-[#2D2923]">Item ID:</strong> <code className="font-mono">{item.id}</code> (Design rev v{item.designRevision} · Reviewed {item.reviewedRevision ? `v${item.reviewedRevision}` : '—'})</p>
              <p><strong className="text-[#2D2923]">Rule IDs:</strong> {item.ruleIds.join(', ') || 'None yet'}</p>
              {item.historicalBasis && <p><strong className="text-[#2D2923]">Historical basis:</strong> {item.historicalBasis}</p>}
              {item.reviewerFeedback && (
                <p><strong className="text-[#2D2923]">Latest feedback:</strong> {item.reviewerFeedback}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <p><strong className="text-[#2D2923]">Affected pages:</strong> {item.affectedPages.join(', ')}</p>
              <p><strong className="text-[#2D2923]">Source files:</strong> <span className="font-mono text-[10.5px]">{item.sourceFiles.join(', ')}</span></p>
              {item.consumerFiles.length > 0 && (
                <p><strong className="text-[#2D2923]">Sample consumers ({item.consumerCount} total):</strong> <span className="font-mono text-[10.5px]">{item.consumerFiles.slice(0, 6).join(', ')}{item.consumerFiles.length > 6 ? '…' : ''}</span></p>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
};

export const ApprovalsQueueView: React.FC<
  {
    families: DesignFamilyMeta[];
    items: DesignGovernanceItem[];
    onJumpToItem: (item: DesignGovernanceItem) => void;
  } & DecisionActionProps
> = ({ families, items, onJumpToItem, busy, onSubmitDecision }) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'revision'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchNote, setBatchNote] = useState('');

  const pendingItems = (it: DesignGovernanceItem) =>
    it.approvalStatus !== 'approved' || isDecisionStale(it);

  const visibleFamilies = families
    .slice()
    .sort((a, b) => a.priority - b.priority)
    .map((fam) => {
      const famItems = items.filter((it) => it.familyId === fam.id);
      const filtered = famItems.filter((it) => {
        if (filterStatus === 'pending') return pendingItems(it);
        if (filterStatus === 'approved') return it.approvalStatus === 'approved' && !isDecisionStale(it);
        if (filterStatus === 'revision') return it.approvalStatus === 'revision_requested' || it.approvalStatus === 'rejected';
        return true;
      });
      return { fam, famItems, filtered };
    })
    .filter((entry) => entry.filtered.length > 0);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runBatch = async (decision: 'approved' | 'revision_requested' | 'rejected') => {
    if (selectedIds.length === 0) return;
    await onSubmitDecision({
      itemIds: selectedIds,
      decision,
      feedback: batchNote.trim() || `Batch ${decision} (${selectedIds.length} items)`,
    });
    setSelectedIds([]);
    setBatchNote('');
  };

  const tiers: ReviewPriorityTier[] = [1, 2, 3, 4, 5, 6];

  return (
    <div className="space-y-6">
      {/* Filter & Batch Bar */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All Families (${items.length})` },
            { id: 'pending', label: `Needs Review (${items.filter(pendingItems).length})` },
            { id: 'approved', label: `Approved (${items.filter((i) => i.approvalStatus === 'approved' && !isDecisionStale(i)).length})` },
            { id: 'revision', label: `Revisions / Rejected (${items.filter((i) => i.approvalStatus === 'revision_requested' || i.approvalStatus === 'rejected').length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterStatus(tab.id as typeof filterStatus)}
              className={`h-8 px-3 rounded-full text-[11.5px] font-semibold cursor-pointer transition-colors ${
                filterStatus === tab.id
                  ? 'bg-[#1B2027] text-[#FAF7F2]'
                  : 'bg-[#EFEAE0] text-[#5C5449] hover:text-[#2D2923]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={batchNote}
              onChange={(e) => setBatchNote(e.target.value)}
              placeholder="Optional batch note…"
              className="h-8 rounded-full border border-[#3D3830]/16 bg-[#FAF7F2] px-3 text-[12px] w-48 focus:outline-none"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBatch('approved')}
              className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[11.5px]`}
            >
              Approve Selected ({selectedIds.length})
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runBatch('revision_requested')}
              className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[11.5px]`}
            >
              Request Revision
            </button>
          </div>
        )}
      </div>

      {/* Prioritised Tiers 1 → 6 */}
      {tiers.map((tier) => {
        const tierFamilies = visibleFamilies.filter((e) => e.fam.priority === tier);
        if (tierFamilies.length === 0) return null;
        const meta = REVIEW_PRIORITY_LABELS[tier];
        return (
          <section key={tier} className="space-y-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#3D3830]/10 pb-2">
              <div>
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B7355]">
                  Priority {tier} · {meta.title}
                </p>
                <p className="text-[12.5px] text-[#5C5449]">{meta.subtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {tierFamilies.map(({ fam, famItems, filtered }) => {
                const approvedCount = famItems.filter((i) => i.approvalStatus === 'approved' && !isDecisionStale(i)).length;
                const allApproved = approvedCount === famItems.length;
                return (
                  <div key={fam.id} className="rounded-3xl border border-[#3D3830]/12 bg-white p-4 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <Layers className="h-4 w-4 text-[#8B7355]" />
                            <h4 className="text-[15px] font-bold text-[#2D2923]">{fam.title}</h4>
                          </div>
                          <p className="text-[12px] text-[#5C5449] mt-0.5 leading-snug">{fam.summary}</p>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-[#6E665B] bg-[#EFEAE0] px-2.5 py-0.5 rounded-full">
                          {approvedCount}/{famItems.length}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {filtered.map((it) => (
                          <div
                            key={it.id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-[#3D3830]/8 bg-[#FAF7F2] px-3 py-2"
                          >
                            <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(it.id)}
                                onChange={() => toggleId(it.id)}
                                className="h-4 w-4 rounded accent-[#8B7355] shrink-0"
                              />
                              <span className="text-[12.5px] font-semibold text-[#2D2923] truncate">
                                {it.title}
                              </span>
                            </label>
                            <div className="flex items-center gap-2 shrink-0">
                              <StatusPill status={it.approvalStatus} stale={isDecisionStale(it)} />
                              <button
                                type="button"
                                onClick={() => onJumpToItem(it)}
                                className="text-[11px] font-semibold text-[#6A5736] hover:underline cursor-pointer"
                              >
                                Inspect
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#3D3830]/8">
                      <span className="text-[11px] text-[#6E665B] capitalize">
                        Impact: <strong className="text-[#2D2923]">{fam.downstreamImpact}</strong>
                      </span>
                      <button
                        type="button"
                        disabled={busy || allApproved}
                        onClick={() =>
                          void onSubmitDecision({
                            itemIds: famItems.map((i) => i.id),
                            decision: 'approved',
                            feedback: `Approved entire family: ${fam.title}`,
                            familyBatchLabel: fam.title,
                          })
                        }
                        className={`${HOME_BUTTON_STYLES.brass} h-8 px-3.5 text-[11.5px] disabled:opacity-45`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{allApproved ? 'Family Approved' : 'Approve Entire Family'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};

export const DecisionHistoryView: React.FC<{
  history: DesignDecisionRecord[];
  items: DesignGovernanceItem[];
  busy: boolean;
  onReopen: (itemId: string) => Promise<void>;
}> = ({ history, items, busy, onReopen }) => {
  const itemById = new Map(items.map((it) => [it.id, it]));
  return (
    <div className="rounded-3xl border border-[#3D3830]/12 bg-white overflow-hidden">
      <div className="p-5 border-b border-[#3D3830]/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#8B7355]" />
          <h3 className="text-[16px] font-bold text-[#2D2923]">Versioned Decision Audit Trail</h3>
        </div>
        <span className="text-[11.5px] text-[#6E665B]">{history.length} recorded decision(s)</span>
      </div>

      {history.length === 0 ? (
        <div className="p-8 text-center text-[13px] text-[#6E665B]">No decisions recorded yet.</div>
      ) : (
        <div className="divide-y divide-[#3D3830]/8">
          {history.map((rec) => {
            const item = itemById.get(rec.itemId);
            return (
              <div key={rec.id} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-bold text-[#2D2923]">
                      {item?.title || rec.itemId}
                    </span>
                    <StatusPill status={rec.newStatus} />
                    <span className="font-mono text-[10.5px] text-[#8B8275]">
                      reg v{rec.registryVersion} · rev v{rec.reviewedRevision}
                    </span>
                    {rec.batchId && (
                      <span className="text-[10px] font-semibold uppercase tracking-[0.06em] bg-[#EFEAE0] text-[#5C5449] px-2 py-0.5 rounded-full">
                        Family Batch
                      </span>
                    )}
                  </div>
                  {rec.feedback && (
                    <p className="text-[12.5px] text-[#5C5449] leading-relaxed">{rec.feedback}</p>
                  )}
                  <p className="text-[11px] text-[#8B8275]">
                    {rec.actor} · {new Date(rec.timestamp).toLocaleString()} · source: {rec.source}
                  </p>
                </div>
                {item && rec.newStatus === 'approved' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onReopen(rec.itemId)}
                    className={`${HOME_BUTTON_STYLES.ivory} h-8 px-3 text-[11px] shrink-0`}
                  >
                    Re-open
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ExpandedPreviewModal: React.FC<{
  item: DesignGovernanceItem | null;
  initialMode: 'desktop' | 'mobile';
  onClose: () => void;
}> = ({ item, initialMode, onClose }) => {
  const [mode, setMode] = useState<'desktop' | 'mobile'>(initialMode);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#15191E]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-[1520px] max-h-[92vh] rounded-3xl bg-[#FAF7F2] border border-[#3D3830]/18 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="min-w-0">
            <h3 className="text-[16px] font-bold text-[#2D2923] truncate">{item.title}</h3>
            <p className="text-[11.5px] text-[#6E665B]">
              {mode === 'mobile' ? 'Mobile Viewport (390×844)' : 'Desktop Viewport (1440×900)'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('mobile')}
              className={`h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'mobile' ? 'bg-[#1B2027] text-[#FAF7F2]' : 'bg-[#EFEAE0] text-[#5C5449]'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              390px
            </button>
            <button
              type="button"
              onClick={() => setMode('desktop')}
              className={`h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'desktop' ? 'bg-[#1B2027] text-[#FAF7F2]' : 'bg-[#EFEAE0] text-[#5C5449]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              1440px
            </button>
            {item.routePath && (
              <a
                href={item.routePath}
                target="_blank"
                rel="noreferrer"
                className="h-8 px-3 rounded-full text-[11.5px] font-semibold border border-[#3D3830]/16 bg-white text-[#2D2923] inline-flex items-center gap-1"
              >
                <span>Open Route</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close expanded preview"
              className="h-8 w-8 rounded-full bg-[#EFEAE0] text-[#2D2923] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5 flex justify-center items-start bg-[#EAE3D7]/60">
          {item.section === 'pages' ? (
            item.routePath ? (
              <iframe
                title={`${item.title} live preview`}
                src={item.routePath}
                className="rounded-2xl border border-[#3D3830]/18 bg-white shadow-xl transition-all"
                style={{
                  width: mode === 'mobile' ? 390 : '100%',
                  maxWidth: mode === 'mobile' ? 390 : 1440,
                  height: mode === 'mobile' ? 844 : 820,
                }}
              />
            ) : (
              <div className="p-10 text-center space-y-2 text-[13px] text-[#5C5449]">
                <p className="font-bold text-[#2D2923]">No live route preview configured for this item.</p>
              </div>
            )
          ) : (
            <div
              className="rounded-3xl bg-white border border-[#3D3830]/12 p-6 shadow-xl transition-all w-full"
              style={{ maxWidth: mode === 'mobile' ? 390 : 1120 }}
            >
              <DesignPreviewSurface previewKey={item.previewKey} viewportMode={mode} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
