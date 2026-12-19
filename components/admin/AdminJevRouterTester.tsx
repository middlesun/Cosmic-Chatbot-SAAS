import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';

interface HistoryTurnInput {
  role: 'user' | 'assistant';
  content: string;
}

interface JevRoutingPayload {
  source: string;
  jevAttempted: boolean;
  model: string | null;
  endpoint: string;
  catalogueVersion: string;
  eligibleSlugs: string[];
  eligibleCatalogue: Array<{ slug: string; label: string; routingDescription: string }>;
  rawResponse: unknown;
  rawClassifiedSlugs: string[];
  selectedSpecialistSlugs: string[];
  excludedByLimitSlugs: string[];
  intent: string;
  legacyIntent: string;
  fluency: string;
  nativeConfidence: {
    primarySpecialist: number | null;
    secondarySpecialist: number | null;
    intent: number | null;
    fluency: number | null;
  } | null;
  latencyMs: number;
  routingCallsCount: number;
  estimatedCostUsd: number | null;
  costBasis: 'reported' | 'unavailable';
  fallbackUsed: boolean;
  fallbackReason: string | null;
  error: string | null;
  historyTurnsCount: number;
  questionLength: number;
  maxSpecialistsApplied: number;
}

interface TestJevApiResponse {
  testedAt: string;
  usingOverrides: boolean;
  maxSpecialists: number;
  timeoutMs: number;
  historyTurnsCount: number;
  catalogueVersion: string | null;
  eligibleCatalogue: Array<{ slug: string; label: string; routingDescription: string }>;
  results: Array<{ question: string; routing: JevRoutingPayload }>;
  note?: string;
}

interface AdaptiveCiReadinessResponse {
  vedicExecutionMode: string;
  readiness: {
    readyForGeneralConsultations: boolean;
    masterPrompt: { slug: string | null; status: string; charCount: number; message: string };
    generalCartridge: { slug: string | null; status: string; charCount: number; message: string };
    outputFormat: { slug: string | null; status: string; charCount: number; source?: string; message: string };
    eligibleSpecialistCount: number;
    counts: {
      totalSpecialists: number;
      eligibleForRouting: number;
      draft: number;
      disabled: number;
      missing: number;
    };
    warnings: string[];
  };
}

export interface AdaptiveCiCartridgeOverrideInput {
  slug: string;
  label: string;
  routingDescription: string;
  mandatory: boolean;
  enabled: boolean;
  published: boolean;
  order: number;
}

interface AdminJevRouterTesterProps {
  getAccessToken: () => Promise<string | null>;
  cartridgeOverrides?: AdaptiveCiCartridgeOverrideInput[];
  maxSpecialistsDefault?: number;
  timeoutMsDefault?: number;
  guideSlug?: string;
}

