import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  Download,
  Eye,
  FileCode2,
  FileJson,
  FlaskConical,
  History,
  Info,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CustomDatePicker from '../app/CustomDatePicker';
import CustomSelect, { type CustomSelectOption } from '../app/CustomSelect';
import AnalyticalLensImportExportModal from './AnalyticalLensImportExportModal';
import type { ModelChoiceOption } from './PromptLibraryManager';
import {
  classifyRunDiagnosticDisplay,
  DIGEST_SOURCE_CATALOG,
  deriveScopeClassification,
  extractRunExecutionTelemetry,
  normalizeSourceSpec,
  type AnalyticalLensImportResult,
  type AnalyticalLensRecord,
  type AssembledSectionStat,
  type DigestBlockDescriptor,
  type DigestCatalogGroup,
  type LensModelParams,
  type LensVersionSnapshot,
  type MandatoryEpistemicHeader,
  type WorkingNoteChartSourceKind,
  type WorkingNoteExecutionTelemetry,
  type WorkingNoteHouseFrame,
  type WorkingNoteReasoningEffort,
  type WorkingNoteRunKind,
  type WorkingNoteRunRecord,
  type WorkingNoteRunStatus,
  type WorkingNoteScopeClassification,
  type WorkingNoteSourceSpec,
} from '../../lib/workingNotesTypes';

interface AdminWorkingNotesManagerProps {
  getAccessToken: () => Promise<string | null>;
  modelOptions: ModelChoiceOption[];
}

type WorkingNotesSubTab = 'lenses' | 'playground' | 'collection' | 'history';
type DataAssemblyMode = 'auto' | 'mode_b_persisted_slices';

interface BenchmarkFixtureOption {
  fixtureKey: string;
  label: string;
  description: string;
  expectedOrigin: string;
  defaultTargetDateIso: string;
  providerLabel: string;
}

interface ProfileChartOption {
  id: string;
  user_id: string;
  name: string;
  short_name: string | null;
  is_default: boolean;
  birth_date: string;
  birth_city: string;
  birth_state: string | null;
  birth_country: string;
  is_activated: boolean;
  updated_at: string;
}

interface DigestSubModuleTreeStats {
  key: string;
  path: string;
  label: string;
  description: string;
  present: boolean;
  bytes: number;
  estimatedTokens: number;
}

interface DigestBlockTreeStats {
  digestKind: 'natal' | 'timing';
  key: string;
  path: string;
  label: string;
  description: string;
  present: boolean;
  availability: string | null;
  bytes: number;
  estimatedTokens: number;
  subModules: DigestSubModuleTreeStats[];
}

interface DigestOmissionView {
  digestKind?: 'natal' | 'timing';
  code?: string;
  domain?: string;
  reason?: string;
  detail?: string;
}

interface DigestInspectionTreeResponse {
  inspectionKind: 'tree';
  chartSourceKind: WorkingNoteChartSourceKind;
  chartLabel: string;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  assemblyMode: DataAssemblyMode;
  cacheHit: boolean;
  digestSchemaVersions: {
    natal: string | null;
    timing: string | null;
  };
  evidenceOrigin: {
    natal: string | null;
    timing: string | null;
  };
  identitySummary: {
    profileId: string | null;
    profileName: string | null;
    birthDate: string | null;
    birthTimePrecision: string | null;
    ianaTimezone: string | null;
    locationLabel: string | null;
    tradition: string;
    ayanamsa: string | null;
    nodeConvention: string | null;
  };
  omissionCount: number;
  omissions: DigestOmissionView[];
  groups: Array<{
    digestKind: 'natal' | 'timing';
    path: 'natal' | 'timing';
    label: string;
    available: boolean;
    totalBytes: number;
    estimatedTokens: number;
    blocks: DigestBlockTreeStats[];
  }>;
}

interface DigestInspectionSliceResponse {
  inspectionKind: 'slice';
  chartSourceKind: WorkingNoteChartSourceKind;
  chartLabel: string;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  assemblyMode: DataAssemblyMode;
  cacheHit: boolean;
  omissionCount: number;
  omissions: DigestOmissionView[];
  modulePath: string;
  digestKind: 'natal' | 'timing';
  evidenceOrigin: string | null;
  data: unknown;
  bytes: number;
  estimatedTokens: number;
}

interface SourcePreviewResponse {
  lensId: string | null;
  chartSourceKind: WorkingNoteChartSourceKind;
  chartLabel: string;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string;
  houseFrame: WorkingNoteHouseFrame;
  mode: DataAssemblyMode;
  engineBundleVersion: string | null;
  digestSchemaVersion: string | null;
  natalCacheIdentityHash: string | null;
  temporalCacheIdentityHash: string | null;
  evidenceOrigin: {
    natal: string | null;
    timing: string | null;
  };
  cacheHit: boolean;
  natalReusedFromCache: boolean;
  scopeClassification: WorkingNoteScopeClassification;
  normalizedSourceSpec: WorkingNoteSourceSpec;
  ignoredInvalidPaths: string[];
  missingRequestedPaths: string[];
  assembledSourceBytes: number;
  estimatedInputTokens: number;
  perSectionStats: AssembledSectionStat[];
  sourceSpecHash: string;
  assembledSourceHash: string;
  mandatoryEpistemicHeader: MandatoryEpistemicHeader;
  compactJson: string;
}

interface CollectionSummary {
  collectionRunId: string;
  totalRuns: number;
  completedCount: number;
  failedCount: number;
  abortedCount: number;
  runningCount: number;
  totalTokensIn: number;
  totalTokensOut: number;
  totalCostUsd: number | null;
  totalLatencyMs: number;
  chartLabel: string | null;
  chartSourceKind: WorkingNoteChartSourceKind | null;
  profileId: string | null;
  fixtureKey: string | null;
  targetDateIso: string | null;
  houseFrame: string | null;
  createdAt: string | null;
}

interface LensDraft {
  id: string | null;
  slug: string;
  name: string;
  description: string;
  source_spec_json: WorkingNoteSourceSpec;
  system_prompt: string;
  user_prompt_template: string;
  model_id: string;
  temperature: string;
  maxTokens: string;
  disableReasoning: boolean;
  reasoningEffort: '' | WorkingNoteReasoningEffort;
  is_active: boolean;
  sort_order: string;
  version: number;
  previous_versions: LensVersionSnapshot[];
}

interface IndividualStreamState {
  running: boolean;
  phase: string;
  runId: string | null;
  outputMarkdown: string;
  modelUsed: string | null;
  tokensIn: number | null;
  tokensOut: number | null;
  actualCostUsd: number | null;
  latencyMs: number | null;
  evidenceOrigin: string | null;
  sourceSpecHash: string | null;
  assembledSourceHash: string | null;
  assembledSourceBytes: number | null;
  estimatedInputTokens: number | null;
  contextWarning: string | null;
  cacheHit: boolean | null;
  telemetry: WorkingNoteExecutionTelemetry | null;
  error: string | null;
  completedRun: WorkingNoteRunRecord | null;
}

interface CollectionItemProgress {
  lensId: string;
  lensSlug: string;
  lensName: string;
  scopeClassification: WorkingNoteScopeClassification;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'aborted';
  runId: string | null;
  outputMarkdown: string;
  run: WorkingNoteRunRecord | null;
  error: string | null;
  estimatedInputTokens: number | null;
  modelUsed: string | null;
}

const HOUSE_FRAME_OPTIONS: CustomSelectOption[] = [
  { value: 'whole_sign', label: 'Whole Sign (D1 Rasi)' },
  { value: 'sripati', label: 'Sripati (Bhava Chalit)' },
  { value: 'placidus', label: 'Placidus (KP Cusps)' },
];

const DATA_MODE_OPTIONS: CustomSelectOption[] = [
  {
    value: 'auto',
    label: 'Auto / Full Canonical',
    hint: 'Runs full V2/K01–K10/T01–T08 pipeline from chart source',
  },
  {
    value: 'mode_b_persisted_slices',
    label: 'Mode B · Persisted Slices',
    hint: 'Projects saved Mode B snapshot slices without recomputation',
  },
];

const REASONING_EFFORT_OPTIONS: CustomSelectOption[] = [
  {
    value: '',
    label: 'Model Default',
    hint: 'Uses provider default reasoning behavior',
  },
  {
    value: 'low',
    label: 'Low Effort',
    hint: 'Minimal reasoning budget; reserves tokens for visible note',
  },
  {
    value: 'medium',
    label: 'Medium Effort',
    hint: 'Balanced reasoning depth and output headroom',
  },
  {
    value: 'high',
    label: 'High Effort',
    hint: 'Deep reasoning (ensure sufficient Max Tokens)',
  },
];

const MARKDOWN_PROSE_CLASSES =
  'text-[13px] text-[#5C5449] leading-relaxed space-y-3 ' +
  '[&_h1]:font-cc-display [&_h1]:text-2xl [&_h1]:font-medium [&_h1]:text-[#3D3830] [&_h1]:mt-4 [&_h1]:mb-2 ' +
  '[&_h2]:font-cc-display [&_h2]:text-xl [&_h2]:font-medium [&_h2]:text-[#3D3830] [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h2]:border-b [&_h2]:border-[#3D3830]/10 [&_h2]:pb-1 ' +
  '[&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#3D3830] [&_h3]:mt-3 [&_h3]:mb-1 ' +
  '[&_h4]:text-xs [&_h4]:font-semibold [&_h4]:uppercase [&_h4]:tracking-wider [&_h4]:text-[#8B8275] [&_h4]:mt-2.5 ' +
  '[&_p]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-[#3D3830] ' +
  '[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 ' +
  '[&_blockquote]:border-l-2 [&_blockquote]:border-[#B8965A] [&_blockquote]:bg-[#F1ECE3]/55 [&_blockquote]:px-3.5 [&_blockquote]:py-2 [&_blockquote]:rounded-r-xl [&_blockquote]:italic [&_blockquote]:text-[#5C5449] ' +
  '[&_code]:font-mono [&_code]:text-[11px] [&_code]:bg-[#F1ECE3] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded ' +
  '[&_pre]:bg-[#F1ECE3] [&_pre]:border [&_pre]:border-[#3D3830]/10 [&_pre]:p-3 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_pre_code]:bg-transparent [&_pre_code]:p-0 ' +
  '[&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_table]:my-2 ' +
  '[&_th]:text-left [&_th]:font-medium [&_th]:text-[#3D3830] [&_th]:bg-[#F1ECE3]/80 [&_th]:border [&_th]:border-[#3D3830]/12 [&_th]:px-2.5 [&_th]:py-1.5 ' +
  '[&_td]:border [&_td]:border-[#3D3830]/10 [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top ' +
  '[&_hr]:border-[#3D3830]/12 [&_hr]:my-3';

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function slugifyLensName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatTokens(tokens: number | null | undefined): string {
  if (tokens === null || tokens === undefined || !Number.isFinite(tokens)) return '—';
  return Number(tokens).toLocaleString();
}

function formatCostUsd(cost: number | null | undefined): string {
  if (cost === null || cost === undefined || !Number.isFinite(Number(cost))) return '—';
  const n = Number(cost);
  if (n === 0) return '$0.0000';
  if (n < 0.01) return `$${n.toFixed(5)}`;
  return `$${n.toFixed(4)}`;
}

function formatLatencyMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(Number(ms))) return '—';
  const n = Number(ms);
  if (n < 1000) return `${Math.round(n)} ms`;
  return `${(n / 1000).toFixed(2)} s`;
}

function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function scopeLabel(scope: WorkingNoteScopeClassification): string {
  return scope === 'timing_dependent' ? 'Timing-Dependent' : 'Natal-Only';
}

function emptyLensDraft(sortOrder = 100): LensDraft {
  return {
    id: null,
    slug: '',
    name: '',
    description: '',
    source_spec_json: {
      selectedPaths: ['natal.epistemicFoundation'],
      includeAvailabilityFlags: true,
    },
    system_prompt:
      'You are an analytical Jyotish research assistant producing structured Working Notes strictly grounded in the provided deterministic digest JSON.',
    user_prompt_template:
      'Produce a concise, evidence-cited Working Note for {{lens_name}}.\n\nChart: {{chart_label}}\nTarget Date: {{target_date_iso}}\nHouse Frame: {{house_frame}}\n\nAuthoritative Digest Source JSON:\n{{source_json}}',
    model_id: '',
    temperature: '0.3',
    maxTokens: '4096',
    disableReasoning: false,
    reasoningEffort: '',
    is_active: true,
    sort_order: String(sortOrder),
    version: 1,
    previous_versions: [],
  };
}

function lensRecordToDraft(lens: AnalyticalLensRecord): LensDraft {
  const params: LensModelParams = lens.model_params_json || {};
  const effort =
    params.reasoningEffort === 'low' ||
    params.reasoningEffort === 'medium' ||
    params.reasoningEffort === 'high'
      ? params.reasoningEffort
      : '';
  return {
    id: lens.id,
    slug: lens.slug,
    name: lens.name,
    description: lens.description || '',
    source_spec_json: normalizeSourceSpec(lens.source_spec_json).spec,
    system_prompt: lens.system_prompt || '',
    user_prompt_template: lens.user_prompt_template || '',
    model_id: lens.model_id || '',
    temperature:
      params.temperature !== undefined && params.temperature !== null
        ? String(params.temperature)
        : '',
    maxTokens:
      params.maxTokens !== undefined && params.maxTokens !== null
        ? String(params.maxTokens)
        : '',
    disableReasoning: Boolean(params.disableReasoning),
    reasoningEffort: effort,
    is_active: Boolean(lens.is_active),
    sort_order: String(lens.sort_order ?? 100),
    version: lens.version ?? 1,
    previous_versions: Array.isArray(lens.previous_versions) ? lens.previous_versions : [],
  };
}

const RunExecutionDiagnosticNotice: React.FC<{
  run: Pick<WorkingNoteRunRecord, 'status' | 'error_message'> &
    Partial<Pick<WorkingNoteRunRecord, 'prompt_snapshot_json' | 'output_markdown'>> | null;
  telemetry?: WorkingNoteExecutionTelemetry | null;
  fallbackError?: string | null;
}> = ({ run, telemetry: explicitTelemetry, fallbackError }) => {
  const diag = run ? classifyRunDiagnosticDisplay(run) : null;
  const telemetry = explicitTelemetry ?? diag?.telemetry ?? null;
  const errorText = run?.error_message || fallbackError || null;
  const showTruncated = diag?.outcome === 'truncated';
  const showFallback = Boolean(telemetry?.reasoningFallbackApplied && telemetry.reasoningFallbackReason);
  const showMissingTelemetry = Boolean(telemetry?.providerTelemetryMissing && run?.status === 'completed');

  if (!showTruncated && !errorText && !showFallback && !showMissingTelemetry) {
    return null;
  }

  return (
    <div className="space-y-2">
      {showTruncated && (
        <div className="rounded-xl border border-[#B8965A]/45 bg-[#B8965A]/12 px-3.5 py-2.5 text-xs text-[#3D3830] space-y-1">
          <p className="font-semibold text-[#7A3E36]">
            Truncated Partial Output — Not Complete / Not Production-Usable
          </p>
          <p className="text-[#5C5449]">
            {errorText ||
              'Generation hit the output token limit before finishing. Partial markdown is preserved below for inspection only.'}
          </p>
        </div>
      )}

      {!showTruncated && errorText && (
        <div className="rounded-xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-3.5 py-2.5 text-xs text-[#7A3E36]">
          {errorText}
        </div>
      )}

      {showFallback && telemetry?.reasoningFallbackReason && (
        <div className="rounded-xl border border-[#B8965A]/35 bg-[#B8965A]/10 px-3.5 py-2 text-xs text-[#5C5449]">
          <span className="font-medium text-[#3D3830]">Reasoning Fallback Disclosure: </span>
          {telemetry.reasoningFallbackReason}
        </div>
      )}

      {showMissingTelemetry && (
        <div className="rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3]/65 px-3.5 py-2 text-[11px] text-[#5C5449]">
          Provider omitted finish_reason metadata; completed status was determined from non-empty visible output.
        </div>
      )}
    </div>
  );
};

function isPathCoveredBySelected(
  selectedPaths: string[],
  targetPath: string
): boolean {
  if (selectedPaths.includes(targetPath)) return true;
  const parts = targetPath.split('.');
  if (parts.length >= 2 && selectedPaths.includes(parts[0])) return true;
  if (parts.length === 3 && selectedPaths.includes(`${parts[0]}.${parts[1]}`)) return true;
  return false;
}

function getBlockSelectionState(
  selectedPaths: string[],
  block: DigestBlockDescriptor
): 'checked' | 'unchecked' | 'indeterminate' {
  if (isPathCoveredBySelected(selectedPaths, block.path)) return 'checked';
  if (block.subModules.length === 0) return 'unchecked';
  let selectedCount = 0;
  for (const sub of block.subModules) {
    if (selectedPaths.includes(sub.path)) selectedCount += 1;
  }
  if (selectedCount === 0) return 'unchecked';
  if (selectedCount === block.subModules.length) return 'checked';
  return 'indeterminate';
}

