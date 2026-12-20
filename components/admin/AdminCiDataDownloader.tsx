import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  FileCode2,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import CustomSelect, { type CustomSelectOption } from '../app/CustomSelect';
import CustomDatePicker from '../app/CustomDatePicker';

export type AdminCiExportVariant =
  | 'micro_natal'
  | 'full_natal'
  | 'micro_temporal'
  | 'full_temporal'
  | 'micro_combined'
  | 'full_combined'
  | 'domain_slice'
  | 'portable_natal'
  | 'portable_temporal'
  | 'natal_dedup_json'
  | 'temporal_dedup_json';

interface AdminExportProfileItem {
  id: string;
  userId: string;
  isOwnedByAdmin: boolean;
  ownerEmail: string | null;
  name: string;
  shortName: string | null;
  isDefault: boolean;
  birthDate: string | null;
  birthCity: string | null;
  birthCountry: string | null;
  isActivated: boolean;
  updatedAt: string | null;
  hasNatalSnapshot: boolean;
  engineBundleVersion: string | null;
  bridgeStatus: string | null;
  natalCacheIdentityHash: string | null;
  snapshotUpdatedAt: string | null;
}

interface ExportResultMetadata {
  profileId: string;
  profileLabel: string;
  ownerEmail: string | null;
  isOwnedByAdmin: boolean;
  variant: AdminCiExportVariant;
  targetDateIso: string | null;
  houseFrame: string;
  domain: string | null;
  source: string;
  bytes: number;
  approxTokensDiv4: number;
  natalCacheIdentityHash: string | null;
  engineBundleVersion: string | null;
  temporalEpoch: string;
  temporalTransitVariantKey: string | null;
  includesTemporal: boolean;
  includesCoordinates: boolean;
  generatedAtUtc: string;
}

interface ExportResponsePayload {
  ok: boolean;
  filename: string;
  mimeType: string;
  content: string;
  metadata: ExportResultMetadata;
}

interface AdminCiDataDownloaderProps {
  getAccessToken: () => Promise<string | null>;
}

const VARIANT_OPTIONS: Array<CustomSelectOption & { value: AdminCiExportVariant }> = [
  {
    value: 'micro_natal',
    label: 'Micro CI — Natal Only (.md)',
    hint: 'Compact Chat sheet stored in natal_md_micro',
  },
  {
    value: 'micro_temporal',
    label: 'Micro CI — Temporal Only (.md)',
    hint: 'Active epoch v3 timing sheet injected in Chat',
  },
  {
    value: 'micro_combined',
    label: 'Micro CI — Natal + Temporal (.md)',
    hint: 'Unified Chat-size consultation sheet',
  },
  {
    value: 'full_natal',
    label: 'Full CI — Natal Only (.md)',
    hint: 'Complete lossless Natal sheet (natal_md_full_gz)',
  },
  {
    value: 'full_temporal',
    label: 'Full CI — Temporal Only (.md)',
    hint: 'Complete timing sheet + 3-year horizon',
  },
  {
    value: 'full_combined',
    label: 'Full CI — Natal + Temporal (.md)',
    hint: 'Complete unified lossless Markdown sheet',
  },
  {
    value: 'domain_slice',
    label: 'Domain Slice CI (.md)',
    hint: 'Natal bedrock + selected K08 domain + timing',
  },
  {
    value: 'portable_natal',
    label: 'Portable External AI — Natal Pack (.md)',
    hint: 'With starter prompt & optional coord scrubbing',
  },
  {
    value: 'portable_temporal',
    label: 'Portable External AI — Temporal Refresh (.md)',
    hint: 'Date-anchored refresh pack with starter prompt',
  },
  {
    value: 'natal_dedup_json',
    label: 'Canonical Natal Dedup Form A (.json)',
    hint: 'Raw structured full_natal_intelligence.v1 JSON',
  },
  {
    value: 'temporal_dedup_json',
    label: 'Canonical Temporal Dedup Form A (.json)',
    hint: 'Raw structured full_temporal_intelligence.v1 JSON',
  },
];

const HOUSE_FRAME_OPTIONS: CustomSelectOption[] = [
  { value: 'whole_sign', label: 'Whole Sign (Parashari default)' },
  { value: 'sripati', label: 'Sripati Bhava' },
  { value: 'placidus', label: 'Placidus' },
];

