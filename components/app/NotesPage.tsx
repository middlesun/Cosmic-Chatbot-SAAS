import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  FileText,
  HeartHandshake,
  LayoutGrid,
  Loader2,
  MessageSquareText,
  NotebookPen,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import CustomSelect, { type CustomSelectOption } from './CustomSelect';
import { AppButton, FilterChip, SegmentedControl, SurfaceCard } from './ui/primitives';
import CouncilToCompanionModal, {
  type CouncilHandoffConfirmPayload,
  type CouncilHandoffSource,
} from './CouncilToCompanionModal';
import {
  COMPANION_LABEL_SINGULAR,
  isConsultantCatalogEntryAllowed,
  type PublicCompanionCard,
  type TimingProgressWidget,
} from './chatTypes';
import AstrologerAvatar from './AstrologerAvatar';
import {
  splitMarkdownWithTimingWidgets,
  TimingProgressBar,
} from './TimingProgressCard';
import { PREVIEW_PUBLIC_COMPANIONS } from './previewFixtures';

export type NoteSourceType = 'personal' | 'council' | 'companion' | 'apps' | 'reports';
export type NoteTypeFilter = 'all' | 'insight' | 'conversation';

export interface NoteTranscriptMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  expert_used?: string | null;
  created_at?: string | null;
  timingWidgets?: TimingProgressWidget[] | null;
}

export interface NoteTranscriptSnapshot {
  conversationTitle: string;
  expertSlug?: string | null;
  expertName?: string | null;
  avatarUrl?: string | null;
  astrologyMode?: 'vedic' | 'western' | null;
  profileId?: string | null;
  profileLabel?: string | null;
  savedAt?: string | null;
  messageCount?: number;
  messages: NoteTranscriptMessage[];
}

export interface NoteRecord {
  id: string;
  profile_id: string | null;
  profile_label?: string | null;
  source_type: NoteSourceType;
  source_ref_id: string | null;
  astrology_mode: 'vedic' | 'western' | null;
  note_type?: 'insight' | 'conversation';
  transcript_json?: NoteTranscriptSnapshot | null;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

interface LightweightProfile {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean | null;
}

const SOURCE_TABS: { id: 'all' | NoteSourceType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'personal', label: 'Personal' },
  { id: 'council', label: 'Council' },
  { id: 'companion', label: COMPANION_LABEL_SINGULAR },
  { id: 'apps', label: 'Apps' },
  { id: 'reports', label: 'Your Analyses' },
];

const SOURCE_LABELS: Record<NoteSourceType, string> = {
  personal: 'Personal Note',
  council: 'Council Chat',
  companion: COMPANION_LABEL_SINGULAR,
  apps: 'Mini-App',
  reports: 'Your Analyses',
};

const PREVIEW_NOTES: NoteRecord[] = [
  {
    id: 'preview-note-1',
    profile_id: 'preview-prof-1',
    profile_label: 'You (Aditya)',
    source_type: 'council',
    source_ref_id: 'preview-msg-2',
    astrology_mode: 'vedic',
    title: 'Career Pivot Timing & D10 Alignment',
    content: `### 1. Executive Synthesis
Your **10th House and D10 Dasamsa** strongly favor structured autonomy over rigid corporate hierarchy during the upcoming transition window. Across Parashari, KP, and Jaimini checks, entering an advisory mandate is structurally supported—provided contractual retainers are locked before Mercury enters brief combustion.

- **Primary Alignment Window:** Active **Jupiter Antardasha** coupled with Jupiter transiting your 10th house from Lagna brings elevated visibility and higher-trust mandates.
- **Practical Move:** Use the next 45 days to negotiate scope and milestone clarity while avoiding verbal-only commitments.`,
    created_at: '2026-11-17T18:25:00.000Z',
    updated_at: '2026-11-17T18:25:00.000Z',
  },
  {
    id: 'preview-note-2',
    profile_id: 'preview-prof-1',
    profile_label: 'You (Aditya)',
    source_type: 'apps',
    source_ref_id: 'preview-app-daily',
    astrology_mode: 'western',
    title: 'Daily Horoscope · Western Transit Note',
    content: `### Today's Western Sky Alignment
With transiting Jupiter forming a supportive aspect to your natal Midheaven ruler, strategic outreach and written proposals carry unusual clarity today.

- **Morning:** Focus on deep work and structuring deliverables.
- **Afternoon:** Schedule alignment calls with long-term collaborators.`,
    created_at: '2026-11-16T09:15:00.000Z',
    updated_at: '2026-11-16T09:15:00.000Z',
  },
  {
    id: 'preview-note-3',
    profile_id: 'preview-prof-1',
    profile_label: 'You (Aditya)',
    source_type: 'personal',
    source_ref_id: null,
    astrology_mode: null,
    title: 'Questions for Q1 Retainer Review',
    content: `1. Confirm quarterly deliverables before the Saturn-Jupiter sub-period check-in.
2. Revisit independent consulting pricing vs retainer structure.
3. Track energy levels during late-November travel days.`,
    created_at: '2026-11-15T14:40:00.000Z',
    updated_at: '2026-11-15T14:40:00.000Z',
  },
];