function getGroupSelectionState(
  selectedPaths: string[],
  group: DigestCatalogGroup
): 'checked' | 'unchecked' | 'indeterminate' {
  if (selectedPaths.includes(group.path)) return 'checked';
  let anySelected = false;
  let allChecked = group.blocks.length > 0;
  for (const block of group.blocks) {
    const state = getBlockSelectionState(selectedPaths, block);
    if (state !== 'unchecked') anySelected = true;
    if (state !== 'checked') allChecked = false;
  }
  if (allChecked) return 'checked';
  if (anySelected) return 'indeterminate';
  return 'unchecked';
}

function toggleHierarchyPath(
  currentSpec: WorkingNoteSourceSpec,
  catalog: readonly DigestCatalogGroup[],
  targetPath: string,
  checked: boolean
): WorkingNoteSourceSpec {
  // Expand all currently selected paths down to leaf/block selections cleanly
  const expanded = new Set<string>();
  for (const group of catalog) {
    const groupSelected = currentSpec.selectedPaths.includes(group.path);
    for (const block of group.blocks) {
      const blockSelected = groupSelected || currentSpec.selectedPaths.includes(block.path);
      if (block.subModules.length === 0) {
        if (blockSelected) expanded.add(block.path);
      } else {
        for (const sub of block.subModules) {
          if (blockSelected || currentSpec.selectedPaths.includes(sub.path)) {
            expanded.add(sub.path);
          }
        }
      }
    }
  }

  const targetGroup = catalog.find((g) => g.path === targetPath);
  if (targetGroup) {
    for (const block of targetGroup.blocks) {
      if (block.subModules.length === 0) {
        if (checked) expanded.add(block.path);
        else expanded.delete(block.path);
      } else {
        for (const sub of block.subModules) {
          if (checked) expanded.add(sub.path);
          else expanded.delete(sub.path);
        }
      }
    }
  } else {
    let matchedBlock: DigestBlockDescriptor | null = null;
    for (const group of catalog) {
      const found = group.blocks.find((b) => b.path === targetPath);
      if (found) {
        matchedBlock = found;
        break;
      }
    }
    if (matchedBlock) {
      if (matchedBlock.subModules.length === 0) {
        if (checked) expanded.add(matchedBlock.path);
        else expanded.delete(matchedBlock.path);
      } else {
        for (const sub of matchedBlock.subModules) {
          if (checked) expanded.add(sub.path);
          else expanded.delete(sub.path);
        }
      }
    } else {
      if (checked) expanded.add(targetPath);
      else expanded.delete(targetPath);
    }
  }

  return normalizeSourceSpec({
    selectedPaths: Array.from(expanded),
    includeAvailabilityFlags: currentSpec.includeAvailabilityFlags,
  }).spec;
}

const IndeterminateCheckbox: React.FC<{
  state: 'checked' | 'unchecked' | 'indeterminate';
  onChange: (nextChecked: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
}> = ({ state, onChange, ariaLabel, disabled = false }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = state === 'indeterminate';
    }
  }, [state]);

  return (
    <input
      ref={inputRef}
      type="checkbox"
      checked={state === 'checked'}
      disabled={disabled}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 rounded border-[#3D3830]/30 accent-[#4A453D] cursor-pointer shrink-0"
    />
  );
};

async function readSseJsonStream(
  response: Response,
  onEvent: (event: Record<string, unknown>) => void
): Promise<void> {
  if (!response.body) {
    throw new Error('Streaming response body unavailable.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('data:')) {
        const jsonPart = line.slice(5).trim();
        if (!jsonPart) continue;
        try {
          const parsed = JSON.parse(jsonPart) as Record<string, unknown>;
          onEvent(parsed);
        } catch {
          // Ignore malformed keepalive fragment
        }
      }
    }
  }

  const trailing = buffer.trim();
  if (trailing.startsWith('data:')) {
    const jsonPart = trailing.slice(5).trim();
    if (jsonPart) {
      try {
        const parsed = JSON.parse(jsonPart) as Record<string, unknown>;
        onEvent(parsed);
      } catch {
        // Ignore trailing fragment
      }
    }
  }
}

