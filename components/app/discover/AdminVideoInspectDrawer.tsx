import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ExternalLink,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../AuthContext';
import type {
  KnowledgeAdminVideoInspection,
  KnowledgeApplicabilityClause,
  KnowledgeChartApplicationFact,
} from './discoverTypes';

function formatClauseSummary(clause: KnowledgeApplicabilityClause): string {
  const parts: string[] = [clause.kind];
  if (clause.divisionalChart) parts.push(clause.divisionalChart);
  if (clause.ascendantSign) parts.push(`Asc: ${clause.ascendantSign}`);
  if (clause.planet) parts.push(clause.planet);
  if (clause.secondaryPlanet) parts.push(`+ ${clause.secondaryPlanet}`);
  if (Array.isArray(clause.planets) && clause.planets.length > 0) {
    parts.push(clause.planets.join(' + '));
  }
  if (clause.targetPlanet) parts.push(`→ ${clause.targetPlanet}`);
  if (clause.lordOfHouse) parts.push(`${clause.lordOfHouse}L`);
  if (clause.inHouse) parts.push(`in H${clause.inHouse}`);
  if (clause.house && !clause.inHouse) parts.push(`H${clause.house}`);
  if (clause.targetHouse) parts.push(`→ H${clause.targetHouse}`);
  if (clause.sign) parts.push(clause.sign);
  if (clause.nakshatra) parts.push(clause.nakshatra);
  if (clause.pada) parts.push(`Pada ${clause.pada}`);
  if (clause.condition) parts.push(clause.condition);
  if (clause.yogaName) parts.push(clause.yogaName);
  if (clause.dashaPlanet) parts.push(`${clause.dashaPlanet} MD`);
  if (clause.antardashaPlanet) parts.push(`${clause.antardashaPlanet} AD`);
  if (clause.methodTag) parts.push(clause.methodTag);
  return parts.join(' · ');
}

interface CompactLibraryOption {
  id: string;
  slug: string;
  title: string;
  category: string;
  tradition: string;
  collection_scope?: string;
  theme_group?: string;
}

interface AdminVideoInspectDrawerProps {
  isOpen: boolean;
  videoId: string | null;
  videoTitle?: string;
  profileId: string | null;
  primaryLibrarySlug?: string | null;
  chartFactLabel?: string | null;
  onClose: () => void;
  onMutated: (actionSummary: string) => void;
}