const AdminJevRouterTester: React.FC<AdminJevRouterTesterProps> = ({
  getAccessToken,
  cartridgeOverrides,
  maxSpecialistsDefault,
  timeoutMsDefault,
  guideSlug,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [question, setQuestion] = useState('');
  const [batchText, setBatchText] = useState('');
  const [historyTurns, setHistoryTurns] = useState<HistoryTurnInput[]>([]);
  const [maxSpecialists, setMaxSpecialists] = useState<string>(
    String(maxSpecialistsDefault ?? 2)
  );
  const [timeoutMs, setTimeoutMs] = useState<string>(String(timeoutMsDefault ?? 2500));
  const [useUnsavedCatalogue, setUseUnsavedCatalogue] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [readinessLoading, setReadinessLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<TestJevApiResponse | null>(null);
  const [readiness, setReadiness] = useState<AdaptiveCiReadinessResponse | null>(null);
  const [openRawIdx, setOpenRawIdx] = useState<number | null>(null);

  const handleCheckReadiness = async () => {
    setReadinessLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Admin session token unavailable.');
      const query = guideSlug ? `?guideSlug=${encodeURIComponent(guideSlug)}` : '';
      const res = await fetch(`/api/admin/adaptive-ci/readiness${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as AdaptiveCiReadinessResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReadiness(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check readiness.');
    } finally {
      setReadinessLoading(false);
    }
  };

  const handleRunTest = async () => {
    setLoading(true);
    setError(null);
    setOpenRawIdx(null);
    try {
      const questions =
        mode === 'batch'
          ? batchText
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean)
              .slice(0, 10)
          : question.trim()
          ? [question.trim()]
          : [];
      if (questions.length === 0) {
        setError('Enter at least one question to test Jev routing.');
        setLoading(false);
        return;
      }

      const token = await getAccessToken();
      if (!token) throw new Error('Admin session token unavailable.');
      const res = await fetch('/api/admin/adaptive-ci/test-jev', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          questions,
          historyTurns: historyTurns.filter((t) => t.content.trim().length > 0),
          maxSpecialists: Math.max(0, Math.min(6, Number(maxSpecialists) || 2)),
          timeoutMs: Math.max(500, Math.min(10000, Number(timeoutMs) || 2500)),
          ...(useUnsavedCatalogue && cartridgeOverrides && cartridgeOverrides.length > 0
            ? { cartridgeOverrides, skipDbBodyCheck: true }
            : {}),
        }),
      });
      const data = (await res.json()) as TestJevApiResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to test Jev router.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-[#8B8275]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#8B8275]" />
          )}
          <Layers className="h-4 w-4 text-[#B8965A]" />
          <div>
            <p className="text-xs font-semibold text-[#3D3830]">
              Adaptive CI — Test Jev Router &amp; Readiness
            </p>
            <p className="text-[11px] text-[#8B8275]">
              Test single or batch questions with optional conversation history. Runs routing only (0 consultation credits).
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleCheckReadiness}
          disabled={readinessLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${readinessLoading ? 'animate-spin' : ''}`} />
          <span>Check Readiness</span>
        </button>
      </div>

      {cartridgeOverrides && cartridgeOverrides.length > 0 && expanded && (
        <label className="flex items-center gap-2 rounded-lg border border-[#B8965A]/30 bg-[#B8965A]/8 px-3 py-1.5 text-[11px] text-[#3D3830] cursor-pointer">
          <input
            type="checkbox"
            checked={useUnsavedCatalogue}
            onChange={(e) => setUseUnsavedCatalogue(e.target.checked)}
            className="accent-[#4A453D]"
          />
          <span>
            Test against current <strong>unsaved catalogue editor</strong> values ({cartridgeOverrides.length} entries; skips DB body check during preview)
          </span>
        </label>
      )}

      {readiness && (
        <div className="rounded-lg border border-[#3D3830]/10 bg-[#FDFBF7] p-3 space-y-2 text-[11px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[#3D3830]">
              General Consultation Readiness:{' '}
              {readiness.readiness.readyForGeneralConsultations ? (
                <span className="text-[#2D6A4F]">Ready</span>
              ) : (
                <span className="text-[#7A3E36]">Missing Mandatory Assets</span>
              )}
            </span>
            <span className="text-[#8B8275]">
              Specialists: {readiness.readiness.counts.eligibleForRouting} eligible ·{' '}
              {readiness.readiness.counts.draft} draft ·{' '}
              {readiness.readiness.counts.disabled} disabled ·{' '}
              {readiness.readiness.counts.missing} missing
            </span>
          </div>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {[
              { title: 'Master Prompt', data: readiness.readiness.masterPrompt },
              { title: 'General Cartridge', data: readiness.readiness.generalCartridge },
              { title: 'Output Format', data: readiness.readiness.outputFormat },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-md border border-[#3D3830]/10 bg-[#FAF7F2] px-2.5 py-1.5 flex items-start gap-1.5"
              >
                {item.data.status === 'ready' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2D6A4F] mt-0.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#7A3E36] mt-0.5" />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-[#3D3830] truncate">{item.title}</p>
                  <p className="text-[#8B8275] truncate">
                    {item.data.slug || 'Not set'} · {item.data.status}
                    {item.data.charCount > 0 ? ` (${item.data.charCount} chars)` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>
          {readiness.readiness.warnings.length > 0 && (
            <ul className="list-disc pl-4 space-y-0.5 text-[#7A3E36]">
              {readiness.readiness.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {expanded && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[#3D3830]/15 bg-[#F1ECE3] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  mode === 'single' ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs' : 'text-[#8B8275]'
                }`}
              >
                Single Question
              </button>
              <button
                type="button"
                onClick={() => setMode('batch')}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  mode === 'batch' ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs' : 'text-[#8B8275]'
                }`}
              >
                Batch (up to 10)
              </button>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#5C5449]">
              <label className="flex items-center gap-1">
                <span>Max specialists</span>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={maxSpecialists}
                  onChange={(e) => setMaxSpecialists(e.target.value)}
                  className="w-12 rounded-md border border-[#3D3830]/15 bg-[#FDFBF7] px-1.5 py-1 text-center text-[#3D3830]"
                />
              </label>
              <label className="flex items-center gap-1">
                <span>Timeout ms</span>
                <input
                  type="number"
                  min={500}
                  max={10000}
                  step={250}
                  value={timeoutMs}
                  onChange={(e) => setTimeoutMs(e.target.value)}
                  className="w-20 rounded-md border border-[#3D3830]/15 bg-[#FDFBF7] px-1.5 py-1 text-center text-[#3D3830]"
                />
              </label>
            </div>
          </div>

          {mode === 'single' ? (
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Would moving abroad improve my professional prospects and financial position?"
              className="w-full rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275]/70"
            />
          ) : (
            <textarea
              rows={5}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder={'One question per line (max 10):\nWhat are my prospects of marriage?\nWhy has it taken so long?\nCompare job vs business for me'}
              className="w-full rounded-lg border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] placeholder:text-[#8B8275]/70"
            />
          )}

          {/* Optional Conversation History */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#5C5449]">
                Optional prior conversation turns ({historyTurns.length}/6)
              </span>
              {historyTurns.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setHistoryTurns((prev) => [
                      ...prev,
                      { role: prev.length % 2 === 0 ? 'user' : 'assistant', content: '' },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#3D3830] hover:underline cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  Add turn
                </button>
              )}
            </div>
            {historyTurns.map((turn, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setHistoryTurns((prev) =>
                      prev.map((t, i) =>
                        i === idx ? { ...t, role: t.role === 'user' ? 'assistant' : 'user' } : t
                      )
                    )
                  }
                  className="w-20 shrink-0 rounded-md border border-[#3D3830]/15 bg-[#F1ECE3] px-2 py-1 text-[10px] font-medium uppercase text-[#3D3830] cursor-pointer"
                >
                  {turn.role}
                </button>
                <input
                  type="text"
                  value={turn.content}
                  onChange={(e) =>
                    setHistoryTurns((prev) =>
                      prev.map((t, i) => (i === idx ? { ...t, content: e.target.value } : t))
                    )
                  }
                  placeholder="Prior message text..."
                  className="flex-1 rounded-md border border-[#3D3830]/15 bg-[#FDFBF7] px-2.5 py-1 text-[11px] text-[#3D3830]"
                />
                <button
                  type="button"
                  onClick={() => setHistoryTurns((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-[#8B8275] hover:text-[#7A3E36] cursor-pointer"
                  aria-label="Remove turn"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRunTest}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4A453D] px-3.5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{loading ? 'Testing Jev…' : 'Test Jev Router'}</span>
            </button>
          </div>

          {error && (
            <div className="rounded-lg border border-[#7A3E36]/25 bg-[#7A3E36]/5 px-3 py-2 text-xs text-[#7A3E36]">
              {error}
            </div>
          )}

          {response && (
            <div className="space-y-3 rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] p-3 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3830]/10 pb-2">
                <span className="font-semibold text-[#3D3830]">
                  Catalogue: {response.catalogueVersion || 'none'} ·{' '}
                  {response.eligibleCatalogue.length} eligible specialist(s)
                </span>
                <span className="text-[#8B8275]">
                  max_specialists={response.maxSpecialists} · timeout={response.timeoutMs}ms
                </span>
              </div>

              {response.eligibleCatalogue.length === 0 ? (
                <p className="text-[#7A3E36]">
                  No specialist cartridges are currently published, enabled, and non-empty in DB.
                  Jev will not be invoked until at least one specialist is ready.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {response.eligibleCatalogue.map((item) => (
                    <span
                      key={item.slug}
                      title={item.routingDescription}
                      className="rounded-md border border-[#3D3830]/12 bg-[#FAF7F2] px-2 py-0.5 text-[10px] text-[#5C5449]"
                    >
                      {item.slug}
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-2.5">
                {response.results.map((item, idx) => {
                  const r = item.routing;
                  return (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#3D3830]/10 bg-[#FAF7F2] p-2.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="font-medium text-[#3D3830]">&ldquo;{item.question}&rdquo;</p>
                        <div className="flex items-center gap-2 text-[10px] text-[#8B8275]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {r.latencyMs}ms
                          </span>
                          <span>source={r.source}</span>
                          <span>calls={r.routingCallsCount}</span>
                          <span>
                            cost=
                            {r.estimatedCostUsd !== null
                              ? `$${r.estimatedCostUsd.toFixed(6)} (${r.costBasis})`
                              : 'unavailable'}
                          </span>
                        </div>
                      </div>

                      <div className="grid gap-1.5 sm:grid-cols-2">
                        <div>
                          <span className="text-[#8B8275]">Raw classified: </span>
                          <span className="font-medium text-[#3D3830]">
                            {r.rawClassifiedSlugs.length > 0
                              ? r.rawClassifiedSlugs.join(', ')
                              : 'none'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8B8275]">Resolved selection: </span>
                          <span className="font-medium text-[#2D6A4F]">
                            General
                            {r.selectedSpecialistSlugs.length > 0
                              ? ` + ${r.selectedSpecialistSlugs.join(' + ')}`
                              : ' only'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8B8275]">Intent / Fluency: </span>
                          <span className="font-medium text-[#3D3830]">
                            {r.intent} · {r.fluency}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#8B8275]">Excluded by limit: </span>
                          <span className="font-medium text-[#7A3E36]">
                            {r.excludedByLimitSlugs.length > 0
                              ? r.excludedByLimitSlugs.join(', ')
                              : 'none'}
                          </span>
                        </div>
                      </div>

                      {r.nativeConfidence && (
                        <p className="text-[10px] text-[#5C5449]">
                          Native confidence: primary={r.nativeConfidence.primarySpecialist ?? 'n/a'} ·
                          secondary={r.nativeConfidence.secondarySpecialist ?? 'n/a'} ·
                          intent={r.nativeConfidence.intent ?? 'n/a'} ·
                          fluency={r.nativeConfidence.fluency ?? 'n/a'}
                        </p>
                      )}

                      {r.fallbackUsed && (
                        <p className="text-[10px] text-[#7A3E36]">
                          Fallback: {r.fallbackReason}
                          {r.error ? ` (${r.error})` : ''}
                        </p>
                      )}

                      {r.rawResponse !== null && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setOpenRawIdx((prev) => (prev === idx ? null : idx))}
                            className="text-[10px] font-medium text-[#5C5449] underline underline-offset-2 cursor-pointer"
                          >
                            {openRawIdx === idx ? 'Hide raw JSON response' : 'Show raw JSON response'}
                          </button>
                          {openRawIdx === idx && (
                            <pre className="mt-1.5 max-h-48 overflow-auto rounded-md border border-[#3D3830]/10 bg-[#FDFBF7] p-2 text-[10px] text-[#3D3830]">
                              {JSON.stringify(r.rawResponse, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminJevRouterTester;