const DOMAIN_OPTIONS: CustomSelectOption[] = [
  { value: 'career', label: 'Career' },
  { value: 'wealth', label: 'Wealth' },
  { value: 'relationships', label: 'Relationships' },
  { value: 'education', label: 'Education' },
  { value: 'family', label: 'Family' },
  { value: 'creativity', label: 'Creativity' },
  { value: 'residence', label: 'Residence' },
  { value: 'social_influence', label: 'Social Influence' },
  { value: 'spirituality', label: 'Spirituality' },
];

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerBlobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const AdminCiDataDownloader: React.FC<AdminCiDataDownloaderProps> = ({ getAccessToken }) => {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  const [searchQuery, setSearchQuery] = useState('');
  const [profiles, setProfiles] = useState<AdminExportProfileItem[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [profilesError, setProfilesError] = useState<string | null>(null);
  const [temporalEpoch, setTemporalEpoch] = useState<string>('v3');

  const [selectedProfileId, setSelectedProfileId] = useState('');
  const [variant, setVariant] = useState<AdminCiExportVariant>('micro_combined');
  const [targetDateIso, setTargetDateIso] = useState(todayIso);
  const [houseFrame, setHouseFrame] = useState('whole_sign');
  const [domain, setDomain] = useState('career');
  const [includeTemporal, setIncludeTemporal] = useState(true);
  const [includeCoordinates, setIncludeCoordinates] = useState(false);
  const [allowTemporalRegen, setAllowTemporalRegen] = useState(true);

  const [exportingMode, setExportingMode] = useState<'download' | 'preview' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ExportResponsePayload | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadProfiles = useCallback(
    async (nextScope: 'mine' | 'all') => {
      setLoadingProfiles(true);
      setProfilesError(null);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error('Not signed in.');
        const res = await fetch(`/api/admin/ci-exports/profiles?scope=${nextScope}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load profiles.');
        }
        const list = Array.isArray(data.profiles) ? (data.profiles as AdminExportProfileItem[]) : [];
        setProfiles(list);
        if (typeof data.temporalEpoch === 'string' && data.temporalEpoch) {
          setTemporalEpoch(data.temporalEpoch);
        }
        setSelectedProfileId((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          const firstReady = list.find((p) => p.hasNatalSnapshot);
          return firstReady?.id || list[0]?.id || '';
        });
      } catch (err) {
        setProfilesError(err instanceof Error ? err.message : 'Unable to load profiles.');
      } finally {
        setLoadingProfiles(false);
      }
    },
    [getAccessToken]
  );

  useEffect(() => {
    void loadProfiles(scope);
  }, [loadProfiles, scope]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.shortName || '').toLowerCase().includes(q) ||
        (p.birthCity || '').toLowerCase().includes(q) ||
        (p.birthCountry || '').toLowerCase().includes(q) ||
        (p.ownerEmail || '').toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q)
    );
  }, [profiles, searchQuery]);

  const selectedProfile = useMemo(
    () => profiles.find((p) => p.id === selectedProfileId) || null,
    [profiles, selectedProfileId]
  );

  const profileOptions: CustomSelectOption[] = useMemo(() => {
    if (filteredProfiles.length === 0) {
      return [];
    }
    return filteredProfiles.map((p) => {
      const displayName = p.shortName ? `${p.name} (${p.shortName})` : p.name;
      const readiness = p.hasNatalSnapshot ? 'CI Ready' : 'No Snapshot';
      const ownerTag = scope === 'all' && p.ownerEmail ? ` · ${p.ownerEmail}` : '';
      const loc = [p.birthCity, p.birthCountry].filter(Boolean).join(', ');
      return {
        value: p.id,
        label: displayName,
        hint: `${readiness}${loc ? ` · ${loc}` : ''}${ownerTag}`,
      };
    });
  }, [filteredProfiles, scope]);

  const usesTemporalControls =
    variant === 'micro_temporal' ||
    variant === 'full_temporal' ||
    variant === 'micro_combined' ||
    variant === 'full_combined' ||
    variant === 'portable_temporal' ||
    variant === 'temporal_dedup_json' ||
    ((variant === 'domain_slice' || variant === 'portable_natal') && includeTemporal);

  const supportsOptionalTemporalToggle = variant === 'domain_slice' || variant === 'portable_natal';
  const isPortableVariant = variant === 'portable_natal' || variant === 'portable_temporal';

  const handleRunExport = async (action: 'download' | 'preview') => {
    if (!selectedProfileId) {
      setExportError('Select a chart profile first.');
      return;
    }
    setExportingMode(action);
    setExportError(null);
    setCopied(false);

    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Not signed in.');

      const res = await fetch(
        `/api/admin/ci-exports/profiles/${encodeURIComponent(selectedProfileId)}/download`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            variant,
            targetDateIso,
            houseFrame,
            domain: variant === 'domain_slice' ? domain : undefined,
            includeTemporal: supportsOptionalTemporalToggle ? includeTemporal : true,
            includeCoordinates: isPortableVariant ? includeCoordinates : true,
            allowTemporalRegen,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to export CI data.');
      }

      const payload = data as ExportResponsePayload;
      setLastResult(payload);

      if (action === 'download') {
        triggerBlobDownload(payload.content, payload.filename, payload.mimeType);
      } else {
        setShowPreview(true);
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Unable to export CI data.');
    } finally {
      setExportingMode(null);
    }
  };

  const handleCopyPreview = async () => {
    if (!lastResult?.content) return;
    try {
      await navigator.clipboard.writeText(lastResult.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setExportError('Clipboard copy failed. Use Download File instead.');
    }
  };

  return (
    <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-[#B8965A]" />
            <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
              Chart Intelligence (CI) Data Exporter
            </h3>
          </div>
          <p className="text-xs text-[#8B8275] mt-0.5 max-w-3xl">
            Admin-only download and inspection of Micro, Full, Domain Slice, Portable External AI, and
            Canonical Dedup JSON sheets — zero credit deductions. Temporal exports target epoch{' '}
            <span className="font-mono text-[#5C5449]">{temporalEpoch}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-[#3D3830]/12 bg-[#F1ECE3] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-full px-3 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'mine'
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              My Saved Charts
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-full px-3 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'all'
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              All User Charts
            </button>
          </div>

          <button
            type="button"
            disabled={loadingProfiles}
            onClick={() => void loadProfiles(scope)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingProfiles ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Search + Profile Selector */}
        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-[#3D3830]">
              Chart Profile ({filteredProfiles.length})
            </label>
            {selectedProfile && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                  selectedProfile.hasNatalSnapshot ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'
                }`}
              >
                <ShieldCheck className="h-3 w-3" />
                {selectedProfile.hasNatalSnapshot ? 'Snapshot Ready' : 'No Snapshot Yet'}
              </span>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8B8275]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                scope === 'all'
                  ? 'Filter by chart name, city, owner email, or profile ID...'
                  : 'Filter your saved charts...'
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-9 pr-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
            />
          </div>

          <CustomSelect
            value={selectedProfileId}
            onChange={setSelectedProfileId}
            options={profileOptions}
            placeholder={
              loadingProfiles
                ? 'Loading charts...'
                : profileOptions.length === 0
                  ? scope === 'mine'
                    ? 'No charts saved under your admin account'
                    : 'No matching charts found'
                  : 'Select a chart profile'
            }
            disabled={loadingProfiles || profileOptions.length === 0}
            ariaLabel="Select chart profile for CI export"
            surface="canvas"
            size="sm"
            searchable
          />
        </div>

        {/* Version Selector */}
        <div className="lg:col-span-6 space-y-2">
          <label className="text-xs font-medium text-[#3D3830]">CI Data Version</label>
          <CustomSelect
            value={variant}
            onChange={(val) => setVariant(val as AdminCiExportVariant)}
            options={VARIANT_OPTIONS}
            ariaLabel="Select CI data version"
            surface="canvas"
            size="sm"
          />

          {/* Selected Profile Quick Meta */}
          {selectedProfile && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8B8275] pt-0.5">
              {selectedProfile.birthDate && (
                <span className="font-mono">{selectedProfile.birthDate}</span>
              )}
              {selectedProfile.ownerEmail && (
                <span className="truncate max-w-[220px]">Owner: {selectedProfile.ownerEmail}</span>
              )}
              {selectedProfile.natalCacheIdentityHash && (
                <span className="font-mono">
                  Hash: {selectedProfile.natalCacheIdentityHash.slice(0, 10)}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Contextual Options Row */}
      {(usesTemporalControls || supportsOptionalTemporalToggle || isPortableVariant || variant === 'domain_slice') && (
        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {variant === 'domain_slice' && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-[#5C5449]">K08 Domain</label>
              <CustomSelect
                value={domain}
                onChange={setDomain}
                options={DOMAIN_OPTIONS}
                ariaLabel="Select K08 domain"
                surface="elevated"
                size="sm"
              />
            </div>
          )}

          {usesTemporalControls && (
            <>
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[#5C5449]">Target Date (UTC)</label>
                <CustomDatePicker
                  value={targetDateIso}
                  onChange={(d) => {
                    if (d) setTargetDateIso(d);
                  }}
                  ariaLabel="Target date for temporal CI export"
                  minYear={1900}
                  maxYear={2100}
                  surface="elevated"
                  size="sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[#5C5449]">House Frame</label>
                <CustomSelect
                  value={houseFrame}
                  onChange={setHouseFrame}
                  options={HOUSE_FRAME_OPTIONS}
                  ariaLabel="Select house frame"
                  surface="elevated"
                  size="sm"
                />
              </div>
            </>
          )}

          <div className="space-y-2 text-xs text-[#5C5449]">
            {supportsOptionalTemporalToggle && (
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeTemporal}
                  onChange={(e) => setIncludeTemporal(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#4A453D] rounded"
                />
                <span>Include Temporal overlay</span>
              </label>
            )}

            {usesTemporalControls && (
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowTemporalRegen}
                  onChange={(e) => setAllowTemporalRegen(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#4A453D] rounded"
                />
                <span>Auto-refresh if missing / pre-{temporalEpoch}</span>
              </label>
            )}

            {isPortableVariant && (
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeCoordinates}
                  onChange={(e) => setIncludeCoordinates(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#4A453D] rounded"
                />
                <span>Include exact birth coordinates</span>
              </label>
            )}
          </div>
        </div>
      )}

      {/* Notices */}
      {profilesError && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-2.5 text-xs text-[#7A3E36]">
          {profilesError}
        </div>
      )}
      {exportError && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-2.5 text-xs text-[#7A3E36]">
          {exportError}
        </div>
      )}

      {/* Actions + Last Export Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={!selectedProfileId || exportingMode !== null}
            onClick={() => void handleRunExport('download')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exportingMode === 'download' ? 'Preparing...' : 'Download File'}</span>
          </button>

          <button
            type="button"
            disabled={!selectedProfileId || exportingMode !== null}
            onClick={() => void handleRunExport('preview')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Eye className="h-3.5 w-3.5 text-[#8B7355]" />
            <span>{exportingMode === 'preview' ? 'Loading...' : 'Preview / Inspect'}</span>
          </button>
        </div>

        {lastResult && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5C5449]">
            <span className="font-mono text-[#3D3830]">{lastResult.filename}</span>
            <span className="font-mono tabular-nums">{formatBytes(lastResult.metadata.bytes)}</span>
            <span className="font-mono tabular-nums">
              ~{lastResult.metadata.approxTokensDiv4.toLocaleString()} tok
            </span>
            <span className="text-[#8B8275]">Source: {lastResult.metadata.source}</span>
          </div>
        )}
      </div>

      {/* Inline Preview Drawer */}
      {showPreview && lastResult && (
        <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 bg-[#F1ECE3]/70 px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5C5449]">
              <span className="font-medium text-[#3D3830]">{lastResult.filename}</span>
              {lastResult.metadata.temporalTransitVariantKey && (
                <span className="font-mono text-[#2D6A4F]">
                  {lastResult.metadata.temporalTransitVariantKey}
                </span>
              )}
              {lastResult.metadata.natalCacheIdentityHash && (
                <span className="font-mono">
                  natal:{lastResult.metadata.natalCacheIdentityHash.slice(0, 12)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyPreview()}
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-[#2D6A4F]" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(lastResult.content, lastResult.filename, lastResult.mimeType)
                }
                className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#FAF7F2] cursor-pointer"
              >
                <Download className="h-3 w-3" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                aria-label="Close preview"
                className="p-1 rounded-lg text-[#5C5449] hover:bg-[#EAE3D7] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <pre className="max-h-[420px] overflow-auto p-4 font-mono text-[11px] leading-relaxed text-[#3D3830] whitespace-pre-wrap break-words">
            {lastResult.content.length > 150_000
              ? `${lastResult.content.slice(0, 150_000)}\n\n... [Preview truncated at 150,000 chars — click Download for full file]`
              : lastResult.content}
          </pre>
        </div>
      )}
    </section>
  );
};

export default AdminCiDataDownloader;