const AdminVideoInspectDrawer: React.FC<AdminVideoInspectDrawerProps> = ({
  isOpen,
  videoId,
  videoTitle,
  profileId,
  primaryLibrarySlug,
  chartFactLabel,
  onClose,
  onMutated,
}) => {
  const { appUser, isPreviewMode, getAccessToken } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchedTitle, setFetchedTitle] = useState<string>('');
  const [inspection, setInspection] = useState<KnowledgeAdminVideoInspection | null>(null);
  const [chartFacts, setChartFacts] = useState<KnowledgeChartApplicationFact[]>([]);

  // Searchable target library picker
  const [libSearch, setLibSearch] = useState('');
  const [libOptions, setLibOptions] = useState<CompactLibraryOption[]>([]);
  const [searchingLibs, setSearchingLibs] = useState(false);
  const [selectedTargetLib, setSelectedTargetLib] = useState<CompactLibraryOption | null>(null);

  const isAllowedAdmin = Boolean(appUser?.is_admin && !isPreviewMode);

  const loadInspection = useCallback(async () => {
    if (!isOpen || !videoId || !isAllowedAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : '';
      const res = await fetch(`/api/knowledge/video/${encodeURIComponent(videoId)}${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Failed loading video inspection details.');
      setFetchedTitle(body.video?.title || videoTitle || '');
      setInspection(body.adminInspection || null);
      setChartFacts(Array.isArray(body.chartApplicationFacts) ? body.chartApplicationFacts : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load inspection data.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken, isAllowedAdmin, isOpen, profileId, videoId, videoTitle]);

  useEffect(() => {
    void loadInspection();
  }, [loadInspection]);

  useEffect(() => {
    if (!isOpen || !isAllowedAdmin) return;
    const timer = window.setTimeout(async () => {
      setSearchingLibs(true);
      try {
        const token = await getAccessToken();
        if (!token) return;
        const params = new URLSearchParams({
          compact: 'true',
          limit: '40',
        });
        if (libSearch.trim()) {
          params.set('search', libSearch.trim());
        }
        const res = await fetch(`/api/admin/knowledge/libraries?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json();
        if (res.ok && Array.isArray(body.libraries)) {
          setLibOptions(
            (body.libraries as CompactLibraryOption[]).filter((l) => l.tradition !== 'western')
          );
        }
      } catch {
        // ignore
      } finally {
        setSearchingLibs(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [getAccessToken, isAllowedAdmin, isOpen, libSearch]);

  if (!isOpen || !videoId || !isAllowedAdmin) {
    return null;
  }

  const activeLinkedLib =
    inspection?.linkedLibraries.find((l) => l.slug === primaryLibrarySlug) ||
    inspection?.linkedLibraries[0] ||
    null;

  const matchedChartFact =
    chartFactLabel ||
    chartFacts.find((f) => f.librarySlug === activeLinkedLib?.slug)?.detail ||
    chartFacts[0]?.detail ||
    null;

  const handleApproveAssociation = async () => {
    setMutating(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(`/api/admin/knowledge/videos/${encodeURIComponent(videoId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          publicationStatus: 'approved',
          editorialManualLock: true,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Failed to approve video.');
      await loadInspection();
      onMutated('Approved and locked association permanently');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setMutating(false);
    }
  };

  const handleRemoveFromLibrary = async (libraryId: string, libraryTitle: string) => {
    setMutating(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;

      const delRes = await fetch(
        `/api/admin/knowledge/libraries/${encodeURIComponent(libraryId)}/videos/${encodeURIComponent(videoId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!delRes.ok) {
        const errBody = await delRes.json().catch(() => ({}));
        throw new Error(errBody.error || 'Failed removing video from library.');
      }

      // Lock manual override on video so future reclassifications do not undo admin fix
      await fetch(`/api/admin/knowledge/videos/${encodeURIComponent(videoId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ editorialManualLock: true }),
      });

      await loadInspection();
      onMutated(`Removed from "${libraryTitle}" and locked`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Removal failed.');
    } finally {
      setMutating(false);
    }
  };

  const handleAssignToLibrary = async (replacePrimary: boolean) => {
    if (!selectedTargetLib) return;
    setMutating(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;

      const removeIds =
        replacePrimary &&
        activeLinkedLib &&
        activeLinkedLib.libraryId !== selectedTargetLib.id
          ? [activeLinkedLib.libraryId]
          : [];

      const res = await fetch(`/api/admin/knowledge/videos/${encodeURIComponent(videoId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          editorialManualLock: true,
          removeLibraryIds: removeIds,
          libraryLinks: [
            {
              librarySlug: selectedTargetLib.slug,
              teachingScope: 'direct',
              editorialRank: 100,
              isRecommendedStart: false,
            },
          ],
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Failed reassigning library.');

      setSelectedTargetLib(null);
      setLibSearch('');
      await loadInspection();
      onMutated(
        replacePrimary
          ? `Moved to "${selectedTargetLib.title}" and locked`
          : `Added to "${selectedTargetLib.title}" and locked`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Assignment failed.');
    } finally {
      setMutating(false);
    }
  };

  const handleReclassifyRespectLocks = async () => {
    setMutating(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/admin/knowledge/videos/${encodeURIComponent(videoId)}/reclassify`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ respectLocks: true }),
        }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || 'Failed to reclassify video.');
      if (body.skippedLocked) {
        setError(
          body.message ||
            'Video has an active manual lock — preserved existing editorial classification.'
        );
        return;
      }
      await loadInspection();
      onMutated(
        `Reclassified (${body.linkedCount ?? 0} linked, locks preserved)`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reclassification failed.');
    } finally {
      setMutating(false);
    }
  };

  const evidenceSources = inspection?.classificationEvidence?.matchedFrom || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1F2229]/50 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <aside
        aria-label="Inspect video classification"
        className="relative z-10 flex w-full max-w-lg h-full flex-col bg-[#FAF7F2] border-l border-[#3D3830]/15 shadow-2xl"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#3D3830]/12 bg-[#EAE3D7]/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-[#7A3E36] text-[#FAF7F2] shrink-0">
              <ShieldAlert className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#3D3830]">Inspect Video (Admin Only)</h2>
              <p className="text-[11px] text-[#5C5449] truncate">
                {fetchedTitle || videoTitle || videoId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspection drawer"
            className="p-2 rounded-full text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/20 px-3.5 py-2.5 text-xs text-[#7A3E36] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs text-[#8B8275]">
              Loading classification evidence...
            </div>
          ) : inspection ? (
            <>
              {/* Why This Video Appears */}
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                    Why This Video Appears
                  </span>
                  {inspection.editorialManualLock && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D6A4F]">
                      <Lock className="h-3 w-3" /> Manual Lock Active
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-[#8B8275]">Matched library: </span>
                    <span className="font-semibold text-[#3D3830]">
                      {activeLinkedLib ? activeLinkedLib.title : 'None linked'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8B8275]">Chart fact: </span>
                    <span className="font-medium text-[#3D3830]">
                      {matchedChartFact || 'General / broader teaching'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8B8275]">Classification source: </span>
                    <span className="font-medium text-[#3D3830]">
                      {activeLinkedLib?.assignmentSource || 'deterministic'}
                      {evidenceSources.length > 0 ? ` (${evidenceSources.join(', ')})` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8B8275]">Publication status: </span>
                    <span className="font-semibold text-[#3D3830] capitalize">
                      {inspection.publicationStatus}
                    </span>
                    <span className="text-[#8B8275]"> · Confidence: </span>
                    <span className="text-[#3D3830]">{inspection.classificationStatus}</span>
                  </div>
                  {inspection.classificationEvidence?.explanation && (
                    <p className="pt-1 text-[11px] text-[#5C5449]">
                      {inspection.classificationEvidence.explanation}
                    </p>
                  )}
                </div>
              </div>

              {/* Applicability Rule (035 Structured Predicate) */}
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                    Applicability Rule
                  </span>
                  {inspection.chartEvaluation && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        inspection.chartEvaluation.matchesActiveChart
                          ? 'bg-[#2D6A4F]/12 text-[#2D6A4F]'
                          : 'bg-[#7A3E36]/12 text-[#7A3E36]'
                      }`}
                    >
                      {inspection.chartEvaluation.matchesActiveChart
                        ? 'Matches Active Chart'
                        : 'Excluded for Active Chart'}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    <div>
                      <span className="text-[#8B8275]">Channel: </span>
                      <span className="font-mono text-[11px] font-semibold text-[#3D3830]">
                        {inspection.contentChannel || 'unset (legacy)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8B8275]">Mode: </span>
                      <span className="font-mono text-[11px] font-semibold text-[#3D3830]">
                        {inspection.applicability?.mode || 'none'}
                      </span>
                    </div>
                    {inspection.applicability?.chartScope && (
                      <div>
                        <span className="text-[#8B8275]">Scope: </span>
                        <span className="font-mono text-[11px] font-semibold text-[#3D3830]">
                          {inspection.applicability.chartScope}
                        </span>
                      </div>
                    )}
                  </div>

                  {inspection.applicability?.multiSubjectType && (
                    <div>
                      <span className="text-[#8B8275]">Multi-subject survey: </span>
                      <span className="font-mono text-[11px] text-[#3D3830]">
                        {inspection.applicability.multiSubjectType}
                      </span>
                    </div>
                  )}

                  {inspection.applicability?.requiredClauses &&
                    inspection.applicability.requiredClauses.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <div className="text-[11px] text-[#8B8275]">Required clauses (AND):</div>
                        <div className="flex flex-wrap gap-1.5">
                          {inspection.applicability.requiredClauses.map((c, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-lg bg-[#F1ECE3] border border-[#3D3830]/12 font-mono text-[10px] text-[#3D3830]"
                            >
                              {formatClauseSummary(c)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  {inspection.applicability?.anyOfClauses &&
                    inspection.applicability.anyOfClauses.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <div className="text-[11px] text-[#8B8275]">Candidate clauses (ANY):</div>
                        <div className="flex flex-wrap gap-1.5">
                          {inspection.applicability.anyOfClauses.map((c, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-lg bg-[#F1ECE3] border border-[#3D3830]/12 font-mono text-[10px] text-[#3D3830]"
                            >
                              {formatClauseSummary(c)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  {inspection.transitMeta && (
                    <div className="pt-0.5 text-[11px] text-[#5C5449]">
                      <span className="text-[#8B8275]">Transit meta: </span>
                      {[
                        inspection.transitMeta.scope,
                        inspection.transitMeta.year ? `Year ${inspection.transitMeta.year}` : null,
                        inspection.transitMeta.planets?.length
                          ? inspection.transitMeta.planets.join(', ')
                          : null,
                        inspection.transitMeta.signs?.length
                          ? inspection.transitMeta.signs.join(', ')
                          : null,
                        inspection.transitMeta.timeframeLabel,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Transit signal'}
                    </div>
                  )}

                  {inspection.applicability?.predicateSummary && (
                    <p className="text-[11px] text-[#5C5449] pt-0.5">
                      {inspection.applicability.predicateSummary}
                    </p>
                  )}

                  {inspection.chartEvaluation && (
                    <div className="mt-1 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2 text-[11px] text-[#5C5449]">
                      <span className="font-semibold text-[#3D3830]">Evaluator verdict: </span>
                      {inspection.chartEvaluation.reason}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick 1-Click Primary Actions */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Editorial Correction (Permanently Locked)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={mutating || inspection.publicationStatus === 'approved'}
                    onClick={() => void handleApproveAssociation()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2D6A4F] hover:bg-[#23543E] disabled:opacity-50 px-3.5 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {inspection.publicationStatus === 'approved'
                        ? 'Already Approved'
                        : 'Approve Association'}
                    </span>
                  </button>

                  {activeLinkedLib && (
                    <button
                      type="button"
                      disabled={mutating}
                      onClick={() =>
                        void handleRemoveFromLibrary(
                          activeLinkedLib.libraryId,
                          activeLinkedLib.title
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7A3E36]/12 hover:bg-[#7A3E36]/20 border border-[#7A3E36]/25 px-3.5 py-2.5 text-xs font-semibold text-[#7A3E36] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Remove from This Library</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={mutating || inspection.editorialManualLock}
                    onClick={() => void handleReclassifyRespectLocks()}
                    title={
                      inspection.editorialManualLock
                        ? 'Video is manually locked — unlock in Admin Registry to reclassify'
                        : 'Re-run deterministic classifier while preserving locked library links'
                    }
                    className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F1ECE3] hover:bg-[#EAE3D7] disabled:opacity-50 border border-[#3D3830]/15 px-3.5 py-2 text-xs font-semibold text-[#3D3830] transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
                    <span>
                      {inspection.editorialManualLock
                        ? 'Reclassify (Respect Locks · Video Locked)'
                        : 'Reclassify (Respect Locks)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* All Current Library Links */}
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Linked Topic Libraries ({inspection.linkedLibraries.length})
                </div>
                {inspection.linkedLibraries.length === 0 ? (
                  <p className="text-xs text-[#8B8275]">Not linked to any library currently.</p>
                ) : (
                  <div className="space-y-2">
                    {inspection.linkedLibraries.map((lnk) => (
                      <div
                        key={lnk.libraryId}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7F2] border border-[#3D3830]/10 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#3D3830] truncate">
                            {lnk.title}
                          </div>
                          <div className="text-[11px] text-[#8B8275] truncate">
                            {lnk.slug} · {lnk.assignmentSource}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() =>
                            void handleRemoveFromLibrary(lnk.libraryId, lnk.title)
                          }
                          aria-label={`Remove from ${lnk.title}`}
                          className="p-1.5 rounded-lg text-[#7A3E36] hover:bg-[#7A3E36]/10 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assign / Reassign to Another Library */}
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#3D3830]/12 p-4 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#8B8275]">
                  Assign to Another Library
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8B8275]" />
                  <input
                    type="text"
                    value={libSearch}
                    onChange={(e) => setLibSearch(e.target.value)}
                    placeholder="Search topic libraries or Astrology collections..."
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#4A453D]"
                  />
                </div>

                {selectedTargetLib ? (
                  <div className="rounded-xl bg-[#F1ECE3] border border-[#3D3830]/15 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#3D3830] truncate">
                          {selectedTargetLib.title}
                        </div>
                        <div className="text-[11px] text-[#5C5449] truncate">
                          {selectedTargetLib.collection_scope === 'astrology'
                            ? `Astrology · ${selectedTargetLib.theme_group || 'General Astrology'} · ${selectedTargetLib.slug}`
                            : selectedTargetLib.slug}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedTargetLib(null)}
                        className="text-xs text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {activeLinkedLib && (
                        <button
                          type="button"
                          disabled={mutating}
                          onClick={() => void handleAssignToLibrary(true)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-3 py-2 text-xs font-semibold text-[#FAF7F2] cursor-pointer"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          <span>Replace Current</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={mutating}
                        onClick={() => void handleAssignToLibrary(false)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FDFBF7] hover:bg-[#EAE3D7] border border-[#3D3830]/15 px-3 py-2 text-xs font-semibold text-[#3D3830] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Alongside</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="max-h-48 overflow-y-auto divide-y divide-[#3D3830]/10 rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2]">
                    {searchingLibs ? (
                      <div className="p-3 text-center text-xs text-[#8B8275]">Searching...</div>
                    ) : libOptions.length === 0 ? (
                      <div className="p-3 text-center text-xs text-[#8B8275]">
                        No matching libraries found.
                      </div>
                    ) : (
                      libOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedTargetLib(opt)}
                          className="w-full text-left px-3 py-2 hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#3D3830] truncate">
                            {opt.collection_scope === 'astrology' ? '[Astrology] ' : ''}
                            {opt.title}
                          </div>
                          <div className="text-[10px] text-[#8B8275] truncate">
                            {opt.collection_scope === 'astrology'
                              ? `${opt.theme_group || 'General Astrology'} · ${opt.slug}`
                              : `${opt.category} · ${opt.slug}`}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        {/* Footer: Open in Knowledge Library Admin */}
        <div className="border-t border-[#3D3830]/12 px-5 py-3.5 bg-[#F1ECE3]/80 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              try {
                if (fetchedTitle || videoTitle) {
                  sessionStorage.setItem(
                    'cc_admin_knowledge_prefill_search',
                    fetchedTitle || videoTitle || ''
                  );
                }
              } catch {
                // ignore
              }
              onClose();
              navigate('/app/admin/knowledge');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D3830] hover:underline cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>Open in Knowledge Library Admin</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#4A453D] hover:bg-[#38342E] px-4 py-2 text-xs font-semibold text-[#FAF7F2] cursor-pointer"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};

export default AdminVideoInspectDrawer;