const MARKDOWN_COMPONENTS: Components = {
  h1: ({ children }) => (
    <h1 className="font-cc-display text-2xl font-medium text-[#3D3830] mt-4 mb-2 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="font-cc-display text-xl font-medium text-[#3D3830] mt-4 mb-2 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="font-cc-display text-lg font-semibold text-[#3D3830] mt-3.5 mb-1.5 first:mt-0">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="text-[14px] leading-relaxed text-[#5C5449] mb-3 last:mb-0">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 space-y-1.5 text-[14px] leading-relaxed text-[#5C5449] mb-3">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 space-y-1.5 text-[14px] leading-relaxed text-[#5C5449] mb-3">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-[#3D3830]">{children}</strong>,
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-[#B8965A]/60 pl-3.5 py-0.5 my-3 text-[#5C5449] italic">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="font-mono text-[12px] bg-[#F1ECE3] text-[#3D3830] px-1.5 py-0.5 rounded">
      {children}
    </code>
  ),
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-xl border border-[#3D3830]/12">
      <table className="w-full text-left border-collapse text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-[#F1ECE3] text-[#3D3830]">{children}</thead>,
  th: ({ children }) => (
    <th className="px-3 py-2 font-semibold border-b border-[#3D3830]/10">{children}</th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 text-[#5C5449] border-b border-[#3D3830]/10">{children}</td>
  ),
};

const formatNoteDate = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatProfileLabel = (p: LightweightProfile): string => {
  const short = typeof p.short_name === 'string' ? p.short_name.trim() : '';
  if (p.is_default) {
    return short ? `You (${short})` : 'You';
  }
  return short || p.name;
};

const SourceIcon: React.FC<{ source: NoteSourceType; className?: string }> = ({
  source,
  className = 'h-3.5 w-3.5',
}) => {
  switch (source) {
    case 'personal':
      return <NotebookPen className={className} />;
    case 'council':
      return <Sparkles className={className} />;
    case 'companion':
      return <HeartHandshake className={className} />;
    case 'apps':
      return <LayoutGrid className={className} />;
    case 'reports':
      return <FileText className={className} />;
  }
};

const NotesPage: React.FC = () => {
  const { getAccessToken, isPreviewMode } = useAuth();
  const navigate = useNavigate();

  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [profiles, setProfiles] = useState<LightweightProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [migrationPending, setMigrationPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filters
  const [noteTypeFilter, setNoteTypeFilter] = useState<NoteTypeFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | NoteSourceType>('all');
  const [profileFilter, setProfileFilter] = useState<string>('all');
  const [systemFilter, setSystemFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Active selection / editor state
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  // Personal note composer/editor state (strictly only for source_type === 'personal')
  const [isComposingNew, setIsComposingNew] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftProfileId, setDraftProfileId] = useState<string>('');
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [saveSuccessTick, setSaveSuccessTick] = useState(false);

  // Copy & Delete states
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Council note -> Companion handoff states
  const [companionCatalog, setCompanionCatalog] = useState<PublicCompanionCard[]>(
    isPreviewMode ? PREVIEW_PUBLIC_COMPANIONS : []
  );
  const [handoffSource, setHandoffSource] = useState<CouncilHandoffSource | null>(null);
  const [handoffSubmittingSlug, setHandoffSubmittingSlug] = useState<string | null>(null);

  const loadNotesAndProfiles = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    setErrorMsg(null);

    if (isPreviewMode) {
      setNotes(PREVIEW_NOTES);
      setProfiles([
        { id: 'preview-prof-1', name: 'Aditya (Sample)', short_name: 'Aditya', is_default: true },
      ]);
      setCompanionCatalog(PREVIEW_PUBLIC_COMPANIONS.filter(isConsultantCatalogEntryAllowed));
      setSelectedNoteId((prev) => prev || PREVIEW_NOTES[0]?.id || null);
      setIsLoading(false);
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const [notesRes, profRes, compRes] = await Promise.all([
        fetch('/api/notes', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/profiles', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/chat/companions', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (notesRes.ok) {
        const data = await notesRes.json();
        const loadedNotes = (data.notes || []) as NoteRecord[];
        setNotes(loadedNotes);
        setMigrationPending(Boolean(data.migrationPending));
        if (loadedNotes.length > 0) {
          setSelectedNoteId((prev) =>
            prev && loadedNotes.some((n) => n.id === prev) ? prev : loadedNotes[0].id
          );
        }
      } else {
        setLoadError('Could not load your notes right now. Please try again.');
      }

      if (profRes.ok) {
        const profData = await profRes.json();
        setProfiles((profData.profiles || []) as LightweightProfile[]);
      }

      if (compRes.ok) {
        const compData = await compRes.json().catch(() => ({}));
        if (Array.isArray(compData.companions)) {
          setCompanionCatalog(
            (compData.companions as PublicCompanionCard[]).filter(isConsultantCatalogEntryAllowed)
          );
        }
      }
    } catch {
      setLoadError('Unable to reach the notes service. Check your connection and retry.');
    } finally {
      setIsLoading(false);
    }
  }, [getAccessToken, isPreviewMode]);

  useEffect(() => {
    void loadNotesAndProfiles();
  }, [loadNotesAndProfiles]);

  const handleOpenHandoffFromNote = (note: NoteRecord) => {
    const expertLabel =
      note.astrology_mode === 'western'
        ? 'Western Astrologer'
        : note.astrology_mode === 'vedic'
        ? 'Vedic Astrologer'
        : 'Astrology Council';
    setHandoffSource({
      title: note.title,
      rawContent: note.content,
      expertSlug: note.astrology_mode === 'western' ? 'western_astrologer' : 'council_synthesis',
      expertLabel,
      astrologyMode: note.astrology_mode,
      profileId: note.profile_id,
      profileLabel: note.profile_label || null,
      conversationId: null,
      messageId: note.source_ref_id,
    });
  };

  const handleConfirmNoteHandoff = async (payload: CouncilHandoffConfirmPayload) => {
    if (isPreviewMode) {
      setHandoffSource(null);
      navigate(`/app/chat?pillar=companion&companion=${encodeURIComponent(payload.card.slug)}`, {
        state: { councilHandoff: payload },
      });
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setErrorMsg(`Please sign in to chat with a ${COMPANION_LABEL_SINGULAR.toLowerCase()}.`);
      return;
    }

    setHandoffSubmittingSlug(payload.card.slug);
    try {
      const res = await fetch('/api/chat/companions/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          companionSlug: payload.card.slug,
          forceNew: false,
          profileId: payload.source.profileId ?? undefined,
          handoffNote: payload.handoffNote,
          handoffFromName: payload.source.expertLabel,
          handoffFullContext: payload.fullContext,
          handoffTitle: payload.title,
          handoffExpertLabel: payload.source.expertLabel,
          handoffExpertSlug: payload.source.expertSlug ?? null,
          handoffMessageId: payload.source.messageId ?? null,
          handoffConversationId: payload.source.conversationId ?? null,
          handoffAstrologyMode: payload.source.astrologyMode ?? null,
          rememberReadingNote: payload.rememberReadingNote,
          clientLocalHour: new Date().getHours(),
          pinAsTab: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.conversation?.id) {
        setErrorMsg(data.error || `Could not open ${payload.card.name} right now.`);
        return;
      }
      setHandoffSource(null);
      navigate(`/app/chat/${encodeURIComponent(data.conversation.id)}`);
    } catch {
      setErrorMsg(`Network error starting ${COMPANION_LABEL_SINGULAR} chat.`);
    } finally {
      setHandoffSubmittingSlug(null);
    }
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      const effectiveType: 'insight' | 'conversation' =
        note.note_type === 'conversation' ? 'conversation' : 'insight';
      if (noteTypeFilter !== 'all' && effectiveType !== noteTypeFilter) return false;
      if (sourceFilter !== 'all' && note.source_type !== sourceFilter) return false;
      if (profileFilter !== 'all' && note.profile_id !== profileFilter) return false;
      if (systemFilter !== 'all' && note.astrology_mode !== systemFilter) return false;
      if (q) {
        const transcriptExpert = note.transcript_json?.expertName || '';
        const hay = `${note.title} ${note.content} ${note.profile_label || ''} ${transcriptExpert}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, noteTypeFilter, sourceFilter, profileFilter, systemFilter, searchQuery]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  // Sync editor fields when selecting a personal note
  useEffect(() => {
    if (isComposingNew) return;
    if (selectedNote && selectedNote.source_type === 'personal' && selectedNote.note_type !== 'conversation') {
      setDraftTitle(selectedNote.title);
      setDraftContent(selectedNote.content);
      setDraftProfileId(selectedNote.profile_id || '');
    }
  }, [selectedNote, isComposingNew]);

  const profileFilterOptions = useMemo<CustomSelectOption[]>(() => {
    return [
      { value: 'all', label: 'All Charts' },
      ...profiles.map((p) => ({
        value: p.id,
        label: formatProfileLabel(p),
      })),
    ];
  }, [profiles]);

  const systemFilterOptions: CustomSelectOption[] = [
    { value: 'all', label: 'All Systems' },
    { value: 'vedic', label: 'Vedic' },
    { value: 'western', label: 'Western' },
  ];

  const personalProfileOptions = useMemo<CustomSelectOption[]>(() => {
    return [
      { value: '', label: 'No linked chart' },
      ...profiles.map((p) => ({
        value: p.id,
        label: formatProfileLabel(p),
      })),
    ];
  }, [profiles]);

  const handleStartNewPersonalNote = () => {
    setIsComposingNew(true);
    setSelectedNoteId(null);
    setDraftTitle('');
    setDraftContent('');
    setDraftProfileId('');
    setConfirmDeleteId(null);
    setErrorMsg(null);
    setMobileShowDetail(true);
  };

  const handleSelectNote = (note: NoteRecord) => {
    setIsComposingNew(false);
    setSelectedNoteId(note.id);
    setConfirmDeleteId(null);
    setErrorMsg(null);
    setMobileShowDetail(true);
  };

  const handleSavePersonalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedContent = draftContent.trim();
    if (!trimmedContent || isSavingPersonal) return;

    const trimmedTitle =
      draftTitle.trim() ||
      trimmedContent.split('\n').find((l) => l.trim())?.trim().slice(0, 90) ||
      'Personal Note';

    if (isPreviewMode) {
      if (isComposingNew) {
        const now = new Date().toISOString();
        const prof = profiles.find((p) => p.id === draftProfileId);
        const created: NoteRecord = {
          id: `preview-note-${Date.now()}`,
          profile_id: draftProfileId || null,
          profile_label: prof ? formatProfileLabel(prof) : null,
          source_type: 'personal',
          source_ref_id: null,
          astrology_mode: null,
          title: trimmedTitle,
          content: trimmedContent,
          created_at: now,
          updated_at: now,
        };
        setNotes((prev) => [created, ...prev]);
        setIsComposingNew(false);
        setSelectedNoteId(created.id);
      } else if (selectedNote && selectedNote.source_type === 'personal') {
        const now = new Date().toISOString();
        setNotes((prev) =>
          prev.map((n) =>
            n.id === selectedNote.id
              ? { ...n, title: trimmedTitle, content: trimmedContent, updated_at: now }
              : n
          )
        );
      }
      setSaveSuccessTick(true);
      window.setTimeout(() => setSaveSuccessTick(false), 1800);
      return;
    }

    const token = await getAccessToken();
    if (!token) return;

    setIsSavingPersonal(true);
    setErrorMsg(null);
    try {
      if (isComposingNew) {
        const res = await fetch('/api/notes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: trimmedTitle,
            content: trimmedContent,
            source_type: 'personal',
            profile_id: draftProfileId || null,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.note) {
          setErrorMsg(data.error || 'Could not save note.');
          return;
        }
        const prof = profiles.find((p) => p.id === data.note.profile_id);
        const enriched: NoteRecord = {
          ...(data.note as NoteRecord),
          profile_label: prof ? formatProfileLabel(prof) : null,
        };
        setNotes((prev) => [enriched, ...prev]);
        setIsComposingNew(false);
        setSelectedNoteId(enriched.id);
      } else if (selectedNote && selectedNote.source_type === 'personal') {
        const res = await fetch(`/api/notes/${selectedNote.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: trimmedTitle,
            content: trimmedContent,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.note) {
          setErrorMsg(data.error || 'Could not update note.');
          return;
        }
        setNotes((prev) =>
          prev.map((n) =>
            n.id === selectedNote.id ? { ...n, ...(data.note as NoteRecord) } : n
          )
        );
      }
      setSaveSuccessTick(true);
      window.setTimeout(() => setSaveSuccessTick(false), 1800);
    } catch {
      setErrorMsg('Network error saving note.');
    } finally {
      setIsSavingPersonal(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (deletingId) return;

    if (isPreviewMode) {
      const remaining = notes.filter((n) => n.id !== noteId);
      setNotes(remaining);
      setConfirmDeleteId(null);
      if (selectedNoteId === noteId) {
        setSelectedNoteId(remaining[0]?.id || null);
        setMobileShowDetail(false);
      }
      return;
    }

    const token = await getAccessToken();
    if (!token) return;

    setDeletingId(noteId);
    try {
      const res = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const remaining = notes.filter((n) => n.id !== noteId);
        setNotes(remaining);
        setConfirmDeleteId(null);
        if (selectedNoteId === noteId) {
          setSelectedNoteId(remaining[0]?.id || null);
          setMobileShowDetail(false);
        }
      } else {
        setErrorMsg('Could not delete note.');
      }
    } catch {
      setErrorMsg('Network error deleting note.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyContent = async (note: NoteRecord) => {
    try {
      await navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      setCopiedId(note.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <div className="min-h-full bg-[#FAF7F2] px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-cc-display text-3xl sm:text-4xl font-bold text-[#3D3830] tracking-[-0.025em]">
              Notes
            </h1>
            <p className="mt-1 text-sm text-[#5C5449]">
              Your saved insights from Chat, Mini-Apps, and Your Analyses alongside personal reflections.
            </p>
          </div>
          <AppButton
            variant="primary"
            size="md"
            onClick={handleStartNewPersonalNote}
            leadingIcon={<Plus className="h-4 w-4" />}
            className="shrink-0"
          >
            New Personal Note
          </AppButton>
        </div>

        {migrationPending && (
          <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F1ECE3] px-4 py-3 text-xs text-[#5C5449]">
            Notes storage requires migration <span className="font-mono">008_pro_charts_notes_favourites.sql</span> in Supabase SQL Editor.
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#7A3E36]/20 bg-[#7A3E36]/10 px-4 py-2.5 text-xs text-[#7A3E36]">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Dismiss error"
              className="cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Filters Strip */}
        <SurfaceCard level="elevated" radius="2xl" padding="sm" className="sm:p-4 space-y-3">
          {/* Primary Type Tabs: All notes · Insights · Conversations */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#3D3830]/10 overflow-x-auto no-scrollbar">
            <SegmentedControl<NoteTypeFilter>
              value={noteTypeFilter}
              onChange={setNoteTypeFilter}
              ariaLabel="Note type filter"
              size="sm"
              options={[
                { value: 'all', label: `All notes (${notes.length})` },
                {
                  value: 'insight',
                  label: `Insights (${notes.filter((n) => n.note_type !== 'conversation').length})`,
                },
                {
                  value: 'conversation',
                  label: `Conversations (${notes.filter((n) => n.note_type === 'conversation').length})`,
                  icon: <MessageSquareText className="h-3.5 w-3.5 text-[#8B7355]" />,
                },
              ]}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap">
            {SOURCE_TABS.map((tab) => {
              const active = sourceFilter === tab.id;
              const count =
                tab.id === 'all'
                  ? notes.length
                  : notes.filter((n) => n.source_type === tab.id).length;
              return (
                <FilterChip
                  key={tab.id}
                  selected={active}
                  count={count}
                  onClick={() => setSourceFilter(tab.id)}
                  className="shrink-0 whitespace-nowrap"
                >
                  {tab.label}
                </FilterChip>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6E665B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes by title, content, or chart..."
                className="w-full rounded-xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[var(--cc-shadow-xs)] pl-9 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#6E665B] focus:outline-none focus:border-[#8B7355] focus:shadow-[var(--cc-focus-ring)] transition-all"
              />
            </div>
            <div className="sm:col-span-3">
              <CustomSelect
                size="sm"
                surface="elevated"
                ariaLabel="Filter by chart"
                value={profileFilter}
                onChange={setProfileFilter}
                options={profileFilterOptions}
              />
            </div>
            <div className="sm:col-span-3">
              <CustomSelect
                size="sm"
                surface="elevated"
                ariaLabel="Filter by astrology system"
                value={systemFilter}
                onChange={setSystemFilter}
                options={systemFilterOptions}
              />
            </div>
          </div>
        </SurfaceCard>

        {/* Master-Detail Content — Distinct 3-State Handling: Loading Skeleton | Error Retry | Genuine Empty / Content */}
        {isLoading ? (
          <div
            aria-label="Loading notes"
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            <SurfaceCard level="elevated" radius="2xl" padding="none" className="lg:col-span-5 divide-y divide-[#3D3830]/8 overflow-hidden">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="p-4 space-y-2.5 animate-pulse">
                  <div className="flex items-center justify-between gap-3">
                    <div className="h-3 w-24 rounded-md bg-[#EFEAE0]" />
                    <div className="h-2.5 w-14 rounded-md bg-[#EFEAE0]" />
                  </div>
                  <div className="h-4 w-3/4 rounded-md bg-[#E6DFD2]" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-full rounded-md bg-[#EFEAE0]/80" />
                    <div className="h-3 w-5/6 rounded-md bg-[#EFEAE0]/70" />
                  </div>
                </div>
              ))}
            </SurfaceCard>
            <SurfaceCard level="elevated" radius="2xl" padding="lg" className="hidden lg:block lg:col-span-7 space-y-4 min-h-[420px] animate-pulse">
              <div className="flex items-center justify-between pb-3 border-b border-[#3D3830]/8">
                <div className="h-3.5 w-32 rounded-md bg-[#EFEAE0]" />
                <div className="h-7 w-20 rounded-xl bg-[#EFEAE0]" />
              </div>
              <div className="h-7 w-2/3 rounded-md bg-[#E6DFD2]" />
              <div className="space-y-2.5 pt-2">
                <div className="h-3.5 w-full rounded-md bg-[#EFEAE0]/85" />
                <div className="h-3.5 w-11/12 rounded-md bg-[#EFEAE0]/80" />
                <div className="h-3.5 w-4/5 rounded-md bg-[#EFEAE0]/70" />
                <div className="h-3.5 w-3/4 rounded-md bg-[#EFEAE0]/60" />
              </div>
            </SurfaceCard>
          </div>
        ) : loadError ? (
          <SurfaceCard
            level="elevated"
            radius="2xl"
            padding="lg"
            className="border-[#7A3E36]/25 bg-[#FBF5F3] text-center space-y-4"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#7A3E36]/10 text-[#7A3E36]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-cc-display text-xl font-bold text-[#3D3830]">
                Unable to load your notes
              </h2>
              <p className="text-sm text-[#7A3E36] max-w-md mx-auto">
                {loadError}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <AppButton
                variant="destructive"
                size="sm"
                onClick={() => void loadNotesAndProfiles()}
                leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
              >
                Retry loading notes
              </AppButton>
            </div>
          </SurfaceCard>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Note List */}
            <SurfaceCard
              level="elevated"
              radius="2xl"
              padding="none"
              className={`lg:col-span-5 overflow-hidden ${
                mobileShowDetail ? 'hidden lg:block' : 'block'
              }`}
            >
              {filteredNotes.length === 0 ? (
                <div className="px-6 py-14 text-center space-y-3.5">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EFEAE0] text-[#8B7355]">
                    <Bookmark className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-cc-display text-lg font-bold text-[#3D3830]">
                      {notes.length === 0 ? 'No saved notes yet' : 'No matching notes'}
                    </p>
                    <p className="text-xs text-[#6E665B] max-w-xs mx-auto leading-relaxed">
                      {notes.length === 0
                        ? 'Save any insight from Chat, Mini-Apps, or Your Analyses in one click, or jot down your own reflection.'
                        : 'Try clearing one of the filters or search keywords.'}
                    </p>
                  </div>
                  {notes.length === 0 ? (
                    <AppButton
                      variant="primary"
                      size="sm"
                      onClick={handleStartNewPersonalNote}
                      leadingIcon={<Plus className="h-3.5 w-3.5" />}
                    >
                      Write your first note
                    </AppButton>
                  ) : (
                    <AppButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setNoteTypeFilter('all');
                        setSourceFilter('all');
                        setProfileFilter('all');
                        setSystemFilter('all');
                        setSearchQuery('');
                      }}
                    >
                      Reset filters
                    </AppButton>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[#3D3830]/10 max-h-[68vh] overflow-y-auto">
                  {filteredNotes.map((note) => {
                    const isActive = !isComposingNew && note.id === selectedNoteId;
                    const isConversation = note.note_type === 'conversation';
                    const transcript = isConversation ? note.transcript_json : null;
                    const msgCount = transcript?.messageCount ?? transcript?.messages?.length ?? 0;
                    const plainSnippet = note.content
                      .replace(/^#+\s*/gm, '')
                      .replace(/\*\*([^*]+)\*\*/g, '$1')
                      .trim()
                      .slice(0, 120);
                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => handleSelectNote(note)}
                        className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#F1ECE3] border-l-2 border-l-[#4A453D]'
                            : 'hover:bg-[#FAF7F2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#8B8275]">
                          {isConversation ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#5C5449] min-w-0">
                              <AstrologerAvatar
                                name={transcript?.expertName || 'Astrologer'}
                                slug={transcript?.expertSlug || undefined}
                                avatarUrl={transcript?.avatarUrl || null}
                                size="2xs"
                              />
                              <span className="truncate">
                                {transcript?.expertName || SOURCE_LABELS[note.source_type]}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#5C5449]">
                              <SourceIcon source={note.source_type} className="h-3.5 w-3.5 text-[#8B7355]" />
                              <span>{SOURCE_LABELS[note.source_type]}</span>
                              {note.astrology_mode && (
                                <span>
                                  · {note.astrology_mode === 'western' ? 'Western' : 'Vedic'}
                                </span>
                              )}
                            </span>
                          )}
                          <span className="font-mono text-[10px] tabular-nums shrink-0">
                            {formatNoteDate(note.created_at)}
                          </span>
                        </div>

                        <p className="mt-1.5 font-cc-display text-[17px] font-medium text-[#3D3830] leading-snug line-clamp-1">
                          {note.title}
                        </p>

                        {isConversation ? (
                          <p className="mt-1 text-[11px] text-[#8B7355] font-medium">
                            <span className="font-mono tabular-nums">{msgCount}</span>{' '}
                            {msgCount === 1 ? 'message' : 'messages'} · Conversation transcript
                            {note.profile_label || transcript?.profileLabel
                              ? ` · ${note.profile_label || transcript?.profileLabel}`
                              : ''}
                          </p>
                        ) : (
                          <>
                            <p className="mt-1 text-xs text-[#5C5449]/85 line-clamp-2 leading-relaxed">
                              {plainSnippet}
                            </p>

                            {note.profile_label && (
                              <p className="mt-1.5 text-[11px] text-[#8B8275] font-medium">
                                Chart: {note.profile_label}
                              </p>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </SurfaceCard>

            {/* Right Detail / Editor Pane */}
            <SurfaceCard
              level="elevated"
              radius="2xl"
              padding="md"
              className={`lg:col-span-7 sm:p-7 min-h-[420px] ${
                mobileShowDetail ? 'block' : 'hidden lg:block'
              }`}
            >
              {mobileShowDetail && (
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="lg:hidden mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to notes</span>
                </button>
              )}

              {isComposingNew || (selectedNote && selectedNote.source_type === 'personal' && selectedNote.note_type !== 'conversation') ? (
                <form onSubmit={(e) => void handleSavePersonalNote(e)} className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#3D3830]/10">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B7355]">
                      <NotebookPen className="h-3.5 w-3.5" />
                      <span>{isComposingNew ? 'New Personal Note' : 'Personal Note'}</span>
                    </span>

                    {!isComposingNew && selectedNote && (
                      <div className="flex items-center gap-2">
                        {confirmDeleteId === selectedNote.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleDeleteNote(selectedNote.id)}
                              disabled={deletingId === selectedNote.id}
                              className="rounded-lg bg-[#7A3E36] text-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium cursor-pointer disabled:opacity-60"
                            >
                              {deletingId === selectedNote.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[#3D3830]/15 px-2.5 py-1 text-[11px] text-[#5C5449] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(selectedNote.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/12 px-2.5 py-1.5 text-xs text-[#7A3E36] hover:bg-[#7A3E36]/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#8B8275] mb-1">
                      Title
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      placeholder="Give this note a clear title..."
                      className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 font-cc-display text-lg font-medium text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#8B7355]"
                    />
                  </div>

                  {isComposingNew && profiles.length > 0 && (
                    <div>
                      <label className="block text-[11px] font-medium text-[#8B8275] mb-1">
                        Link to Chart (optional)
                      </label>
                      <CustomSelect
                        size="sm"
                        surface="canvas"
                        ariaLabel="Link to chart"
                        value={draftProfileId}
                        onChange={setDraftProfileId}
                        options={personalProfileOptions}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-medium text-[#8B8275] mb-1">
                      Reflection / Note
                    </label>
                    <textarea
                      rows={11}
                      value={draftContent}
                      onChange={(e) => setDraftContent(e.target.value)}
                      placeholder="Write your reflections, chart observations, or reminders..."
                      className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-3 text-sm leading-relaxed text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#8B7355]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-[#2D6A4F] font-medium">
                      {saveSuccessTick ? 'Saved cleanly' : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      {isComposingNew && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsComposingNew(false);
                            setSelectedNoteId(notes[0]?.id || null);
                            setMobileShowDetail(false);
                          }}
                          className="rounded-xl border border-[#3D3830]/15 px-3.5 py-2 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={!draftContent.trim() || isSavingPersonal}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-4 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isSavingPersonal && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>{isComposingNew ? 'Save Note' : 'Save Changes'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              ) : selectedNote && selectedNote.note_type === 'conversation' ? (
                /* Saved Immutable Conversation Transcript Snapshot */
                (() => {
                  const snapshot = selectedNote.transcript_json;
                  const msgs = Array.isArray(snapshot?.messages) ? snapshot!.messages : [];
                  const expertName = snapshot?.expertName || SOURCE_LABELS[selectedNote.source_type];
                  const expertSlug = snapshot?.expertSlug || undefined;
                  const avatarUrl = snapshot?.avatarUrl || null;
                  const msgCount = snapshot?.messageCount ?? msgs.length;
                  return (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#3D3830]/10">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B8275]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#5C5449]">
                              <AstrologerAvatar
                                name={expertName}
                                slug={expertSlug}
                                avatarUrl={avatarUrl}
                                size="2xs"
                              />
                              <span>{expertName}</span>
                            </span>
                            {(selectedNote.profile_label || snapshot?.profileLabel) && (
                              <span>· {selectedNote.profile_label || snapshot?.profileLabel}</span>
                            )}
                            <span className="font-mono text-[11px] tabular-nums">
                              · {msgCount} {msgCount === 1 ? 'message' : 'messages'}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums">
                              · {formatNoteDate(snapshot?.savedAt || selectedNote.created_at)}
                            </span>
                          </div>

                          <h2 className="font-cc-display text-2xl font-medium text-[#3D3830] leading-snug">
                            {selectedNote.title}
                          </h2>
                          <p className="text-[11px] text-[#8B7355]">
                            Saved conversation snapshot — independent from the original thread
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopyContent(selectedNote)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                          >
                            {copiedId === selectedNote.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          {confirmDeleteId === selectedNote.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteNote(selectedNote.id)}
                                disabled={deletingId === selectedNote.id}
                                className="rounded-lg bg-[#7A3E36] text-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-60"
                              >
                                {deletingId === selectedNote.id ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-[#3D3830]/15 px-2.5 py-1.5 text-xs text-[#5C5449] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(selectedNote.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/12 px-2.5 py-1.5 text-xs text-[#7A3E36] hover:bg-[#7A3E36]/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {msgs.length > 0 ? (
                        <div className="space-y-4 pt-1">
                          {msgs.map((msg) => {
                            if (msg.role === 'user') {
                              return (
                                <div key={msg.id} className="flex flex-col items-end">
                                  <div className="max-w-[85%] rounded-3xl rounded-tr-md bg-[#F1ECE3] border border-[#3D3830]/10 px-4 py-3 text-[13.5px] leading-relaxed text-[#3D3830] whitespace-pre-wrap">
                                    {msg.content}
                                  </div>
                                </div>
                              );
                            }

                            const widgets = Array.isArray(msg.timingWidgets)
                              ? msg.timingWidgets
                              : [];
                            const widgetMap = new Map<string, TimingProgressWidget>();
                            for (const w of widgets) {
                              if (w && w.id) widgetMap.set(w.id.toLowerCase(), w);
                            }
                            const segments = splitMarkdownWithTimingWidgets(
                              msg.content,
                              widgetMap
                            );
                            const renderedWidgetIds = new Set(
                              segments
                                .filter((s) => s.kind === 'widget')
                                .map((s) => s.widget.id.toLowerCase())
                            );
                            const unplacedWidgets = widgets.filter(
                              (w) => w && w.id && !renderedWidgetIds.has(w.id.toLowerCase())
                            );

                            return (
                              <article
                                key={msg.id}
                                className="space-y-2 border-b border-[#3D3830]/10 pb-4 last:border-b-0 last:pb-0"
                              >
                                <div className="inline-flex items-center gap-1.5">
                                  <AstrologerAvatar
                                    name={expertName}
                                    slug={msg.expert_used || expertSlug}
                                    avatarUrl={avatarUrl}
                                    size="2xs"
                                  />
                                  <span className="text-[11px] font-medium text-[#8B8275]">
                                    {expertName}
                                  </span>
                                </div>
                                <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2]/60 px-4 py-3.5 min-w-0">
                                  {segments.map((seg, i) =>
                                    seg.kind === 'widget' ? (
                                      <TimingProgressBar
                                        key={`${msg.id}-tw-${i}`}
                                        widget={seg.widget}
                                        inCard={true}
                                      />
                                    ) : (
                                      <ReactMarkdown
                                        key={`${msg.id}-md-${i}`}
                                        remarkPlugins={[remarkGfm]}
                                        components={MARKDOWN_COMPONENTS}
                                      >
                                        {seg.text}
                                      </ReactMarkdown>
                                    )
                                  )}
                                  {unplacedWidgets.map((w) => (
                                    <TimingProgressBar
                                      key={`${msg.id}-tw-extra-${w.id}`}
                                      widget={w}
                                      inCard={true}
                                    />
                                  ))}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="pt-1">
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={MARKDOWN_COMPONENTS}
                          >
                            {selectedNote.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : selectedNote ? (
                /* Saved Insight from Chat / Companion / Apps / Reports — strictly non-editable */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#3D3830]/10">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B8275]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#5C5449]">
                          <SourceIcon
                            source={selectedNote.source_type}
                            className="h-3.5 w-3.5 text-[#8B7355]"
                          />
                          <span>{SOURCE_LABELS[selectedNote.source_type]}</span>
                        </span>
                        {selectedNote.astrology_mode && (
                          <span>
                            ·{' '}
                            {selectedNote.astrology_mode === 'western'
                              ? 'Western'
                              : 'Vedic'}
                          </span>
                        )}
                        {selectedNote.profile_label && (
                          <span>· {selectedNote.profile_label}</span>
                        )}
                        <span className="font-mono text-[11px] tabular-nums">
                          · {formatNoteDate(selectedNote.created_at)}
                        </span>
                      </div>

                      <h2 className="font-cc-display text-2xl font-medium text-[#3D3830] leading-snug">
                        {selectedNote.title}
                      </h2>
                      <p className="text-[11px] text-[#8B8275]">
                        Saved insight (read-only)
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {selectedNote.source_type === 'council' &&
                        companionCatalog.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenHandoffFromNote(selectedNote)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                          >
                            <HeartHandshake className="h-3.5 w-3.5" />
                            <span>Talk with {COMPANION_LABEL_SINGULAR}</span>
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => void handleCopyContent(selectedNote)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                      >
                        {copiedId === selectedNote.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      {confirmDeleteId === selectedNote.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleDeleteNote(selectedNote.id)}
                            disabled={deletingId === selectedNote.id}
                            className="rounded-lg bg-[#7A3E36] text-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-60"
                          >
                            {deletingId === selectedNote.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[#3D3830]/15 px-2.5 py-1.5 text-xs text-[#5C5449] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedNote.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/12 px-2.5 py-1.5 text-xs text-[#7A3E36] hover:bg-[#7A3E36]/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-1">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={MARKDOWN_COMPONENTS}
                    >
                      {selectedNote.content}
                    </ReactMarkdown>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-6 space-y-2">
                  <Bookmark className="h-6 w-6 text-[#8B8275]" />
                  <p className="font-cc-display text-xl font-medium text-[#3D3830]">
                    Select a note to read
                  </p>
                  <p className="text-xs text-[#8B8275] max-w-xs">
                    Or create a new personal note to capture chart observations and questions.
                  </p>
                </div>
              )}
            </SurfaceCard>
          </div>
        )}
      </div>

      <CouncilToCompanionModal
        isOpen={Boolean(handoffSource)}
        source={handoffSource}
        companions={companionCatalog}
        submittingSlug={handoffSubmittingSlug}
        onClose={() => {
          if (!handoffSubmittingSlug) setHandoffSource(null);
        }}
        onConfirm={handleConfirmNoteHandoff}
      />
    </div>
  );
};

export default NotesPage;