export const AdminWorkingNotesManager: React.FC<AdminWorkingNotesManagerProps> = ({
  getAccessToken,
  modelOptions,
}) => {
  const [subTab, setSubTab] = useState<WorkingNotesSubTab>('lenses');

  // Bootstrap & catalog state
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [catalog, setCatalog] = useState<readonly DigestCatalogGroup[]>(DIGEST_SOURCE_CATALOG);
  const [fixtures, setFixtures] = useState<BenchmarkFixtureOption[]>([]);
  const [defaultModel, setDefaultModel] = useState<string>('');
  const [retiredModels, setRetiredModels] = useState<string[]>([]);
  const [lenses, setLenses] = useState<AnalyticalLensRecord[]>([]);
  const [profiles, setProfiles] = useState<ProfileChartOption[]>([]);
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [searchingProfiles, setSearchingProfiles] = useState(false);

  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Shared Chart Source Bar State (shared across Inspector/Playground & Collection Test)
  const [chartSourceKind, setChartSourceKind] = useState<WorkingNoteChartSourceKind>('fixture');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [selectedFixtureKey, setSelectedFixtureKey] = useState<string>('astroway_chris4');
  const [uploadedDigestText, setUploadedDigestText] = useState<string>('');
  const [uploadedDigestParsed, setUploadedDigestParsed] = useState<unknown>(null);
  const [uploadedDigestError, setUploadedDigestError] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [targetDateIso, setTargetDateIso] = useState<string>(getTodayIsoDate());
  const [houseFrame, setHouseFrame] = useState<WorkingNoteHouseFrame>('whole_sign');
  const [dataMode, setDataMode] = useState<DataAssemblyMode>('auto');
  const uploadFileInputRef = useRef<HTMLInputElement | null>(null);

  // Sub-Tab 1: Lenses Manager state
  const [lensSearch, setLensSearch] = useState('');
  const [lensActiveOnly, setLensActiveOnly] = useState(false);
  const [lensScopeFilter, setLensScopeFilter] = useState<'all' | WorkingNoteScopeClassification>('all');
  const [selectedLensId, setSelectedLensId] = useState<string | null>(null);
  const [lensDraft, setLensDraft] = useState<LensDraft>(() => emptyLensDraft());
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    natal: true,
    timing: true,
  });
  const [expandedBlocks, setExpandedBlocks] = useState<Record<string, boolean>>({});
  const [savingLens, setSavingLens] = useState(false);
  const [confirmDeleteLensId, setConfirmDeleteLensId] = useState<string | null>(null);
  const [showVersionHistoryDrawer, setShowVersionHistoryDrawer] = useState(false);
  const [rollingBackVersion, setRollingBackVersion] = useState<number | null>(null);
  const [lensIoModalOpen, setLensIoModalOpen] = useState(false);
  const [lensIoInitialFocus, setLensIoInitialFocus] = useState<'export' | 'import' | null>(null);

  // Sub-Tab 2: Inspector & Individual Playground state
  const [playgroundTargetMode, setPlaygroundTargetMode] = useState<'saved' | 'draft'>('saved');
  const [playgroundLensId, setPlaygroundLensId] = useState<string>('');
  const [inspectingTree, setInspectingTree] = useState(false);
  const [inspectionTree, setInspectionTree] = useState<DigestInspectionTreeResponse | null>(null);
  const [loadingSlicePath, setLoadingSlicePath] = useState<string | null>(null);
  const [inspectionSlice, setInspectionSlice] = useState<DigestInspectionSliceResponse | null>(null);
  const [previewingSource, setPreviewingSource] = useState(false);
  const [sourcePreview, setSourcePreview] = useState<SourcePreviewResponse | null>(null);
  const [showCompactJsonPreview, setShowCompactJsonPreview] = useState(false);
  const [playgroundRenderMode, setPlaygroundRenderMode] = useState<'rendered' | 'raw'>('rendered');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [individualStream, setIndividualStream] = useState<IndividualStreamState>({
    running: false,
    phase: '',
    runId: null,
    outputMarkdown: '',
    modelUsed: null,
    tokensIn: null,
    tokensOut: null,
    actualCostUsd: null,
    latencyMs: null,
    evidenceOrigin: null,
    sourceSpecHash: null,
    assembledSourceHash: null,
    assembledSourceBytes: null,
    estimatedInputTokens: null,
    contextWarning: null,
    cacheHit: null,
    telemetry: null,
    error: null,
    completedRun: null,
  });
  const individualAbortRef = useRef<AbortController | null>(null);

  // Sub-Tab 3: Collection Testing state
  const [collectionSelectedLensIds, setCollectionSelectedLensIds] = useState<string[]>([]);
  const [collectionRunning, setCollectionRunning] = useState(false);
  const [collectionRunId, setCollectionRunId] = useState<string | null>(null);
  const [collectionItems, setCollectionItems] = useState<CollectionItemProgress[]>([]);
  const [collectionSummary, setCollectionSummary] = useState<CollectionSummary | null>(null);
  const [collectionError, setCollectionError] = useState<string | null>(null);
  const [collectionActiveLensTab, setCollectionActiveLensTab] = useState<string | null>(null);
  const [collectionRenderMode, setCollectionRenderMode] = useState<'rendered' | 'raw'>('rendered');
  const collectionAbortRef = useRef<AbortController | null>(null);

  // Sub-Tab 4: Generation History state
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRuns, setHistoryRuns] = useState<WorkingNoteRunRecord[]>([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyLensFilter, setHistoryLensFilter] = useState<string>('all');
  const [historyRunKindFilter, setHistoryRunKindFilter] = useState<'all' | WorkingNoteRunKind>('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | WorkingNoteRunStatus>('all');
  const [selectedRunDetail, setSelectedRunDetail] = useState<WorkingNoteRunRecord | null>(null);
  const [loadingRunDetail, setLoadingRunDetail] = useState(false);
  const [historyRenderMode, setHistoryRenderMode] = useState<'rendered' | 'raw'>('rendered');
  const [showRunPromptSnapshot, setShowRunPromptSnapshot] = useState(false);
  const [collectionDrawerData, setCollectionDrawerData] = useState<{
    collectionRunId: string;
    runs: WorkingNoteRunRecord[];
    summary: CollectionSummary;
  } | null>(null);
  const [loadingCollectionDrawer, setLoadingCollectionDrawer] = useState(false);
  const [collectionDrawerActiveRunId, setCollectionDrawerActiveRunId] = useState<string | null>(null);

  const authFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication token unavailable. Please sign in again.');
      const headers = new Headers(init?.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [getAccessToken]
  );

  const loadBootstrap = useCallback(async () => {
    setLoadingBootstrap(true);
    setBannerError(null);
    try {
      const [catRes, lensesRes, chartsRes] = await Promise.all([
        authFetch('/api/admin/working-notes/catalog'),
        authFetch('/api/admin/working-notes/lenses'),
        authFetch('/api/admin/working-notes/charts?limit=50'),
      ]);

      if (!catRes.ok) {
        const d = await catRes.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to load Working Notes catalog.');
      }
      if (!lensesRes.ok) {
        const d = await lensesRes.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to load Analytical Lenses.');
      }

      const [catData, lensesData, chartsData] = await Promise.all([
        catRes.json(),
        lensesRes.json(),
        chartsRes.ok ? chartsRes.json() : Promise.resolve({ profiles: [], fixtures: [] }),
      ]);

      if (Array.isArray(catData.catalog) && catData.catalog.length > 0) {
        setCatalog(catData.catalog);
      }
      const nextFixtures: BenchmarkFixtureOption[] = Array.isArray(catData.fixtures)
        ? catData.fixtures
        : Array.isArray(chartsData.fixtures)
          ? chartsData.fixtures
          : [];
      setFixtures(nextFixtures);
      if (nextFixtures.length > 0 && !nextFixtures.some((f) => f.fixtureKey === selectedFixtureKey)) {
        setSelectedFixtureKey(nextFixtures[0].fixtureKey);
      }
      if (typeof catData.defaultModel === 'string') setDefaultModel(catData.defaultModel);
      if (Array.isArray(catData.retiredModels)) setRetiredModels(catData.retiredModels);

      const loadedLenses: AnalyticalLensRecord[] = Array.isArray(lensesData.lenses)
        ? lensesData.lenses
        : [];
      setLenses(loadedLenses);

      if (loadedLenses.length > 0) {
        setSelectedLensId((prev) =>
          prev && loadedLenses.some((l) => l.id === prev) ? prev : loadedLenses[0].id
        );
        setPlaygroundLensId((prev) =>
          prev && loadedLenses.some((l) => l.id === prev) ? prev : loadedLenses[0].id
        );
        const firstLens = loadedLenses[0];
        setLensDraft((prev) => (prev.id ? prev : lensRecordToDraft(firstLens)));
        setCollectionSelectedLensIds((prev) =>
          prev.length > 0 ? prev : loadedLenses.filter((l) => l.is_active).map((l) => l.id)
        );
      }

      const loadedProfiles: ProfileChartOption[] = Array.isArray(chartsData.profiles)
        ? chartsData.profiles
        : [];
      setProfiles(loadedProfiles);
      if (loadedProfiles.length > 0) {
        setSelectedProfileId((prev) =>
          prev && loadedProfiles.some((p) => p.id === prev) ? prev : loadedProfiles[0].id
        );
      }
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to load Working Notes workbench.');
    } finally {
      setLoadingBootstrap(false);
    }
  }, [authFetch, selectedFixtureKey]);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  // Keep draft synced when selecting a saved lens
  const handleSelectLens = useCallback((lens: AnalyticalLensRecord) => {
    setSelectedLensId(lens.id);
    setLensDraft(lensRecordToDraft(lens));
    setSlugManuallyEdited(true);
    setConfirmDeleteLensId(null);
    setShowVersionHistoryDrawer(false);
  }, []);

  const handleCreateNewLens = useCallback(() => {
    const maxSort = lenses.reduce((acc, l) => Math.max(acc, l.sort_order ?? 0), 0);
    setSelectedLensId(null);
    setLensDraft(emptyLensDraft(maxSort + 10));
    setSlugManuallyEdited(false);
    setConfirmDeleteLensId(null);
    setShowVersionHistoryDrawer(false);
  }, [lenses]);

  const handleDuplicateLens = useCallback((lens: AnalyticalLensRecord) => {
    const maxSort = lenses.reduce((acc, l) => Math.max(acc, l.sort_order ?? 0), 0);
    const cloned = lensRecordToDraft(lens);
    setSelectedLensId(null);
    setLensDraft({
      ...cloned,
      id: null,
      name: `${cloned.name} (Copy)`,
      slug: `${cloned.slug}-copy`,
      sort_order: String(maxSort + 10),
      version: 1,
      previous_versions: [],
    });
    setSlugManuallyEdited(false);
    setConfirmDeleteLensId(null);
    setShowVersionHistoryDrawer(false);
    setBannerNotice(`Duplicated "${lens.name}" into an unsaved draft.`);
  }, [lenses]);

  const searchProfiles = useCallback(
    async (queryText: string) => {
      setSearchingProfiles(true);
      try {
        const params = new URLSearchParams({ limit: '60' });
        if (queryText.trim()) params.set('q', queryText.trim());
        const res = await authFetch(`/api/admin/working-notes/charts?${params.toString()}`);
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || 'Profile search failed.');
        }
        const data = await res.json();
        const rows: ProfileChartOption[] = Array.isArray(data.profiles) ? data.profiles : [];
        setProfiles(rows);
        if (rows.length > 0 && !rows.some((r) => r.id === selectedProfileId)) {
          setSelectedProfileId(rows[0].id);
        }
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Failed searching profiles.');
      } finally {
        setSearchingProfiles(false);
      }
    },
    [authFetch, selectedProfileId]
  );

  const loadHistoryRuns = useCallback(
    async (offset = 0) => {
      setHistoryLoading(true);
      try {
        const params = new URLSearchParams({
          limit: '30',
          offset: String(offset),
        });
        if (historyLensFilter !== 'all') params.set('lensId', historyLensFilter);
        if (historyRunKindFilter !== 'all') params.set('runKind', historyRunKindFilter);
        if (historyStatusFilter !== 'all') params.set('status', historyStatusFilter);
        const res = await authFetch(`/api/admin/working-notes/runs?${params.toString()}`);
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || 'Failed loading Working Note generation history.');
        }
        const data = await res.json();
        setHistoryRuns(Array.isArray(data.runs) ? data.runs : []);
        setHistoryTotal(Number(data.total) || 0);
        setHistoryOffset(offset);
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Failed loading generation history.');
      } finally {
        setHistoryLoading(false);
      }
    },
    [authFetch, historyLensFilter, historyRunKindFilter, historyStatusFilter]
  );

  useEffect(() => {
    if (subTab === 'history') {
      void loadHistoryRuns(0);
    }
  }, [subTab, loadHistoryRuns]);

  const copyToClipboard = useCallback(async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === key ? null : cur));
      }, 1800);
    } catch {
      setBannerError('Clipboard copy failed in this browser context.');
    }
  }, []);

  // Build validated chart source payload
  const buildChartSourceRequest = useCallback((): Record<string, unknown> => {
    if (chartSourceKind === 'db_profile') {
      if (!selectedProfileId) {
        throw new Error('Select a saved user profile first.');
      }
      return {
        chartSourceKind: 'db_profile',
        profileId: selectedProfileId,
        targetDateIso,
        houseFrame,
        mode: dataMode,
      };
    }
    if (chartSourceKind === 'fixture') {
      if (!selectedFixtureKey) {
        throw new Error('Select a benchmark fixture first.');
      }
      return {
        chartSourceKind: 'fixture',
        fixtureKey: selectedFixtureKey,
        targetDateIso,
        houseFrame,
        mode: dataMode,
      };
    }
    if (!uploadedDigestParsed) {
      throw new Error('Upload or paste a valid Natal/Timing Digest JSON payload first.');
    }
    return {
      chartSourceKind: 'uploaded_digest',
      uploadedDigest: uploadedDigestParsed,
      targetDateIso,
      houseFrame,
      mode: dataMode,
    };
  }, [
    chartSourceKind,
    dataMode,
    houseFrame,
    selectedFixtureKey,
    selectedProfileId,
    targetDateIso,
    uploadedDigestParsed,
  ]);

  const handleApplyUploadedJson = useCallback((rawText: string) => {
    setUploadedDigestText(rawText);
    const trimmed = rawText.trim();
    if (!trimmed) {
      setUploadedDigestParsed(null);
      setUploadedDigestError(null);
      return true;
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setUploadedDigestError('Digest payload must be a JSON object.');
        return false;
      }
      setUploadedDigestParsed(parsed);
      setUploadedDigestError(null);
      return true;
    } catch (err) {
      setUploadedDigestError(err instanceof Error ? err.message : 'Invalid JSON syntax.');
      return false;
    }
  }, []);

  const handleUploadDigestFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      try {
        const text = await file.text();
        const ok = handleApplyUploadedJson(text);
        if (ok) {
          setBannerNotice(`Loaded digest JSON "${file.name}" (${formatBytes(text.length)}).`);
          setShowUploadModal(false);
        } else {
          setShowUploadModal(true);
        }
      } catch (err) {
        setUploadedDigestError(err instanceof Error ? err.message : 'Unable to read JSON file.');
        setShowUploadModal(true);
      }
    },
    [handleApplyUploadedJson]
  );

  // Derived scope and model options
  const draftScopeClassification = useMemo(
    () => deriveScopeClassification(lensDraft.source_spec_json),
    [lensDraft.source_spec_json]
  );

  const customModelSelectOptions = useMemo<CustomSelectOption[]>(() => {
    const retiredSet = new Set(retiredModels);
    const list: CustomSelectOption[] = [];
    const seen = new Set<string>();
    for (const m of modelOptions) {
      if (seen.has(m.value)) continue;
      seen.add(m.value);
      const isRetired = m.value ? retiredSet.has(m.value) : false;
      list.push({
        value: m.value,
        label: isRetired ? `${m.label} (Retired)` : m.label,
        hint: m.description,
        disabled: isRetired,
      });
    }
    if (lensDraft.model_id && !seen.has(lensDraft.model_id)) {
      list.push({
        value: lensDraft.model_id,
        label: `${lensDraft.model_id} (Custom)`,
        hint: retiredSet.has(lensDraft.model_id) ? 'Retired model ID' : 'Saved lens override',
      });
    }
    return list;
  }, [lensDraft.model_id, modelOptions, retiredModels]);

  const filteredLenses = useMemo(() => {
    const q = lensSearch.trim().toLowerCase();
    return lenses
      .filter((l) => {
        if (lensActiveOnly && !l.is_active) return false;
        if (lensScopeFilter !== 'all' && l.scope_classification !== lensScopeFilter) return false;
        if (!q) return true;
        return (
          l.name.toLowerCase().includes(q) ||
          l.slug.toLowerCase().includes(q) ||
          (l.description || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100) || a.name.localeCompare(b.name));
  }, [lensActiveOnly, lensScopeFilter, lensSearch, lenses]);

  const profileSelectOptions = useMemo<CustomSelectOption[]>(() => {
    if (profiles.length === 0) {
      return [{ value: '', label: 'No profiles loaded', disabled: true }];
    }
    return profiles.map((p) => ({
      value: p.id,
      label: p.short_name ? `${p.name} (${p.short_name})` : p.name,
      hint: `${p.birth_date} · ${p.birth_city}, ${p.birth_country}${p.is_activated ? '' : ' · Unactivated'}`,
    }));
  }, [profiles]);

  const fixtureSelectOptions = useMemo<CustomSelectOption[]>(() => {
    return fixtures.map((f) => ({
      value: f.fixtureKey,
      label: f.label,
      hint: `${f.providerLabel} · ${f.expectedOrigin}`,
    }));
  }, [fixtures]);

  const savedLensSelectOptions = useMemo<CustomSelectOption[]>(() => {
    return lenses.map((l) => ({
      value: l.id,
      label: l.name,
      hint: `${scopeLabel(l.scope_classification)} · v${l.version}${l.is_active ? '' : ' · Inactive'}`,
    }));
  }, [lenses]);

  // Save / Delete / Rollback Lens handlers
  const handleSaveLens = useCallback(async () => {
    setBannerError(null);
    setBannerNotice(null);

    const trimmedName = lensDraft.name.trim();
    const trimmedSlug = slugifyLensName(lensDraft.slug || trimmedName);
    if (!trimmedName) {
      setBannerError('Lens name is required.');
      return;
    }
    if (!trimmedSlug) {
      setBannerError('Lens slug is required.');
      return;
    }
    if (lensDraft.source_spec_json.selectedPaths.length === 0) {
      setBannerError('Select at least one Natal or Timing digest source block/sub-module.');
      return;
    }
    if (!lensDraft.user_prompt_template.trim()) {
      setBannerError('User prompt template cannot be empty.');
      return;
    }

    const modelParams: LensModelParams = {};
    if (lensDraft.temperature.trim() !== '') {
      const t = Number(lensDraft.temperature);
      if (!Number.isFinite(t) || t < 0 || t > 2) {
        setBannerError('Temperature must be between 0 and 2.');
        return;
      }
      modelParams.temperature = t;
    }
    if (lensDraft.maxTokens.trim() !== '') {
      const mt = Math.round(Number(lensDraft.maxTokens));
      if (!Number.isFinite(mt) || mt < 128 || mt > 65536) {
        setBannerError('Max Tokens must be an integer between 128 and 65536.');
        return;
      }
      modelParams.maxTokens = mt;
    }
    modelParams.disableReasoning = lensDraft.disableReasoning;
    if (!lensDraft.disableReasoning && lensDraft.reasoningEffort) {
      modelParams.reasoningEffort = lensDraft.reasoningEffort;
    }

    const payload = {
      name: trimmedName,
      slug: trimmedSlug,
      description: lensDraft.description.trim(),
      source_spec_json: lensDraft.source_spec_json,
      system_prompt: lensDraft.system_prompt,
      user_prompt_template: lensDraft.user_prompt_template,
      model_id: lensDraft.model_id.trim() || null,
      model_params_json: modelParams,
      is_active: lensDraft.is_active,
      sort_order: Math.round(Number(lensDraft.sort_order) || 100),
    };

    setSavingLens(true);
    try {
      const isNew = !lensDraft.id;
      const res = await authFetch(
        isNew
          ? '/api/admin/working-notes/lenses'
          : `/api/admin/working-notes/lenses/${encodeURIComponent(lensDraft.id!)}`,
        {
          method: isNew ? 'POST' : 'PUT',
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.lens) {
        throw new Error(data.error || 'Failed saving Analytical Lens.');
      }
      const saved: AnalyticalLensRecord = data.lens;
      setLenses((prev) =>
        isNew ? [...prev, saved] : prev.map((l) => (l.id === saved.id ? saved : l))
      );
      setSelectedLensId(saved.id);
      setPlaygroundLensId((prev) => prev || saved.id);
      setLensDraft(lensRecordToDraft(saved));
      setSlugManuallyEdited(true);
      setBannerNotice(
        isNew
          ? `Created lens "${saved.name}" (v${saved.version}).`
          : `Saved "${saved.name}" — now at v${saved.version}.`
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed saving Analytical Lens.');
    } finally {
      setSavingLens(false);
    }
  }, [authFetch, lensDraft]);

  const handleDeleteLens = useCallback(
    async (lensId: string) => {
      setBannerError(null);
      setBannerNotice(null);
      try {
        const res = await authFetch(`/api/admin/working-notes/lenses/${encodeURIComponent(lensId)}`, {
          method: 'DELETE',
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed deleting Analytical Lens.');
        }
        const remaining = lenses.filter((l) => l.id !== lensId);
        setLenses(remaining);
        setCollectionSelectedLensIds((prev) => prev.filter((id) => id !== lensId));
        setConfirmDeleteLensId(null);
        if (remaining.length > 0) {
          handleSelectLens(remaining[0]);
        } else {
          handleCreateNewLens();
        }
        setBannerNotice('Deleted Analytical Lens.');
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Failed deleting Analytical Lens.');
      }
    },
    [authFetch, handleCreateNewLens, handleSelectLens, lenses]
  );

  const handleRollbackVersion = useCallback(
    async (version: number) => {
      if (!lensDraft.id) return;
      setRollingBackVersion(version);
      setBannerError(null);
      setBannerNotice(null);
      try {
        const res = await authFetch(
          `/api/admin/working-notes/lenses/${encodeURIComponent(lensDraft.id)}/rollback`,
          {
            method: 'POST',
            body: JSON.stringify({ version }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.lens) {
          throw new Error(data.error || `Failed rolling back to v${version}.`);
        }
        const rolled: AnalyticalLensRecord = data.lens;
        setLenses((prev) => prev.map((l) => (l.id === rolled.id ? rolled : l)));
        setLensDraft(lensRecordToDraft(rolled));
        setShowVersionHistoryDrawer(false);
        setBannerNotice(`Rolled back "${rolled.name}" from v${version} into new v${rolled.version}.`);
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Version rollback failed.');
      } finally {
        setRollingBackVersion(null);
      }
    },
    [authFetch, lensDraft.id]
  );

  const handleLensLibraryImportSuccess = useCallback(
    async (message: string, importedResult: AnalyticalLensImportResult) => {
      setBannerError(null);
      const res = await authFetch('/api/admin/working-notes/lenses');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Imported lenses, but failed refreshing lens roster.');
      }
      const loadedLenses: AnalyticalLensRecord[] = Array.isArray(data.lenses)
        ? data.lenses
        : [];
      setLenses(loadedLenses);
      setConfirmDeleteLensId(null);
      setSourcePreview(null);

      // Refresh active editor draft if editing a saved lens that was updated,
      // or select the first lens when starting from an untouched blank state.
      if (lensDraft.id) {
        const refreshed = loadedLenses.find((l) => l.id === lensDraft.id) ?? null;
        if (refreshed) {
          setSelectedLensId(refreshed.id);
          setLensDraft(lensRecordToDraft(refreshed));
          setSlugManuallyEdited(true);
        } else if (loadedLenses.length > 0) {
          setSelectedLensId(loadedLenses[0].id);
          setLensDraft(lensRecordToDraft(loadedLenses[0]));
          setSlugManuallyEdited(true);
        } else {
          setSelectedLensId(null);
          setLensDraft(emptyLensDraft());
          setSlugManuallyEdited(false);
        }
      } else if (!lensDraft.name.trim() && !lensDraft.slug.trim() && loadedLenses.length > 0) {
        setSelectedLensId(loadedLenses[0].id);
        setLensDraft(lensRecordToDraft(loadedLenses[0]));
        setSlugManuallyEdited(true);
      }

      setPlaygroundLensId((prev) =>
        prev && loadedLenses.some((l) => l.id === prev)
          ? prev
          : (loadedLenses[0]?.id ?? '')
      );

      setCollectionSelectedLensIds((prev) => {
        const validSet = new Set(loadedLenses.map((l) => l.id));
        const kept = prev.filter((id) => validSet.has(id));
        if (kept.length > 0) return kept;
        return loadedLenses.filter((l) => l.is_active).map((l) => l.id);
      });

      const exactNotice = `Imported analytical lens library: ${importedResult.summary.create} created, ${importedResult.summary.update} updated, ${importedResult.summary.unchanged} unchanged.`;
      setBannerNotice(message || exactNotice);
    },
    [authFetch, lensDraft.id, lensDraft.name, lensDraft.slug]
  );

  // Inspector & Preview handlers ($0 deterministic)
  const handleInspectDigestTree = useCallback(async () => {
    setBannerError(null);
    setInspectingTree(true);
    setInspectionSlice(null);
    try {
      const source = buildChartSourceRequest();
      const res = await authFetch('/api/admin/working-notes/inspect-digest', {
        method: 'POST',
        body: JSON.stringify({ ...source, includeTiming: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed inspecting deterministic digest.');
      }
      setInspectionTree(data as DigestInspectionTreeResponse);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Digest inspection failed.');
    } finally {
      setInspectingTree(false);
    }
  }, [authFetch, buildChartSourceRequest]);

  const handleInspectModuleSlice = useCallback(
    async (modulePath: string) => {
      setBannerError(null);
      setLoadingSlicePath(modulePath);
      try {
        const source = buildChartSourceRequest();
        const res = await authFetch('/api/admin/working-notes/inspect-digest', {
          method: 'POST',
          body: JSON.stringify({ ...source, modulePath }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Failed inspecting slice "${modulePath}".`);
        }
        setInspectionSlice(data as DigestInspectionSliceResponse);
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Slice inspection failed.');
      } finally {
        setLoadingSlicePath(null);
      }
    },
    [authFetch, buildChartSourceRequest]
  );

  const handlePreviewAssembledInput = useCallback(async () => {
    setBannerError(null);
    setPreviewingSource(true);
    try {
      const source = buildChartSourceRequest();
      const body: Record<string, unknown> = { ...source };
      if (playgroundTargetMode === 'draft') {
        body.sourceSpec = lensDraft.source_spec_json;
        if (lensDraft.id) body.lensId = lensDraft.id;
      } else {
        if (!playgroundLensId) throw new Error('Select a saved Lens to preview.');
        body.lensId = playgroundLensId;
      }
      const res = await authFetch('/api/admin/working-notes/preview-source', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed assembling source preview.');
      }
      setSourcePreview(data as SourcePreviewResponse);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Source assembly preview failed.');
    } finally {
      setPreviewingSource(false);
    }
  }, [authFetch, buildChartSourceRequest, lensDraft.id, lensDraft.source_spec_json, playgroundLensId, playgroundTargetMode]);

  // SSE Runner: Individual Lens Test
  const handleRunIndividualTest = useCallback(async () => {
    setBannerError(null);
    let source: Record<string, unknown>;
    try {
      source = buildChartSourceRequest();
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Invalid chart source.');
      return;
    }

    const body: Record<string, unknown> = {
      ...source,
      stream: true,
    };

    if (playgroundTargetMode === 'draft') {
      const params: LensModelParams = {};
      if (lensDraft.temperature.trim() !== '') params.temperature = Number(lensDraft.temperature);
      if (lensDraft.maxTokens.trim() !== '') params.maxTokens = Math.round(Number(lensDraft.maxTokens));
      params.disableReasoning = lensDraft.disableReasoning;
      if (!lensDraft.disableReasoning && lensDraft.reasoningEffort) {
        params.reasoningEffort = lensDraft.reasoningEffort;
      }
      if (lensDraft.id) body.lensId = lensDraft.id;
      body.lensOverride = {
        name: lensDraft.name.trim() || 'Unsaved Draft Lens',
        slug: slugifyLensName(lensDraft.slug || lensDraft.name) || 'draft-lens',
        sourceSpec: lensDraft.source_spec_json,
        systemPrompt: lensDraft.system_prompt,
        userPromptTemplate: lensDraft.user_prompt_template,
        modelId: lensDraft.model_id.trim() || null,
        modelParams: params,
      };
    } else {
      if (!playgroundLensId) {
        setBannerError('Select a saved Lens to execute.');
        return;
      }
      body.lensId = playgroundLensId;
    }

    individualAbortRef.current?.abort();
    const controller = new AbortController();
    individualAbortRef.current = controller;

    setIndividualStream({
      running: true,
      phase: 'Connecting & resolving chart digest...',
      runId: null,
      outputMarkdown: '',
      modelUsed: null,
      tokensIn: null,
      tokensOut: null,
      actualCostUsd: null,
      latencyMs: null,
      evidenceOrigin: null,
      sourceSpecHash: null,
      assembledSourceHash: null,
      assembledSourceBytes: null,
      estimatedInputTokens: null,
      contextWarning: null,
      cacheHit: null,
      telemetry: null,
      error: null,
      completedRun: null,
    });

    try {
      const res = await authFetch('/api/admin/working-notes/run', {
        method: 'POST',
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `Run failed with HTTP ${res.status}.`);
      }

      await readSseJsonStream(res, (ev) => {
        const type = String(ev.type || '');
        if (type === 'assembling_digest') {
          setIndividualStream((prev) => ({
            ...prev,
            phase: 'Assembling deterministic Natal/Timing digest...',
          }));
        } else if (type === 'source_ready') {
          setIndividualStream((prev) => ({
            ...prev,
            phase: `Streaming response via ${String(ev.modelUsed || 'OpenRouter')}...`,
            runId: typeof ev.runId === 'string' ? ev.runId : prev.runId,
            modelUsed: typeof ev.modelUsed === 'string' ? ev.modelUsed : prev.modelUsed,
            evidenceOrigin: typeof ev.evidenceOrigin === 'string' ? ev.evidenceOrigin : null,
            sourceSpecHash: typeof ev.sourceSpecHash === 'string' ? ev.sourceSpecHash : null,
            assembledSourceHash:
              typeof ev.assembledSourceHash === 'string' ? ev.assembledSourceHash : null,
            assembledSourceBytes:
              typeof ev.assembledSourceBytes === 'number' ? ev.assembledSourceBytes : null,
            estimatedInputTokens:
              typeof ev.estimatedInputTokens === 'number' ? ev.estimatedInputTokens : null,
            contextWarning: typeof ev.contextWarning === 'string' ? ev.contextWarning : null,
            cacheHit: typeof ev.cacheHit === 'boolean' ? ev.cacheHit : null,
          }));
        } else if (type === 'chunk') {
          const chunkText = typeof ev.text === 'string' ? ev.text : '';
          if (chunkText) {
            setIndividualStream((prev) => ({
              ...prev,
              outputMarkdown: prev.outputMarkdown + chunkText,
            }));
          }
        } else if (type === 'completed') {
          const run = ev.run as WorkingNoteRunRecord | undefined;
          const telemetry = run ? extractRunExecutionTelemetry(run) : null;
          setIndividualStream((prev) => ({
            ...prev,
            running: false,
            phase: 'Completed',
            runId: run?.id ?? prev.runId,
            outputMarkdown: run?.output_markdown || prev.outputMarkdown,
            modelUsed: run?.model_used ?? prev.modelUsed,
            tokensIn: run?.tokens_in ?? prev.tokensIn,
            tokensOut: run?.tokens_out ?? prev.tokensOut,
            actualCostUsd: run?.actual_cost_usd ?? prev.actualCostUsd,
            latencyMs: run?.latency_ms ?? prev.latencyMs,
            telemetry,
            completedRun: run ?? null,
          }));
        } else if (type === 'error') {
          const run = (ev.run as WorkingNoteRunRecord | undefined) ?? null;
          const telemetry = run ? extractRunExecutionTelemetry(run) : null;
          const diag = run ? classifyRunDiagnosticDisplay(run) : null;
          setIndividualStream((prev) => ({
            ...prev,
            running: false,
            phase: diag ? diag.label : run?.status === 'aborted' ? 'Aborted' : 'Failed',
            runId: run?.id ?? prev.runId,
            outputMarkdown: run?.output_markdown || prev.outputMarkdown,
            modelUsed: run?.model_used ?? prev.modelUsed,
            tokensIn: run?.tokens_in ?? prev.tokensIn,
            tokensOut: run?.tokens_out ?? prev.tokensOut,
            actualCostUsd: run?.actual_cost_usd ?? prev.actualCostUsd,
            latencyMs: run?.latency_ms ?? prev.latencyMs,
            telemetry,
            error: String(ev.error || 'Execution error.'),
            completedRun: run,
          }));
        }
      });

      setIndividualStream((prev) => (prev.running ? { ...prev, running: false, phase: 'Completed' } : prev));
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setIndividualStream((prev) => ({
          ...prev,
          running: false,
          phase: 'Aborted by admin',
          error: 'Stream aborted by administrator.',
        }));
      } else {
        setIndividualStream((prev) => ({
          ...prev,
          running: false,
          phase: 'Failed',
          error: err instanceof Error ? err.message : 'Working note run failed.',
        }));
      }
    } finally {
      individualAbortRef.current = null;
    }
  }, [authFetch, buildChartSourceRequest, lensDraft, playgroundLensId, playgroundTargetMode]);

  // SSE Runner: Sequential Collection Test
  const handleRunCollectionTest = useCallback(async () => {
    setCollectionError(null);
    if (collectionSelectedLensIds.length === 0) {
      setCollectionError('Select at least one Analytical Lens for the collection.');
      return;
    }
    let source: Record<string, unknown>;
    try {
      source = buildChartSourceRequest();
    } catch (err) {
      setCollectionError(err instanceof Error ? err.message : 'Invalid chart source.');
      return;
    }

    const orderedSelectedLenses = lenses.filter((l) => collectionSelectedLensIds.includes(l.id));
    if (orderedSelectedLenses.length === 0) {
      setCollectionError('No matching saved Lenses selected.');
      return;
    }

    collectionAbortRef.current?.abort();
    const controller = new AbortController();
    collectionAbortRef.current = controller;

    setCollectionRunning(true);
    setCollectionRunId(null);
    setCollectionSummary(null);
    setCollectionActiveLensTab(orderedSelectedLenses[0].id);
    setCollectionItems(
      orderedSelectedLenses.map((l) => ({
        lensId: l.id,
        lensSlug: l.slug,
        lensName: l.name,
        scopeClassification: l.scope_classification,
        status: 'queued',
        runId: null,
        outputMarkdown: '',
        run: null,
        error: null,
        estimatedInputTokens: null,
        modelUsed: l.model_id || defaultModel || null,
      }))
    );

    try {
      const res = await authFetch('/api/admin/working-notes/run-collection', {
        method: 'POST',
        body: JSON.stringify({
          ...source,
          lensIds: orderedSelectedLenses.map((l) => l.id),
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `Collection run failed with HTTP ${res.status}.`);
      }

      await readSseJsonStream(res, (ev) => {
        const type = String(ev.type || '');
        if (typeof ev.collectionRunId === 'string') {
          setCollectionRunId(ev.collectionRunId);
        }
        if (type === 'lens_started') {
          const lensId = String(ev.lensId || '');
          setCollectionActiveLensTab(lensId);
          setCollectionItems((prev) =>
            prev.map((item) =>
              item.lensId === lensId ? { ...item, status: 'running', error: null } : item
            )
          );
        } else if (type === 'source_ready') {
          const lensId = String(ev.lensId || '');
          setCollectionItems((prev) =>
            prev.map((item) =>
              item.lensId === lensId
                ? {
                    ...item,
                    runId: typeof ev.runId === 'string' ? ev.runId : item.runId,
                    estimatedInputTokens:
                      typeof ev.estimatedInputTokens === 'number'
                        ? ev.estimatedInputTokens
                        : item.estimatedInputTokens,
                    modelUsed: typeof ev.modelUsed === 'string' ? ev.modelUsed : item.modelUsed,
                  }
                : item
            )
          );
        } else if (type === 'chunk') {
          const lensId = String(ev.lensId || '');
          const chunkText = typeof ev.text === 'string' ? ev.text : '';
          if (chunkText) {
            setCollectionItems((prev) =>
              prev.map((item) =>
                item.lensId === lensId
                  ? { ...item, outputMarkdown: item.outputMarkdown + chunkText }
                  : item
              )
            );
          }
        } else if (type === 'lens_completed') {
          const run = ev.run as WorkingNoteRunRecord;
          setCollectionItems((prev) =>
            prev.map((item) =>
              item.lensId === run.lens_id
                ? {
                    ...item,
                    status: 'completed',
                    runId: run.id,
                    outputMarkdown: run.output_markdown || item.outputMarkdown,
                    run,
                  }
                : item
            )
          );
        } else if (type === 'lens_failed') {
          const lensId = String(ev.lensId || '');
          const status = ev.status === 'aborted' ? 'aborted' : 'failed';
          const failedRun = (ev.run as WorkingNoteRunRecord | undefined) ?? null;
          setCollectionItems((prev) =>
            prev.map((item) =>
              item.lensId === lensId
                ? {
                    ...item,
                    status,
                    runId: failedRun?.id ?? (typeof ev.runId === 'string' ? ev.runId : item.runId),
                    outputMarkdown: failedRun?.output_markdown || item.outputMarkdown,
                    run: failedRun ?? item.run,
                    error: String(ev.error || 'Lens execution failed.'),
                  }
                : item
            )
          );
        } else if (type === 'collection_completed') {
          const summary = ev.summary as CollectionSummary | undefined;
          const runs = (Array.isArray(ev.runs) ? ev.runs : []) as WorkingNoteRunRecord[];
          if (summary) setCollectionSummary(summary);
          if (runs.length > 0) {
            setCollectionItems((prev) =>
              prev.map((item) => {
                const matched = runs.find((r) => r.lens_id === item.lensId);
                return matched
                  ? {
                      ...item,
                      status:
                        matched.status === 'completed'
                          ? 'completed'
                          : matched.status === 'aborted'
                            ? 'aborted'
                            : 'failed',
                      runId: matched.id,
                      outputMarkdown: matched.output_markdown || item.outputMarkdown,
                      run: matched,
                      error: matched.error_message,
                    }
                  : item;
              })
            );
          }
        } else if (type === 'error') {
          setCollectionError(String(ev.error || 'Collection execution error.'));
        }
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setCollectionError('Collection stream aborted by administrator.');
        setCollectionItems((prev) =>
          prev.map((item) =>
            item.status === 'running' || item.status === 'queued'
              ? { ...item, status: 'aborted' }
              : item
          )
        );
      } else {
        setCollectionError(err instanceof Error ? err.message : 'Collection test failed.');
      }
    } finally {
      setCollectionRunning(false);
      collectionAbortRef.current = null;
    }
  }, [authFetch, buildChartSourceRequest, collectionSelectedLensIds, defaultModel, lenses]);

  // History Detail Loaders
  const handleOpenRunDetail = useCallback(
    async (runId: string) => {
      setLoadingRunDetail(true);
      setShowRunPromptSnapshot(false);
      setBannerError(null);
      try {
        const res = await authFetch(`/api/admin/working-notes/runs/${encodeURIComponent(runId)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.run) {
          throw new Error(data.error || 'Failed loading run detail.');
        }
        setSelectedRunDetail(data.run as WorkingNoteRunRecord);
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Failed loading run detail.');
      } finally {
        setLoadingRunDetail(false);
      }
    },
    [authFetch]
  );

  const handleOpenCollectionDetail = useCallback(
    async (colId: string) => {
      setLoadingCollectionDrawer(true);
      setBannerError(null);
      try {
        const res = await authFetch(
          `/api/admin/working-notes/collections/${encodeURIComponent(colId)}`
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Failed loading collection runs.');
        }
        const runs = (Array.isArray(data.runs) ? data.runs : []) as WorkingNoteRunRecord[];
        setCollectionDrawerData({
          collectionRunId: data.collectionRunId || colId,
          runs,
          summary: data.summary as CollectionSummary,
        });
        setCollectionDrawerActiveRunId(runs[0]?.id ?? null);
      } catch (err) {
        setBannerError(err instanceof Error ? err.message : 'Failed loading collection detail.');
      } finally {
        setLoadingCollectionDrawer(false);
      }
    },
    [authFetch]
  );

  // Selected Lens summary helpers
  const activePlaygroundLens = useMemo(
    () => lenses.find((l) => l.id === playgroundLensId) ?? null,
    [lenses, playgroundLensId]
  );

  const activeCollectionItem = useMemo(
    () =>
      collectionItems.find((i) => i.lensId === collectionActiveLensTab) ??
      collectionItems[0] ??
      null,
    [collectionActiveLensTab, collectionItems]
  );

  const renderSharedChartSourceBar = () => (
    <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
            Active Chart Source &amp; Temporal Context
          </h3>
          <p className="text-xs text-[#8B8275]">
            Shared across Digest Inspector, Individual Playground, and Collection Tests.
          </p>
        </div>

        {/* Source Kind Switch */}
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[#F1ECE3] p-1">
          {(
            [
              { key: 'fixture', label: 'Benchmark Fixture' },
              { key: 'db_profile', label: 'Saved Profile' },
              { key: 'uploaded_digest', label: 'Upload / Paste Digest JSON' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setChartSourceKind(opt.key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                chartSourceKind === opt.key
                  ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                  : 'text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        {/* Chart Picker (col-span-5) */}
        <div className="lg:col-span-5 min-w-0 space-y-1.5">
          {chartSourceKind === 'fixture' && (
            <>
              <label className="block text-[11px] font-medium text-[#5C5449]">
                Benchmark Fixture
              </label>
              <CustomSelect
                value={selectedFixtureKey}
                onChange={(val) => setSelectedFixtureKey(val)}
                options={fixtureSelectOptions}
                ariaLabel="Benchmark Fixture"
                size="sm"
                surface="elevated"
              />
            </>
          )}

          {chartSourceKind === 'db_profile' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-[11px] font-medium text-[#5C5449]">
                  Saved Member Profile
                </label>
                <span className="text-[11px] text-[#8B8275] tabular-nums">
                  {profiles.length} loaded
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={profileSearchQuery}
                    onChange={(e) => setProfileSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void searchProfiles(profileSearchQuery);
                      }
                    }}
                    placeholder="Search name, city, country..."
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-8 pr-3 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275]/70 focus:outline-none focus:border-[#4A453D]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void searchProfiles(profileSearchQuery)}
                  disabled={searchingProfiles}
                  className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {searchingProfiles ? '...' : 'Find'}
                </button>
              </div>
              <CustomSelect
                value={selectedProfileId}
                onChange={(val) => setSelectedProfileId(val)}
                options={profileSelectOptions}
                placeholder="Select a profile"
                ariaLabel="Saved Member Profile"
                size="sm"
                surface="elevated"
              />
            </div>
          )}

          {chartSourceKind === 'uploaded_digest' && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-[#5C5449]">
                Uploaded / Pasted Digest JSON
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={uploadFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    void handleUploadDigestFile(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => uploadFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span>Upload .json</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <FileJson className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span>{uploadedDigestParsed ? 'Edit Pasted JSON' : 'Paste JSON'}</span>
                </button>
                <span className="text-[11px] font-mono tabular-nums text-[#5C5449]">
                  {uploadedDigestParsed
                    ? `Ready · ${formatBytes(uploadedDigestText.length)}`
                    : 'No JSON loaded'}
                </span>
              </div>
              {uploadedDigestError && (
                <p className="text-[11px] text-[#7A3E36]">{uploadedDigestError}</p>
              )}
            </div>
          )}
        </div>

        {/* Target Date (col-span-2) */}
        <div className="lg:col-span-2 min-w-0 space-y-1.5">
          <label className="block text-[11px] font-medium text-[#5C5449]">Target Date</label>
          <CustomDatePicker
            value={targetDateIso}
            onChange={(next) => setTargetDateIso(next || getTodayIsoDate())}
            placeholder="YYYY-MM-DD"
            ariaLabel="Target Analysis Date"
            minYear={1900}
            maxYear={2036}
            size="sm"
            surface="elevated"
            usePortal
          />
        </div>

        {/* House Frame (col-span-2) */}
        <div className="lg:col-span-2 min-w-0 space-y-1.5">
          <label className="block text-[11px] font-medium text-[#5C5449]">House Frame</label>
          <CustomSelect
            value={houseFrame}
            onChange={(val) => setHouseFrame(val as WorkingNoteHouseFrame)}
            options={HOUSE_FRAME_OPTIONS}
            ariaLabel="House Frame"
            size="sm"
            surface="elevated"
          />
        </div>

        {/* Data Mode (col-span-3) */}
        <div className="lg:col-span-3 min-w-0 space-y-1.5">
          <label className="block text-[11px] font-medium text-[#5C5449]">Data Mode</label>
          <CustomSelect
            value={dataMode}
            onChange={(val) => setDataMode(val as DataAssemblyMode)}
            options={DATA_MODE_OPTIONS}
            ariaLabel="Data Assembly Mode"
            size="sm"
            surface="elevated"
          />
        </div>
      </div>
    </section>
  );

  if (loadingBootstrap) {
    return (
      <div className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-8 text-center text-sm text-[#8B8275] flex items-center justify-center gap-2.5">
        <Loader2 className="h-4 w-4 animate-spin text-[#8B7355]" />
        <span>Loading Working Notes Workbench...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 min-w-0">
      {/* Top Sub-Tab Navigation & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#F1ECE3] p-1.5">
          {(
            [
              { key: 'lenses', label: `Lenses (${lenses.length})`, icon: Layers },
              { key: 'playground', label: 'Inspector & Playground', icon: FlaskConical },
              { key: 'collection', label: 'Collection Test', icon: Sparkles },
              { key: 'history', label: 'History', icon: History },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSubTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                    : 'text-[#5C5449] hover:text-[#3D3830]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#8B7355]" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadBootstrap()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Reload Lenses</span>
        </button>
      </div>

      {/* Banners */}
      {bannerError && (
        <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span className="break-words">{bannerError}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            className="p-0.5 text-[#7A3E36]/80 hover:text-[#7A3E36] cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {bannerNotice && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Check className="h-4 w-4 shrink-0" />
            <span className="break-words">{bannerNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="p-0.5 text-[#2D6A4F]/80 hover:text-[#2D6A4F] cursor-pointer shrink-0"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB 1: ANALYTICAL LENS MANAGER                                 */}
      {/* ================================================================== */}
      {subTab === 'lenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Rail: Lens Roster */}
          <aside className="lg:col-span-4 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 space-y-3 min-w-0">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-cc-display text-lg font-medium text-[#3D3830]">
                  Analytical Lenses
                </h2>
                <button
                  type="button"
                  onClick={handleCreateNewLens}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>New Lens</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setLensIoInitialFocus('export');
                    setLensIoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-3 w-3 text-[#8B7355]" />
                  <span>Export Library</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLensIoInitialFocus('import');
                    setLensIoModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="h-3 w-3 text-[#8B7355]" />
                  <span>Import Library</span>
                </button>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#8B8275] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={lensSearch}
                  onChange={(e) => setLensSearch(e.target.value)}
                  placeholder="Filter lenses by name or slug..."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] pl-8 pr-3 py-1.5 text-xs text-[#3D3830] placeholder:text-[#8B8275]/75 focus:outline-none focus:border-[#4A453D]"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[11px]">
                  {(
                    [
                      { key: 'all', label: 'All' },
                      { key: 'natal_only', label: 'Natal-Only' },
                      { key: 'timing_dependent', label: 'Timing' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setLensScopeFilter(f.key)}
                      className={`rounded-lg px-2 py-1 font-medium transition-colors cursor-pointer ${
                        lensScopeFilter === f.key
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'text-[#5C5449] hover:bg-[#F1ECE3]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#5C5449] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={lensActiveOnly}
                    onChange={(e) => setLensActiveOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#4A453D] cursor-pointer"
                  />
                  <span>Active only</span>
                </label>
              </div>
            </div>

            {/* Lens Items */}
            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-0.5">
              {filteredLenses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#3D3830]/15 p-5 text-center text-xs text-[#8B8275] space-y-2">
                  <p>No analytical lenses match the current filters.</p>
                  <button
                    type="button"
                    onClick={handleCreateNewLens}
                    className="text-xs font-medium text-[#3D3830] underline underline-offset-4 cursor-pointer"
                  >
                    Create first lens
                  </button>
                </div>
              ) : (
                filteredLenses.map((lens) => {
                  const selected = selectedLensId === lens.id && lensDraft.id === lens.id;
                  const pathCount = lens.source_spec_json?.selectedPaths?.length ?? 0;
                  return (
                    <div
                      key={lens.id}
                      onClick={() => handleSelectLens(lens)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectLens(lens);
                        }
                      }}
                      className={`rounded-2xl border p-3 transition-colors cursor-pointer space-y-1.5 ${
                        selected
                          ? 'border-[#4A453D] bg-[#F1ECE3]/85'
                          : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#3D3830]/28'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#3D3830] truncate">
                            {lens.name}
                          </p>
                          <p className="font-mono text-[11px] text-[#8B8275] truncate">
                            {lens.slug}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDuplicateLens(lens);
                          }}
                          title="Duplicate Lens"
                          aria-label={`Duplicate ${lens.name}`}
                          className="p-1 rounded-lg text-[#8B8275] hover:text-[#3D3830] hover:bg-[#FDFBF7] shrink-0 cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Zero-pill quiet metadata line */}
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#5C5449]">
                        <span
                          className={
                            lens.scope_classification === 'timing_dependent'
                              ? 'text-[#B8965A] font-medium'
                              : 'text-[#2D6A4F] font-medium'
                          }
                        >
                          {scopeLabel(lens.scope_classification)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">v{lens.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">#{lens.sort_order}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{pathCount} paths</span>
                        {!lens.is_active && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#7A3E36]">Inactive</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Pane: Lens Editor */}
          <section className="lg:col-span-8 rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 sm:p-6 space-y-6 min-w-0">
            {/* Editor Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
              <div className="min-w-0 space-y-1">
                <h2 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
                  {lensDraft.id ? lensDraft.name || 'Edit Analytical Lens' : 'New Analytical Lens'}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5449]">
                  <span
                    className={
                      draftScopeClassification === 'timing_dependent'
                        ? 'text-[#B8965A] font-medium'
                        : 'text-[#2D6A4F] font-medium'
                    }
                  >
                    {scopeLabel(draftScopeClassification)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {lensDraft.id ? `v${lensDraft.version}` : 'Unsaved draft'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {lensDraft.source_spec_json.selectedPaths.length} selected paths
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {lensDraft.id && (
                  <button
                    type="button"
                    onClick={() => setShowVersionHistoryDrawer((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                  >
                    <History className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>Versions ({lensDraft.previous_versions.length})</span>
                  </button>
                )}

                {lensDraft.id &&
                  (confirmDeleteLensId === lensDraft.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleDeleteLens(lensDraft.id!)}
                        className="rounded-xl bg-[#7A3E36] text-[#FAF7F2] px-3 py-1.5 text-xs font-medium hover:bg-[#66312A] cursor-pointer"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLensId(null)}
                        className="rounded-xl border border-[#3D3830]/15 px-2.5 py-1.5 text-xs text-[#5C5449] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLensId(lensDraft.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#7A3E36]/25 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => {
                    setPlaygroundTargetMode('draft');
                    setSubTab('playground');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#8B7355]" />
                  <span>Test Draft</span>
                </button>

                <button
                  type="button"
                  disabled={savingLens}
                  onClick={() => void handleSaveLens()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] disabled:opacity-60 text-[#FAF7F2] px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                >
                  {savingLens ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{lensDraft.id ? 'Save (New Version)' : 'Create Lens'}</span>
                </button>
              </div>
            </div>

            {/* Version History Drawer */}
            {showVersionHistoryDrawer && lensDraft.id && (
              <div className="rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#3D3830]">
                    Version History &amp; Rollback (Current: v{lensDraft.version})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowVersionHistoryDrawer(false)}
                    className="p-1 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                    aria-label="Close version history"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {lensDraft.previous_versions.length === 0 ? (
                  <p className="text-xs text-[#8B8275]">
                    No archived versions yet. Saving changes archives the current snapshot automatically.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {[...lensDraft.previous_versions]
                      .sort((a, b) => b.version - a.version)
                      .map((snap) => (
                        <div
                          key={snap.version}
                          className="rounded-xl border border-[#3D3830]/10 bg-[#FDFBF7] p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-xs text-[#3D3830] font-medium">
                              <span className="font-mono tabular-nums">v{snap.version}</span>
                              <span>·</span>
                              <span className="truncate">{snap.name}</span>
                              <span>·</span>
                              <span className="text-[11px] font-normal text-[#5C5449]">
                                {scopeLabel(snap.scope_classification)}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#8B8275] font-mono tabular-nums">
                              Archived {formatShortDateTime(snap.archived_at)} ·{' '}
                              {snap.source_spec_json?.selectedPaths?.length ?? 0} paths ·{' '}
                              {snap.model_id || 'Platform Default'}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={rollingBackVersion !== null}
                            onClick={() => void handleRollbackVersion(snap.version)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer shrink-0"
                          >
                            <RotateCcw className="h-3 w-3 text-[#8B7355]" />
                            <span>
                              {rollingBackVersion === snap.version
                                ? 'Restoring...'
                                : `Rollback to v${snap.version}`}
                            </span>
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Identity & Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-5 space-y-1.5">
                <label className="block text-xs font-medium text-[#3D3830]">Lens Name</label>
                <input
                  type="text"
                  value={lensDraft.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setLensDraft((prev) => ({
                      ...prev,
                      name: nextName,
                      slug:
                        !prev.id && !slugManuallyEdited ? slugifyLensName(nextName) : prev.slug,
                    }));
                  }}
                  placeholder="e.g. Natal Authority & Foundation"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                />
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="block text-xs font-medium text-[#3D3830]">Slug</label>
                <input
                  type="text"
                  value={lensDraft.slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setLensDraft((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  placeholder="natal-authority-foundation"
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs font-mono text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                />
              </div>

              <div className="sm:col-span-3 space-y-1.5">
                <label className="block text-xs font-medium text-[#3D3830]">
                  Order &amp; Status
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={lensDraft.sort_order}
                    onChange={(e) =>
                      setLensDraft((prev) => ({ ...prev, sort_order: e.target.value }))
                    }
                    className="w-20 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-2 text-xs font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                    aria-label="Sort order"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#3D3830] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={lensDraft.is_active}
                      onChange={(e) =>
                        setLensDraft((prev) => ({ ...prev, is_active: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#4A453D] cursor-pointer"
                    />
                    <span>Active</span>
                  </label>
                </div>
              </div>

              <div className="sm:col-span-12 space-y-1.5">
                <label className="block text-xs font-medium text-[#3D3830]">Description</label>
                <input
                  type="text"
                  value={lensDraft.description}
                  onChange={(e) =>
                    setLensDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Purpose of this analytical lens and which interpretive questions it answers."
                  className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                />
              </div>
            </div>

            {/* Generic Hierarchical Digest Source Selector */}
            <div className="space-y-3 border-t border-[#3D3830]/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                    Hierarchical Digest Source Selector
                  </h3>
                  <p className="text-xs text-[#8B8275]">
                    Choose exact Natal and/or Timing blocks or sub-modules. Scope automatically derives as{' '}
                    <span className="text-[#3D3830] font-medium">
                      {scopeLabel(draftScopeClassification)}
                    </span>
                    .
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setLensDraft((prev) => ({
                        ...prev,
                        source_spec_json: toggleHierarchyPath(
                          prev.source_spec_json,
                          catalog,
                          'natal',
                          true
                        ),
                      }))
                    }
                    className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                  >
                    Select Whole Natal
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLensDraft((prev) => ({
                        ...prev,
                        source_spec_json: toggleHierarchyPath(
                          prev.source_spec_json,
                          catalog,
                          'timing',
                          true
                        ),
                      }))
                    }
                    className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                  >
                    Select Whole Timing
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLensDraft((prev) => ({
                        ...prev,
                        source_spec_json: {
                          selectedPaths: [],
                          includeAvailabilityFlags: prev.source_spec_json.includeAvailabilityFlags,
                        },
                      }))
                    }
                    className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Mandatory Compact Epistemic Header Non-Removable Info Strip */}
              <div className="rounded-2xl border border-[#B8965A]/30 bg-[#F1ECE3]/65 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C5449]">
                <div className="flex items-start gap-2 min-w-0">
                  <Info className="h-4 w-4 text-[#B8965A] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#3D3830] font-medium">
                      Mandatory Compact Epistemic Header
                    </strong>{' '}
                    is always included automatically (profile identity, calculation conventions, provenance, omissions count &amp; epistemic locks).
                  </span>
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#3D3830] cursor-pointer shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={lensDraft.source_spec_json.includeAvailabilityFlags !== false}
                    onChange={(e) =>
                      setLensDraft((prev) => ({
                        ...prev,
                        source_spec_json: {
                          ...prev.source_spec_json,
                          includeAvailabilityFlags: e.target.checked,
                        },
                      }))
                    }
                    className="h-3.5 w-3.5 accent-[#4A453D] cursor-pointer"
                  />
                  <span>Preserve block availability flags</span>
                </label>
              </div>

              {/* Dynamic Catalog Tree */}
              <div className="space-y-3">
                {catalog.map((group) => {
                  const groupState = getGroupSelectionState(
                    lensDraft.source_spec_json.selectedPaths,
                    group
                  );
                  const groupExpanded = expandedGroups[group.path] !== false;
                  return (
                    <div
                      key={group.path}
                      className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F1ECE3]/65 border-b border-[#3D3830]/10">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <IndeterminateCheckbox
                            state={groupState}
                            ariaLabel={`Toggle all of ${group.label}`}
                            onChange={(checked) =>
                              setLensDraft((prev) => ({
                                ...prev,
                                source_spec_json: toggleHierarchyPath(
                                  prev.source_spec_json,
                                  catalog,
                                  group.path,
                                  checked
                                ),
                              }))
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedGroups((prev) => ({
                                ...prev,
                                [group.path]: !groupExpanded,
                              }))
                            }
                            className="flex items-center gap-1.5 text-left min-w-0 cursor-pointer"
                          >
                            {groupExpanded ? (
                              <ChevronDown className="h-4 w-4 text-[#5C5449] shrink-0" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#5C5449] shrink-0" />
                            )}
                            <span className="text-xs font-semibold text-[#3D3830] truncate">
                              {group.label}
                            </span>
                            <span className="text-[11px] font-mono tabular-nums text-[#8B8275] shrink-0">
                              ({group.blocks.length} blocks)
                            </span>
                          </button>
                        </div>
                        <span className="hidden sm:inline text-[11px] font-mono text-[#8B8275]">
                          {group.path}
                        </span>
                      </div>

                      {groupExpanded && (
                        <div className="divide-y divide-[#3D3830]/8">
                          {group.blocks.map((block) => {
                            const blockState = getBlockSelectionState(
                              lensDraft.source_spec_json.selectedPaths,
                              block
                            );
                            const blockExpanded = Boolean(expandedBlocks[block.path]);
                            return (
                              <div key={block.path} className="px-4 py-2.5 space-y-2">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-2.5 min-w-0">
                                    <div className="pt-0.5">
                                      <IndeterminateCheckbox
                                        state={blockState}
                                        ariaLabel={`Toggle ${block.label}`}
                                        onChange={(checked) =>
                                          setLensDraft((prev) => ({
                                            ...prev,
                                            source_spec_json: toggleHierarchyPath(
                                              prev.source_spec_json,
                                              catalog,
                                              block.path,
                                              checked
                                            ),
                                          }))
                                        }
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedBlocks((prev) => ({
                                            ...prev,
                                            [block.path]: !blockExpanded,
                                          }))
                                        }
                                        className="flex items-center gap-1.5 text-left cursor-pointer"
                                      >
                                        {block.subModules.length > 0 &&
                                          (blockExpanded ? (
                                            <ChevronDown className="h-3.5 w-3.5 text-[#8B8275] shrink-0" />
                                          ) : (
                                            <ChevronRight className="h-3.5 w-3.5 text-[#8B8275] shrink-0" />
                                          ))}
                                        <span className="text-xs font-medium text-[#3D3830]">
                                          {block.label}
                                        </span>
                                        {block.subModules.length > 0 && (
                                          <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                                            ({block.subModules.length})
                                          </span>
                                        )}
                                      </button>
                                      <p className="text-[11px] text-[#8B8275] leading-snug mt-0.5">
                                        {block.description}
                                      </p>
                                    </div>
                                  </div>
                                  <span className="hidden md:inline text-[11px] font-mono text-[#8B8275] shrink-0">
                                    {block.path}
                                  </span>
                                </div>

                                {blockExpanded && block.subModules.length > 0 && (
                                  <div className="pl-6 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                    {block.subModules.map((sub) => {
                                      const subChecked = isPathCoveredBySelected(
                                        lensDraft.source_spec_json.selectedPaths,
                                        sub.path
                                      );
                                      return (
                                        <label
                                          key={sub.path}
                                          className={`flex items-start gap-2 rounded-xl border px-2.5 py-2 cursor-pointer transition-colors ${
                                            subChecked
                                              ? 'border-[#4A453D]/35 bg-[#FDFBF7]'
                                              : 'border-[#3D3830]/10 bg-[#FDFBF7]/50 hover:bg-[#FDFBF7]'
                                          }`}
                                        >
                                          <input
                                            type="checkbox"
                                            checked={subChecked}
                                            onChange={(e) =>
                                              setLensDraft((prev) => ({
                                                ...prev,
                                                source_spec_json: toggleHierarchyPath(
                                                  prev.source_spec_json,
                                                  catalog,
                                                  sub.path,
                                                  e.target.checked
                                                ),
                                              }))
                                            }
                                            className="mt-0.5 h-3.5 w-3.5 accent-[#4A453D] cursor-pointer shrink-0"
                                          />
                                          <div className="min-w-0">
                                            <p className="text-[11px] font-medium text-[#3D3830] leading-tight">
                                              {sub.label}
                                            </p>
                                            <p className="text-[10px] font-mono text-[#8B8275] truncate mt-0.5">
                                              {sub.key}
                                            </p>
                                            <p className="text-[11px] text-[#5C5449] leading-snug mt-0.5">
                                              {sub.description}
                                            </p>
                                          </div>
                                        </label>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Active Canonical Paths Strip */}
              <div className="rounded-xl border border-[#3D3830]/10 bg-[#FAF7F2] px-3 py-2 text-[11px] text-[#5C5449]">
                <span className="font-medium text-[#3D3830]">Normalized canonical paths: </span>
                <span className="font-mono break-all">
                  {lensDraft.source_spec_json.selectedPaths.length > 0
                    ? lensDraft.source_spec_json.selectedPaths.join(', ')
                    : '(none selected)'}
                </span>
              </div>
            </div>

            {/* Prompts Section */}
            <div className="space-y-4 border-t border-[#3D3830]/10 pt-5">
              <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                Prompt Templates
              </h3>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#3D3830]">System Prompt</label>
                  <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                    {lensDraft.system_prompt.length.toLocaleString()} chars
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={lensDraft.system_prompt}
                  onChange={(e) =>
                    setLensDraft((prev) => ({ ...prev, system_prompt: e.target.value }))
                  }
                  placeholder="Analytical persona, citation discipline, and strict epistemic instructions..."
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 text-xs font-mono text-[#3D3830] leading-relaxed focus:outline-none focus:border-[#4A453D]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#3D3830]">
                    User Prompt Template
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLensDraft((prev) => ({
                          ...prev,
                          user_prompt_template: prev.user_prompt_template.includes('{{source_json}}')
                            ? prev.user_prompt_template
                            : `${prev.user_prompt_template.trimEnd()}\n\n{{source_json}}`,
                        }))
                      }
                      className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] px-2 py-0.5 text-[11px] font-mono text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                    >
                      + Insert {'{{source_json}}'}
                    </button>
                    <span className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                      {lensDraft.user_prompt_template.length.toLocaleString()} chars
                    </span>
                  </div>
                </div>
                <textarea
                  rows={7}
                  value={lensDraft.user_prompt_template}
                  onChange={(e) =>
                    setLensDraft((prev) => ({ ...prev, user_prompt_template: e.target.value }))
                  }
                  placeholder="Working Note task instructions and {{source_json}} placeholder..."
                  className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 text-xs font-mono text-[#3D3830] leading-relaxed focus:outline-none focus:border-[#4A453D]"
                />
                <p className="text-[11px] text-[#8B8275]">
                  Supported placeholders: <code className="font-mono">{'{{source_json}}'}</code>,{' '}
                  <code className="font-mono">{'{{chart_label}}'}</code>,{' '}
                  <code className="font-mono">{'{{target_date_iso}}'}</code>,{' '}
                  <code className="font-mono">{'{{house_frame}}'}</code>,{' '}
                  <code className="font-mono">{'{{lens_name}}'}</code>. If{' '}
                  <code className="font-mono">{'{{source_json}}'}</code> is omitted, compact JSON is appended automatically.
                </p>
              </div>
            </div>

            {/* Model & Parameters */}
            <div className="space-y-3 border-t border-[#3D3830]/10 pt-5">
              <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                OpenRouter Model &amp; Parameters
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-6 space-y-1.5 min-w-0">
                  <label className="block text-xs font-medium text-[#3D3830]">Model Override</label>
                  <CustomSelect
                    value={lensDraft.model_id}
                    onChange={(val) => setLensDraft((prev) => ({ ...prev, model_id: val }))}
                    options={customModelSelectOptions}
                    ariaLabel="OpenRouter Model"
                    size="sm"
                    surface="elevated"
                  />
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <label className="block text-xs font-medium text-[#3D3830]">Temperature</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    max="2"
                    value={lensDraft.temperature}
                    onChange={(e) =>
                      setLensDraft((prev) => ({ ...prev, temperature: e.target.value }))
                    }
                    placeholder="0.3"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                  />
                </div>

                <div className="sm:col-span-3 space-y-1.5">
                  <label className="block text-xs font-medium text-[#3D3830]">Max Tokens</label>
                  <input
                    type="number"
                    step="256"
                    min="128"
                    max="65536"
                    value={lensDraft.maxTokens}
                    onChange={(e) =>
                      setLensDraft((prev) => ({ ...prev, maxTokens: e.target.value }))
                    }
                    placeholder="4096"
                    className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-mono tabular-nums text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
                  />
                </div>

                <div className="sm:col-span-6 space-y-1.5 min-w-0">
                  <label className="block text-xs font-medium text-[#3D3830]">
                    Reasoning Effort (Optional)
                  </label>
                  <CustomSelect
                    value={lensDraft.disableReasoning ? '' : lensDraft.reasoningEffort}
                    onChange={(val) =>
                      setLensDraft((prev) => ({
                        ...prev,
                        reasoningEffort: val as '' | WorkingNoteReasoningEffort,
                      }))
                    }
                    options={REASONING_EFFORT_OPTIONS}
                    disabled={lensDraft.disableReasoning}
                    ariaLabel="Reasoning Effort"
                    size="sm"
                    surface="elevated"
                  />
                </div>

                <div className="sm:col-span-6 pb-1.5 space-y-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#3D3830] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={lensDraft.disableReasoning}
                      onChange={(e) =>
                        setLensDraft((prev) => ({ ...prev, disableReasoning: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#4A453D] cursor-pointer"
                    />
                    <span>Disable reasoning</span>
                  </label>
                  <p className="text-[11px] text-[#8B8275]">
                    {lensDraft.disableReasoning
                      ? 'Disable reasoning overrides Reasoning Effort for compatible models.'
                      : 'Reasoning models share Max Tokens across internal reasoning and visible output.'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB 2: DIGEST INSPECTOR & INDIVIDUAL LENS PLAYGROUND           */}
      {/* ================================================================== */}
      {subTab === 'playground' && (
        <div className="space-y-5 min-w-0">
          {renderSharedChartSourceBar()}

          {/* Lens Target & Zero-Cost Actions Bar */}
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex-1 min-w-[240px] space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[#3D3830]">Target Lens</span>
                  <div className="flex items-center gap-1 rounded-xl bg-[#F1ECE3] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPlaygroundTargetMode('saved')}
                      className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                        playgroundTargetMode === 'saved'
                          ? 'bg-[#FDFBF7] text-[#3D3830]'
                          : 'text-[#5C5449]'
                      }`}
                    >
                      Saved Lens
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaygroundTargetMode('draft')}
                      className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                        playgroundTargetMode === 'draft'
                          ? 'bg-[#FDFBF7] text-[#3D3830]'
                          : 'text-[#5C5449]'
                      }`}
                    >
                      Current Editor Draft
                    </button>
                  </div>
                </div>

                {playgroundTargetMode === 'saved' ? (
                  <CustomSelect
                    value={playgroundLensId}
                    onChange={(val) => setPlaygroundLensId(val)}
                    options={savedLensSelectOptions}
                    placeholder="Select an analytical lens"
                    ariaLabel="Saved Analytical Lens"
                    size="sm"
                    surface="elevated"
                  />
                ) : (
                  <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium truncate">
                      Draft: {lensDraft.name || 'Untitled Draft Lens'}
                    </span>
                    <span className="text-[11px] font-mono text-[#5C5449]">
                      {scopeLabel(draftScopeClassification)} ·{' '}
                      {lensDraft.source_spec_json.selectedPaths.length} paths ·{' '}
                      {lensDraft.model_id || defaultModel || 'Platform Default'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={inspectingTree}
                  onClick={() => void handleInspectDigestTree()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {inspectingTree ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B7355]" />
                  ) : (
                    <Database className="h-3.5 w-3.5 text-[#8B7355]" />
                  )}
                  <span>Inspect Digest Tree ($0)</span>
                </button>

                <button
                  type="button"
                  disabled={previewingSource}
                  onClick={() => void handlePreviewAssembledInput()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {previewingSource ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B7355]" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-[#8B7355]" />
                  )}
                  <span>Preview Assembled Input ($0)</span>
                </button>

                {individualStream.running ? (
                  <button
                    type="button"
                    onClick={() => individualAbortRef.current?.abort()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A3E36] hover:bg-[#66312A] text-[#FAF7F2] px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop Stream</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleRunIndividualTest()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-4 py-2 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Run Individual Test</span>
                  </button>
                )}
              </div>
            </div>

            {playgroundTargetMode === 'saved' && activePlaygroundLens && (
              <p className="text-[11px] text-[#5C5449]">
                <span className="font-medium text-[#3D3830]">{activePlaygroundLens.name}</span> ·{' '}
                {scopeLabel(activePlaygroundLens.scope_classification)} ·{' '}
                <span className="font-mono">
                  {activePlaygroundLens.model_id || defaultModel || 'Platform Default'}
                </span>{' '}
                · {activePlaygroundLens.source_spec_json.selectedPaths.length} canonical paths
              </p>
            )}
          </section>

          {/* Zero-Cost Digest Intelligence Inspector */}
          {inspectionTree && (
            <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                <div className="space-y-1 min-w-0">
                  <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                    Digest Intelligence Inspector — {inspectionTree.chartLabel}
                  </h3>
                  <p className="text-xs text-[#5C5449] font-mono tabular-nums">
                    Natal Origin: {inspectionTree.evidenceOrigin.natal || 'unavailable'} · Timing
                    Origin: {inspectionTree.evidenceOrigin.timing || 'unavailable'} · Omissions:{' '}
                    {inspectionTree.omissionCount} · Cache:{' '}
                    {inspectionTree.cacheHit ? 'Hit' : 'Fresh'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInspectionTree(null);
                    setInspectionSlice(null);
                  }}
                  className="p-1 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                  aria-label="Close digest tree"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* Tree List */}
                <div className="lg:col-span-6 space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {inspectionTree.groups.map((grp) => (
                    <div
                      key={grp.path}
                      className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#F1ECE3]/75 border-b border-[#3D3830]/10">
                        <span className="text-xs font-semibold text-[#3D3830]">{grp.label}</span>
                        <span className="text-[11px] font-mono tabular-nums text-[#5C5449]">
                          {grp.available
                            ? `${formatBytes(grp.totalBytes)} · ~${formatTokens(grp.estimatedTokens)} tok`
                            : 'Unavailable'}
                        </span>
                      </div>
                      <div className="divide-y divide-[#3D3830]/8">
                        {grp.blocks.map((blk) => (
                          <div key={blk.path} className="p-3 space-y-1.5">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => void handleInspectModuleSlice(blk.path)}
                                className="text-left text-xs font-medium text-[#3D3830] hover:underline underline-offset-4 cursor-pointer"
                              >
                                {blk.label}
                              </button>
                              <span className="text-[11px] font-mono tabular-nums text-[#5C5449] shrink-0">
                                {blk.present
                                  ? `${formatBytes(blk.bytes)} · ~${formatTokens(blk.estimatedTokens)} tok`
                                  : 'missing'}
                              </span>
                            </div>
                            {blk.subModules.length > 0 && (
                              <div className="pl-3 space-y-1 border-l border-[#3D3830]/12">
                                {blk.subModules.map((sub) => (
                                  <div
                                    key={sub.path}
                                    className="flex items-center justify-between gap-2 text-[11px]"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => void handleInspectModuleSlice(sub.path)}
                                      className={`text-left truncate cursor-pointer hover:underline underline-offset-2 ${
                                        inspectionSlice?.modulePath === sub.path
                                          ? 'text-[#3D3830] font-semibold'
                                          : 'text-[#5C5449]'
                                      }`}
                                    >
                                      {sub.label}
                                    </button>
                                    <span className="font-mono tabular-nums text-[#8B8275] shrink-0">
                                      {loadingSlicePath === sub.path
                                        ? 'Loading...'
                                        : sub.present
                                          ? `${formatBytes(sub.bytes)} (~${formatTokens(sub.estimatedTokens)})`
                                          : '—'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Module JSON Slice Viewer */}
                <div className="lg:col-span-6 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
                  {inspectionSlice ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-mono font-medium text-[#3D3830] truncate">
                            {inspectionSlice.modulePath}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-[#8B8275]">
                            {formatBytes(inspectionSlice.bytes)} · ~
                            {formatTokens(inspectionSlice.estimatedTokens)} tokens · Origin:{' '}
                            {inspectionSlice.evidenceOrigin || 'unknown'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              'slice-json',
                              JSON.stringify(inspectionSlice.data, null, 2)
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] cursor-pointer"
                        >
                          <Copy className="h-3 w-3" />
                          <span>{copiedId === 'slice-json' ? 'Copied' : 'Copy JSON'}</span>
                        </button>
                      </div>
                      <pre className="text-[11px] font-mono text-[#3D3830] bg-[#FDFBF7] border border-[#3D3830]/10 rounded-xl p-3 max-h-[420px] overflow-auto whitespace-pre-wrap break-words">
                        {JSON.stringify(inspectionSlice.data, null, 2)}
                      </pre>
                    </>
                  ) : (
                    <div className="py-12 text-center text-xs text-[#8B8275]">
                      Click any block or sub-module on the left to inspect its deterministic JSON slice ($0).
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Zero-Cost Source Assembly Preview */}
          {sourcePreview && (
            <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                <div className="space-y-1">
                  <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                    Assembled Input Preview ($0) — {sourcePreview.chartLabel}
                  </h3>
                  <p className="text-xs text-[#5C5449] font-mono tabular-nums">
                    {formatBytes(sourcePreview.assembledSourceBytes)} · ~
                    {formatTokens(sourcePreview.estimatedInputTokens)} estimated tokens ·{' '}
                    {scopeLabel(sourcePreview.scopeClassification)} · Origin:{' '}
                    {sourcePreview.evidenceOrigin.natal || 'n/a'}
                    {sourcePreview.evidenceOrigin.timing
                      ? ` / ${sourcePreview.evidenceOrigin.timing}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCompactJsonPreview((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] cursor-pointer"
                  >
                    <FileCode2 className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>{showCompactJsonPreview ? 'Hide Compact JSON' : 'Show Compact JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyToClipboard('preview-json', sourcePreview.compactJson)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5 text-[#8B7355]" />
                    <span>{copiedId === 'preview-json' ? 'Copied' : 'Copy JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourcePreview(null)}
                    className="p-1 text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                    aria-label="Close source preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {(sourcePreview.estimatedInputTokens >= 400_000 ||
                sourcePreview.missingRequestedPaths.length > 0 ||
                sourcePreview.ignoredInvalidPaths.length > 0) && (
                <div className="rounded-2xl border border-[#B8965A]/35 bg-[#B8965A]/10 px-4 py-2.5 text-xs text-[#3D3830] space-y-1">
                  {sourcePreview.estimatedInputTokens >= 400_000 && (
                    <p className="text-[#7A3E36] font-medium">
                      Large payload warning: estimated input exceeds 400,000 tokens.
                    </p>
                  )}
                  {sourcePreview.missingRequestedPaths.length > 0 && (
                    <p>
                      Missing requested paths:{' '}
                      <span className="font-mono">
                        {sourcePreview.missingRequestedPaths.join(', ')}
                      </span>
                    </p>
                  )}
                  {sourcePreview.ignoredInvalidPaths.length > 0 && (
                    <p>
                      Ignored invalid paths:{' '}
                      <span className="font-mono">
                        {sourcePreview.ignoredInvalidPaths.join(', ')}
                      </span>
                    </p>
                  )}
                </div>
              )}

              {/* Per-Section Token Breakdown */}
              <div className="overflow-x-auto rounded-2xl border border-[#3D3830]/10">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F1ECE3]/80 text-[#3D3830]">
                      <th className="text-left font-medium px-3 py-2">Section / Module</th>
                      <th className="text-left font-medium px-3 py-2">Path</th>
                      <th className="text-left font-medium px-3 py-2">Status</th>
                      <th className="text-right font-medium px-3 py-2">Bytes</th>
                      <th className="text-right font-medium px-3 py-2">Est. Tokens</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3D3830]/8 bg-[#FAF7F2]">
                    {sourcePreview.perSectionStats.map((sec) => (
                      <tr key={sec.path}>
                        <td className="px-3 py-2 text-[#3D3830] font-medium">{sec.label}</td>
                        <td className="px-3 py-2 font-mono text-[11px] text-[#5C5449]">{sec.path}</td>
                        <td className="px-3 py-2 text-[11px]">
                          <span className={sec.present ? 'text-[#2D6A4F]' : 'text-[#7A3E36]'}>
                            {sec.present ? 'Included' : 'Unavailable'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#3D3830]">
                          {sec.bytes.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#3D3830]">
                          {sec.estimatedTokens.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#8B8275]">
                <span>sourceSpecHash: {sourcePreview.sourceSpecHash.slice(0, 16)}…</span>
                <span>assembledSourceHash: {sourcePreview.assembledSourceHash.slice(0, 16)}…</span>
                <span>
                  omissions: {sourcePreview.mandatoryEpistemicHeader.provenance.omissionCount}
                </span>
              </div>

              {showCompactJsonPreview && (
                <pre className="text-[11px] font-mono text-[#3D3830] bg-[#FAF7F2] border border-[#3D3830]/12 rounded-2xl p-3.5 max-h-[420px] overflow-auto whitespace-pre-wrap break-all">
                  {sourcePreview.compactJson}
                </pre>
              )}
            </section>
          )}

          {/* Individual Run Output & Telemetry */}
          {(individualStream.running ||
            individualStream.outputMarkdown ||
            individualStream.error ||
            individualStream.phase) && (
            <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    {individualStream.running && (
                      <Loader2 className="h-4 w-4 animate-spin text-[#8B7355] shrink-0" />
                    )}
                    <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                      Working Note Output
                    </h3>
                    <span className="text-xs text-[#5C5449]">{individualStream.phase}</span>
                  </div>
                  {individualStream.contextWarning && (
                    <p className="text-xs text-[#7A3E36]">{individualStream.contextWarning}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1 rounded-xl bg-[#F1ECE3] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPlaygroundRenderMode('rendered')}
                      className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                        playgroundRenderMode === 'rendered'
                          ? 'bg-[#FDFBF7] text-[#3D3830]'
                          : 'text-[#5C5449]'
                      }`}
                    >
                      Rendered
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaygroundRenderMode('raw')}
                      className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                        playgroundRenderMode === 'raw'
                          ? 'bg-[#FDFBF7] text-[#3D3830]'
                          : 'text-[#5C5449]'
                      }`}
                    >
                      Raw Markdown
                    </button>
                  </div>

                  {individualStream.outputMarkdown && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyToClipboard('individual-out', individualStream.outputMarkdown)
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-medium text-[#3D3830] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5 text-[#8B7355]" />
                      <span>{copiedId === 'individual-out' ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Telemetry Strip */}
              <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8B8275]">Model</p>
                    <p className="font-mono text-[#3D3830] truncate">
                      {individualStream.modelUsed || '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Tokens In</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {individualStream.tokensIn !== null
                        ? formatTokens(individualStream.tokensIn)
                        : individualStream.estimatedInputTokens !== null
                          ? `~${formatTokens(individualStream.estimatedInputTokens)}`
                          : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Tokens Out</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatTokens(individualStream.tokensOut)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Cost (USD)</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatCostUsd(individualStream.actualCostUsd)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Latency</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatLatencyMs(individualStream.latencyMs)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8B8275]">Evidence Origin</p>
                    <p className="font-mono text-[#3D3830] truncate">
                      {individualStream.evidenceOrigin || '—'}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#8B8275]">Source Hash</p>
                    <p className="font-mono text-[#3D3830] truncate">
                      {individualStream.assembledSourceHash
                        ? individualStream.assembledSourceHash.slice(0, 12)
                        : '—'}
                    </p>
                  </div>
                </div>

                {individualStream.telemetry && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 border-t border-[#3D3830]/8 pt-2.5">
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Finish Reason</p>
                      <p className="font-mono text-[#3D3830]">
                        {individualStream.telemetry.finishReason || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Native Finish</p>
                      <p className="font-mono text-[#3D3830]">
                        {individualStream.telemetry.nativeFinishReason || '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Reasoning Tokens</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {formatTokens(individualStream.telemetry.reasoningTokens)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Reasoning Chars</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {individualStream.telemetry.reasoningChars.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Visible Chars</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {individualStream.telemetry.visibleOutputChars.toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <RunExecutionDiagnosticNotice
                run={individualStream.completedRun}
                telemetry={individualStream.telemetry}
                fallbackError={individualStream.error}
              />

              {individualStream.outputMarkdown &&
                (playgroundRenderMode === 'rendered' ? (
                  <div className={MARKDOWN_PROSE_CLASSES}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {individualStream.outputMarkdown}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <pre className="text-xs font-mono text-[#3D3830] bg-[#FAF7F2] border border-[#3D3830]/12 rounded-2xl p-4 overflow-x-auto whitespace-pre-wrap break-words">
                    {individualStream.outputMarkdown}
                  </pre>
                ))}
            </section>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB 3: COLLECTION TEST (SEQUENTIAL MULTI-LENS RUNNER)          */}
      {/* ================================================================== */}
      {subTab === 'collection' && (
        <div className="space-y-5 min-w-0">
          {renderSharedChartSourceBar()}

          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
              <div>
                <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                  Select Lenses for Sequential Collection Test
                </h3>
                <p className="text-xs text-[#8B8275]">
                  Executes selected Lenses sequentially against a single resolved chart digest and persists under a shared Collection Run ID.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCollectionSelectedLensIds(lenses.filter((l) => l.is_active).map((l) => l.id))
                  }
                  className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  Select Active
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCollectionSelectedLensIds(
                      lenses
                        .filter((l) => l.scope_classification === 'natal_only')
                        .map((l) => l.id)
                    )
                  }
                  className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                >
                  Natal-Only
                </button>
                <button
                  type="button"
                  onClick={() => setCollectionSelectedLensIds([])}
                  className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-2.5 py-1.5 text-[11px] font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer"
                >
                  Clear
                </button>

                {collectionRunning ? (
                  <button
                    type="button"
                    onClick={() => collectionAbortRef.current?.abort()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7A3E36] hover:bg-[#66312A] text-[#FAF7F2] px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>Stop Collection</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={collectionSelectedLensIds.length === 0}
                    onClick={() => void handleRunCollectionTest()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4A453D] hover:bg-[#38342E] disabled:opacity-60 text-[#FAF7F2] px-4 py-2 text-xs font-medium cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Run Collection ({collectionSelectedLensIds.length})</span>
                  </button>
                )}
              </div>
            </div>

            {collectionError && (
              <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 px-4 py-2.5 text-xs text-[#7A3E36]">
                {collectionError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {lenses.map((lens) => {
                const checked = collectionSelectedLensIds.includes(lens.id);
                return (
                  <label
                    key={lens.id}
                    className={`flex items-start gap-2.5 rounded-2xl border p-3 cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#4A453D] bg-[#F1ECE3]/75'
                        : 'border-[#3D3830]/12 bg-[#FAF7F2] hover:border-[#3D3830]/28'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={collectionRunning}
                      onChange={(e) => {
                        setCollectionSelectedLensIds((prev) =>
                          e.target.checked
                            ? [...prev, lens.id]
                            : prev.filter((id) => id !== lens.id)
                        );
                      }}
                      className="mt-0.5 h-4 w-4 accent-[#4A453D] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-medium text-[#3D3830] truncate">{lens.name}</p>
                      <p className="text-[11px] text-[#5C5449]">
                        <span
                          className={
                            lens.scope_classification === 'timing_dependent'
                              ? 'text-[#B8965A]'
                              : 'text-[#2D6A4F]'
                          }
                        >
                          {scopeLabel(lens.scope_classification)}
                        </span>{' '}
                        · <span className="font-mono tabular-nums">v{lens.version}</span> ·{' '}
                        <span className="font-mono tabular-nums">
                          {lens.source_spec_json?.selectedPaths?.length ?? 0} paths
                        </span>
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Sequential Progress & Combined Collection Output */}
          {collectionItems.length > 0 && (
            <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-3">
                <div className="space-y-0.5 min-w-0">
                  <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                    Collection Execution Results
                  </h3>
                  {collectionRunId && (
                    <p className="text-[11px] font-mono text-[#8B8275] truncate">
                      Collection ID: {collectionRunId}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 rounded-xl bg-[#F1ECE3] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setCollectionRenderMode('rendered')}
                    className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                      collectionRenderMode === 'rendered'
                        ? 'bg-[#FDFBF7] text-[#3D3830]'
                        : 'text-[#5C5449]'
                    }`}
                  >
                    Rendered
                  </button>
                  <button
                    type="button"
                    onClick={() => setCollectionRenderMode('raw')}
                    className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                      collectionRenderMode === 'raw'
                        ? 'bg-[#FDFBF7] text-[#3D3830]'
                        : 'text-[#5C5449]'
                    }`}
                  >
                    Raw Markdown
                  </button>
                </div>
              </div>

              {/* Combined Total Metrics */}
              {collectionSummary && (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] px-4 py-3 text-xs">
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Completed</p>
                    <p className="font-mono tabular-nums text-[#3D3830] font-medium">
                      {collectionSummary.completedCount} / {collectionSummary.totalRuns}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Failed / Partial</p>
                    <p
                      className={`font-mono tabular-nums font-medium ${
                        collectionSummary.failedCount + collectionSummary.abortedCount > 0
                          ? 'text-[#7A3E36]'
                          : 'text-[#3D3830]'
                      }`}
                    >
                      {collectionSummary.failedCount + collectionSummary.abortedCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Total Tokens In</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatTokens(collectionSummary.totalTokensIn)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Total Tokens Out</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatTokens(collectionSummary.totalTokensOut)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Total Cost (USD)</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatCostUsd(collectionSummary.totalCostUsd)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8B8275]">Total Latency</p>
                    <p className="font-mono tabular-nums text-[#3D3830]">
                      {formatLatencyMs(collectionSummary.totalLatencyMs)}
                    </p>
                  </div>
                </div>
              )}

              {/* Per-Lens Progress Selector */}
              <div className="flex flex-wrap gap-2">
                {collectionItems.map((item, idx) => {
                  const isActive = activeCollectionItem?.lensId === item.lensId;
                  const itemDiag = item.run ? classifyRunDiagnosticDisplay(item.run) : null;
                  return (
                    <button
                      key={item.lensId}
                      type="button"
                      onClick={() => setCollectionActiveLensTab(item.lensId)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[#4A453D] bg-[#F1ECE3] text-[#3D3830] font-medium'
                          : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      <span className="font-mono tabular-nums text-[#8B8275]">
                        {idx + 1}/{collectionItems.length}
                      </span>
                      <span className="truncate max-w-[180px]">{item.lensName}</span>
                      {item.status === 'running' && (
                        <Loader2 className="h-3 w-3 animate-spin text-[#8B7355]" />
                      )}
                      {item.status === 'completed' && (
                        <Check className="h-3 w-3 text-[#2D6A4F]" />
                      )}
                      {(item.status === 'failed' || item.status === 'aborted') && (
                        <AlertCircle
                          className={`h-3 w-3 ${
                            itemDiag?.tone === 'amber' ? 'text-[#B8965A]' : 'text-[#7A3E36]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Collection Lens Output */}
              {activeCollectionItem &&
                (() => {
                  const activeDiag = activeCollectionItem.run
                    ? classifyRunDiagnosticDisplay(activeCollectionItem.run)
                    : null;
                  const activeTelem = activeDiag?.telemetry ?? null;
                  const statusLabel = activeDiag?.label || activeCollectionItem.status;
                  return (
                    <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2.5 text-xs">
                        <div className="space-y-1">
                          <p className="font-medium text-[#3D3830]">
                            {activeCollectionItem.lensName}{' '}
                            <span
                              className={`ml-1.5 text-[11px] font-medium ${
                                activeDiag?.tone === 'emerald'
                                  ? 'text-[#2D6A4F]'
                                  : activeDiag?.tone === 'amber'
                                    ? 'text-[#B8965A]'
                                    : activeCollectionItem.status === 'completed'
                                      ? 'text-[#2D6A4F]'
                                      : 'text-[#7A3E36]'
                              }`}
                            >
                              · {statusLabel}
                            </span>
                          </p>
                          <p className="font-mono tabular-nums text-[11px] text-[#5C5449]">
                            Model:{' '}
                            {activeCollectionItem.run?.model_used ||
                              activeCollectionItem.modelUsed ||
                              '—'}{' '}
                            · In: {formatTokens(activeCollectionItem.run?.tokens_in)} · Out:{' '}
                            {formatTokens(activeCollectionItem.run?.tokens_out)} · Cost:{' '}
                            {formatCostUsd(activeCollectionItem.run?.actual_cost_usd)} · Latency:{' '}
                            {formatLatencyMs(activeCollectionItem.run?.latency_ms)}
                          </p>
                          {activeTelem && (
                            <p className="font-mono tabular-nums text-[11px] text-[#8B8275]">
                              Finish: {activeTelem.finishReason || '—'}
                              {activeTelem.nativeFinishReason
                                ? ` (${activeTelem.nativeFinishReason})`
                                : ''}{' '}
                              · Reasoning: {formatTokens(activeTelem.reasoningTokens)} tok (
                              {activeTelem.reasoningChars.toLocaleString()} chars) · Visible:{' '}
                              {activeTelem.visibleOutputChars.toLocaleString()} chars
                            </p>
                          )}
                        </div>

                        {activeCollectionItem.outputMarkdown && (
                          <button
                            type="button"
                            onClick={() =>
                              void copyToClipboard(
                                `col-${activeCollectionItem.lensId}`,
                                activeCollectionItem.outputMarkdown
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] cursor-pointer"
                          >
                            <Copy className="h-3 w-3 text-[#8B7355]" />
                            <span>
                              {copiedId === `col-${activeCollectionItem.lensId}` ? 'Copied' : 'Copy'}
                            </span>
                          </button>
                        )}
                      </div>

                      <RunExecutionDiagnosticNotice
                        run={activeCollectionItem.run}
                        telemetry={activeTelem}
                        fallbackError={activeCollectionItem.error}
                      />

                  {activeCollectionItem.outputMarkdown ? (
                    collectionRenderMode === 'rendered' ? (
                      <div className={MARKDOWN_PROSE_CLASSES}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {activeCollectionItem.outputMarkdown}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <pre className="text-xs font-mono text-[#3D3830] bg-[#FDFBF7] border border-[#3D3830]/10 rounded-xl p-3.5 overflow-x-auto whitespace-pre-wrap break-words">
                        {activeCollectionItem.outputMarkdown}
                      </pre>
                    )
                  ) : (
                    <p className="text-xs text-[#8B8275] py-4">
                      {activeCollectionItem.status === 'running'
                        ? 'Streaming Working Note output...'
                        : activeCollectionItem.status === 'queued'
                          ? 'Queued behind preceding lenses...'
                          : 'No markdown output recorded.'}
                    </p>
                  )}
                </div>
                  );
                })()}
            </section>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-TAB 4: GENERATION HISTORY                                      */}
      {/* ================================================================== */}
      {subTab === 'history' && (
        <div className="space-y-5 min-w-0">
          <section className="rounded-3xl border border-[#3D3830]/12 bg-[#FDFBF7] p-5 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-w-[260px]">
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#5C5449]">Lens</label>
                  <CustomSelect
                    value={historyLensFilter}
                    onChange={(val) => setHistoryLensFilter(val)}
                    options={[
                      { value: 'all', label: 'All Lenses' },
                      ...lenses.map((l) => ({ value: l.id, label: l.name })),
                    ]}
                    size="sm"
                    surface="elevated"
                    ariaLabel="Filter history by lens"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#5C5449]">Run Kind</label>
                  <CustomSelect
                    value={historyRunKindFilter}
                    onChange={(val) =>
                      setHistoryRunKindFilter(val as 'all' | WorkingNoteRunKind)
                    }
                    options={[
                      { value: 'all', label: 'All Run Kinds' },
                      { value: 'experimental', label: 'Experimental' },
                      { value: 'production', label: 'Production' },
                    ]}
                    size="sm"
                    surface="elevated"
                    ariaLabel="Filter history by run kind"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-[#5C5449]">Status</label>
                  <CustomSelect
                    value={historyStatusFilter}
                    onChange={(val) =>
                      setHistoryStatusFilter(val as 'all' | WorkingNoteRunStatus)
                    }
                    options={[
                      { value: 'all', label: 'All Statuses' },
                      { value: 'completed', label: 'Completed' },
                      { value: 'failed', label: 'Failed' },
                      { value: 'aborted', label: 'Aborted' },
                      { value: 'running', label: 'Running' },
                    ]}
                    size="sm"
                    surface="elevated"
                    ariaLabel="Filter history by status"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={historyLoading}
                onClick={() => void loadHistoryRuns(historyOffset)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${historyLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {historyLoading ? (
              <div className="py-10 text-center text-xs text-[#8B8275] flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#8B7355]" />
                <span>Loading generation history...</span>
              </div>
            ) : historyRuns.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#3D3830]/15 py-10 text-center text-xs text-[#8B8275]">
                No Working Note generation runs match the current filters.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto rounded-2xl border border-[#3D3830]/10">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#F1ECE3]/80 text-[#3D3830]">
                        <th className="text-left font-medium px-3 py-2.5">Lens &amp; Chart</th>
                        <th className="text-left font-medium px-3 py-2.5">Scope &amp; Model</th>
                        <th className="text-left font-medium px-3 py-2.5">Status</th>
                        <th className="text-right font-medium px-3 py-2.5">Tokens (In/Out)</th>
                        <th className="text-right font-medium px-3 py-2.5">Cost</th>
                        <th className="text-right font-medium px-3 py-2.5">Latency</th>
                        <th className="text-right font-medium px-3 py-2.5">Created</th>
                        <th className="text-right font-medium px-3 py-2.5">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3D3830]/8 bg-[#FAF7F2]">
                      {historyRuns.map((run) => (
                        <tr key={run.id} className="hover:bg-[#F1ECE3]/45 transition-colors">
                          <td className="px-3 py-2.5">
                            <p className="font-medium text-[#3D3830]">
                              {run.lens_name}{' '}
                              <span className="font-mono text-[11px] text-[#8B8275]">
                                v{run.lens_version}
                              </span>
                            </p>
                            <p className="text-[11px] text-[#5C5449] truncate max-w-[230px]">
                              {run.chart_label}
                              {run.target_date_iso ? ` · ${run.target_date_iso}` : ''}
                            </p>
                          </td>
                          <td className="px-3 py-2.5">
                            <p
                              className={`text-[11px] font-medium ${
                                run.scope_classification === 'timing_dependent'
                                  ? 'text-[#B8965A]'
                                  : 'text-[#2D6A4F]'
                              }`}
                            >
                              {scopeLabel(run.scope_classification)}
                            </p>
                            <p className="font-mono text-[11px] text-[#5C5449] truncate max-w-[180px]">
                              {run.model_used || '—'}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-[11px] font-medium">
                            {(() => {
                              const diag = classifyRunDiagnosticDisplay(run);
                              return (
                                <span
                                  className={
                                    diag.tone === 'emerald'
                                      ? 'text-[#2D6A4F]'
                                      : diag.tone === 'amber'
                                        ? 'text-[#B8965A]'
                                        : 'text-[#7A3E36]'
                                  }
                                >
                                  {diag.label}
                                </span>
                              );
                            })()}
                            {run.collection_run_id && (
                              <span className="block text-[10px] font-mono text-[#8B8275]">
                                Collection
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#3D3830]">
                            {formatTokens(run.tokens_in)} / {formatTokens(run.tokens_out)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#3D3830]">
                            {formatCostUsd(run.actual_cost_usd)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#3D3830]">
                            {formatLatencyMs(run.latency_ms)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[11px] text-[#5C5449] whitespace-nowrap">
                            {formatShortDateTime(run.created_at)}
                          </td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleOpenRunDetail(run.id)}
                                className="rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                              >
                                View
                              </button>
                              {run.collection_run_id && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleOpenCollectionDetail(run.collection_run_id!)
                                  }
                                  className="rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                                >
                                  Collection
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between gap-3 text-xs text-[#5C5449]">
                  <span className="font-mono tabular-nums">
                    Showing {historyOffset + 1}–{Math.min(historyOffset + historyRuns.length, historyTotal)}{' '}
                    of {historyTotal} runs
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={historyOffset === 0 || historyLoading}
                      onClick={() => void loadHistoryRuns(Math.max(0, historyOffset - 30))}
                      className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] disabled:opacity-45 cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={historyOffset + historyRuns.length >= historyTotal || historyLoading}
                      onClick={() => void loadHistoryRuns(historyOffset + 30)}
                      className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#3D3830] disabled:opacity-45 cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: UPLOAD / PASTE DIGEST JSON                                  */}
      {/* ================================================================== */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/65">
              <div>
                <h3 className="font-cc-display text-lg font-medium text-[#3D3830]">
                  Upload or Paste Digest JSON
                </h3>
                <p className="text-xs text-[#5C5449]">
                  Accepts a NatalAnalyticalDigest, TimingAnalyticalDigest, or{' '}
                  <code className="font-mono">{'{ natalDigest, timingDigest }'}</code> bundle.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 rounded-lg text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                aria-label="Close JSON modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 overflow-y-auto flex-1">
              <textarea
                rows={14}
                value={uploadedDigestText}
                onChange={(e) => setUploadedDigestText(e.target.value)}
                placeholder='{"natalDigest": { ... }, "timingDigest": { ... }}'
                className="w-full rounded-2xl border border-[#3D3830]/15 bg-[#FAF7F2] p-3 text-xs font-mono text-[#3D3830] focus:outline-none focus:border-[#4A453D]"
              />
              {uploadedDigestError && (
                <p className="text-xs text-[#7A3E36]">{uploadedDigestError}</p>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-[#3D3830]/10 bg-[#FAF7F2]">
              <button
                type="button"
                onClick={() => {
                  setUploadedDigestText('');
                  setUploadedDigestParsed(null);
                  setUploadedDigestError(null);
                }}
                className="rounded-xl border border-[#3D3830]/15 px-3 py-1.5 text-xs font-medium text-[#7A3E36] hover:bg-[#7A3E36]/8 cursor-pointer"
              >
                Clear Payload
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="rounded-xl border border-[#3D3830]/15 px-3 py-1.5 text-xs font-medium text-[#5C5449] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (handleApplyUploadedJson(uploadedDigestText)) {
                      setShowUploadModal(false);
                    }
                  }}
                  className="rounded-xl bg-[#4A453D] hover:bg-[#38342E] text-[#FAF7F2] px-4 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Apply JSON
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: SINGLE RUN DETAIL INSPECTOR                                 */}
      {/* ================================================================== */}
      {(selectedRunDetail || loadingRunDetail) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-4xl rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/65">
              <div className="min-w-0">
                <h3 className="font-cc-display text-xl font-medium text-[#3D3830] truncate">
                  {selectedRunDetail
                    ? `${selectedRunDetail.lens_name} (v${selectedRunDetail.lens_version})`
                    : 'Loading Run Detail...'}
                </h3>
                {selectedRunDetail && (
                  <p className="text-xs text-[#5C5449] font-mono tabular-nums truncate">
                    {selectedRunDetail.chart_label} ·{' '}
                    {classifyRunDiagnosticDisplay(selectedRunDetail).label} ·{' '}
                    {selectedRunDetail.model_used || '—'} ·{' '}
                    {formatShortDateTime(selectedRunDetail.created_at)}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedRunDetail(null)}
                className="p-1.5 rounded-lg text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                aria-label="Close run detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingRunDetail ? (
              <div className="p-12 text-center text-xs text-[#8B8275] flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#8B7355]" />
                <span>Loading persisted run output...</span>
              </div>
            ) : (
              selectedRunDetail &&
              (() => {
                const detailDiag = classifyRunDiagnosticDisplay(selectedRunDetail);
                const detailTelem = detailDiag.telemetry;
                return (
                  <div className="p-5 space-y-4 overflow-y-auto flex-1">
                    <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <p className="text-[11px] text-[#8B8275]">Tokens (In / Out)</p>
                          <p className="font-mono tabular-nums text-[#3D3830]">
                            {formatTokens(selectedRunDetail.tokens_in)} /{' '}
                            {formatTokens(selectedRunDetail.tokens_out)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#8B8275]">Cost (USD)</p>
                          <p className="font-mono tabular-nums text-[#3D3830]">
                            {formatCostUsd(selectedRunDetail.actual_cost_usd)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#8B8275]">Latency</p>
                          <p className="font-mono tabular-nums text-[#3D3830]">
                            {formatLatencyMs(selectedRunDetail.latency_ms)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#8B8275]">Evidence Origin</p>
                          <p className="font-mono text-[#3D3830] truncate">
                            {selectedRunDetail.evidence_origin || '—'}
                          </p>
                        </div>
                      </div>

                      {detailTelem && (
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 border-t border-[#3D3830]/8 pt-2.5">
                          <div>
                            <p className="text-[11px] text-[#8B8275]">Finish Reason</p>
                            <p className="font-mono text-[#3D3830]">
                              {detailTelem.finishReason || '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#8B8275]">Native Finish</p>
                            <p className="font-mono text-[#3D3830]">
                              {detailTelem.nativeFinishReason || '—'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#8B8275]">Reasoning Tokens</p>
                            <p className="font-mono tabular-nums text-[#3D3830]">
                              {formatTokens(detailTelem.reasoningTokens)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#8B8275]">Reasoning Chars</p>
                            <p className="font-mono tabular-nums text-[#3D3830]">
                              {detailTelem.reasoningChars.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-[#8B8275]">Visible Chars</p>
                            <p className="font-mono tabular-nums text-[#3D3830]">
                              {detailTelem.visibleOutputChars.toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="text-[11px] font-mono text-[#8B8275] space-y-0.5 break-all">
                      <p>
                        source_spec_hash: {selectedRunDetail.source_spec_hash || '—'} ·
                        assembled_source_hash: {selectedRunDetail.assembled_source_hash || '—'}
                      </p>
                      <p>
                        assembled_source_bytes: {selectedRunDetail.assembled_source_bytes} ·
                        estimated_input_tokens: {selectedRunDetail.estimated_input_tokens} ·
                        house_frame: {selectedRunDetail.house_frame || '—'}
                      </p>
                    </div>

                    <RunExecutionDiagnosticNotice
                      run={selectedRunDetail}
                      telemetry={detailTelem}
                    />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 rounded-xl bg-[#F1ECE3] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setHistoryRenderMode('rendered')}
                        className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                          historyRenderMode === 'rendered'
                            ? 'bg-[#FDFBF7] text-[#3D3830]'
                            : 'text-[#5C5449]'
                        }`}
                      >
                        Rendered
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryRenderMode('raw')}
                        className={`rounded-lg px-2.5 py-1 font-medium cursor-pointer ${
                          historyRenderMode === 'raw'
                            ? 'bg-[#FDFBF7] text-[#3D3830]'
                            : 'text-[#5C5449]'
                        }`}
                      >
                        Raw Markdown
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowRunPromptSnapshot((v) => !v)}
                        className="rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] cursor-pointer"
                      >
                        {showRunPromptSnapshot ? 'Hide Prompt Snapshot' : 'Show Prompt Snapshot'}
                      </button>
                      {selectedRunDetail.output_markdown && (
                        <button
                          type="button"
                          onClick={() =>
                            void copyToClipboard(
                              `run-${selectedRunDetail.id}`,
                              selectedRunDetail.output_markdown
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1 text-[11px] font-medium text-[#3D3830] cursor-pointer"
                        >
                          <Copy className="h-3 w-3" />
                          <span>
                            {copiedId === `run-${selectedRunDetail.id}` ? 'Copied' : 'Copy Output'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {showRunPromptSnapshot && (
                    <pre className="text-[11px] font-mono text-[#3D3830] bg-[#FAF7F2] border border-[#3D3830]/10 rounded-2xl p-3.5 max-h-64 overflow-auto whitespace-pre-wrap break-words">
                      {JSON.stringify(selectedRunDetail.prompt_snapshot_json, null, 2)}
                    </pre>
                  )}

                  {selectedRunDetail.output_markdown ? (
                    historyRenderMode === 'rendered' ? (
                      <div className={`rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 ${MARKDOWN_PROSE_CLASSES}`}>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {selectedRunDetail.output_markdown}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <pre className="text-xs font-mono text-[#3D3830] bg-[#FAF7F2] border border-[#3D3830]/10 rounded-2xl p-4 overflow-x-auto whitespace-pre-wrap break-words">
                        {selectedRunDetail.output_markdown}
                      </pre>
                    )
                  ) : (
                    <p className="text-xs text-[#8B8275]">No output markdown saved for this run.</p>
                  )}
                </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: COLLECTION RUN INSPECTOR                                    */}
      {/* ================================================================== */}
      {(collectionDrawerData || loadingCollectionDrawer) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2229]/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-4xl rounded-3xl border border-[#3D3830]/15 bg-[#FDFBF7] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#3D3830]/10 bg-[#F1ECE3]/65">
              <div className="min-w-0">
                <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                  Collection Run Inspection
                </h3>
                {collectionDrawerData && (
                  <p className="text-[11px] font-mono text-[#5C5449] truncate">
                    {collectionDrawerData.collectionRunId} ·{' '}
                    {collectionDrawerData.summary.chartLabel || '—'}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCollectionDrawerData(null)}
                className="p-1.5 rounded-lg text-[#5C5449] hover:text-[#3D3830] cursor-pointer"
                aria-label="Close collection detail"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingCollectionDrawer ? (
              <div className="p-12 text-center text-xs text-[#8B8275] flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#8B7355]" />
                <span>Loading collection runs...</span>
              </div>
            ) : (
              collectionDrawerData && (
                <div className="p-5 space-y-4 overflow-y-auto flex-1">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] px-4 py-3 text-xs">
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Completed</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {collectionDrawerData.summary.completedCount} /{' '}
                        {collectionDrawerData.summary.totalRuns}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Tokens In</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {formatTokens(collectionDrawerData.summary.totalTokensIn)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Tokens Out</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {formatTokens(collectionDrawerData.summary.totalTokensOut)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Total Cost</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {formatCostUsd(collectionDrawerData.summary.totalCostUsd)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#8B8275]">Total Latency</p>
                      <p className="font-mono tabular-nums text-[#3D3830]">
                        {formatLatencyMs(collectionDrawerData.summary.totalLatencyMs)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {collectionDrawerData.runs.map((r, idx) => {
                      const diag = classifyRunDiagnosticDisplay(r);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setCollectionDrawerActiveRunId(r.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs cursor-pointer ${
                            collectionDrawerActiveRunId === r.id
                              ? 'border-[#4A453D] bg-[#F1ECE3] text-[#3D3830] font-medium'
                              : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449]'
                          }`}
                        >
                          <span className="font-mono tabular-nums text-[#8B8275]">{idx + 1}.</span>
                          <span>{r.lens_name}</span>
                          <span
                            className={
                              diag.tone === 'emerald'
                                ? 'text-[#2D6A4F]'
                                : diag.tone === 'amber'
                                  ? 'text-[#B8965A]'
                                  : 'text-[#7A3E36]'
                            }
                          >
                            ({diag.label})
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const activeRun =
                      collectionDrawerData.runs.find(
                        (r) => r.id === collectionDrawerActiveRunId
                      ) ?? collectionDrawerData.runs[0];
                    if (!activeRun) return null;
                    const activeTelem = extractRunExecutionTelemetry(activeRun);
                    return (
                      <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FAF7F2] p-4 space-y-3">
                        <div className="text-[11px] font-mono text-[#5C5449] flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2">
                          <div className="space-y-0.5">
                            <p>
                              {activeRun.model_used || '—'} · In: {formatTokens(activeRun.tokens_in)}{' '}
                              · Out: {formatTokens(activeRun.tokens_out)} ·{' '}
                              {formatCostUsd(activeRun.actual_cost_usd)} ·{' '}
                              {formatLatencyMs(activeRun.latency_ms)}
                            </p>
                            {activeTelem && (
                              <p className="text-[#8B8275]">
                                Finish: {activeTelem.finishReason || '—'}
                                {activeTelem.nativeFinishReason
                                  ? ` (${activeTelem.nativeFinishReason})`
                                  : ''}{' '}
                                · Reasoning: {formatTokens(activeTelem.reasoningTokens)} tok (
                                {activeTelem.reasoningChars.toLocaleString()} chars) · Visible:{' '}
                                {activeTelem.visibleOutputChars.toLocaleString()} chars
                              </p>
                            )}
                          </div>
                          {activeRun.output_markdown && (
                            <button
                              type="button"
                              onClick={() =>
                                void copyToClipboard(
                                  `coldrawer-${activeRun.id}`,
                                  activeRun.output_markdown
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2 py-0.5 text-[11px] font-sans font-medium text-[#3D3830] cursor-pointer"
                            >
                              <Copy className="h-3 w-3" />
                              <span>
                                {copiedId === `coldrawer-${activeRun.id}` ? 'Copied' : 'Copy'}
                              </span>
                            </button>
                          )}
                        </div>
                        <RunExecutionDiagnosticNotice run={activeRun} telemetry={activeTelem} />
                        {activeRun.output_markdown ? (
                          <div className={MARKDOWN_PROSE_CLASSES}>
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {activeRun.output_markdown}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <p className="text-xs text-[#8B8275]">No output markdown recorded.</p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )
            )}
          </div>
        </div>
      )}
      {/* ================================================================== */}
      {/* MODAL: BULK ANALYTICAL LENS LIBRARY EXPORT / IMPORT                */}
      {/* ================================================================== */}
      <AnalyticalLensImportExportModal
        isOpen={lensIoModalOpen}
        onClose={() => setLensIoModalOpen(false)}
        authFetch={authFetch}
        lensCount={lenses.length}
        initialFocus={lensIoInitialFocus}
        onImportSuccess={handleLensLibraryImportSuccess}
      />
    </div>
  );
};

export default AdminWorkingNotesManager;
