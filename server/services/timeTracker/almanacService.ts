/**
 * Time Tracker — Personalised AI Astrological Almanac Service (Checkpoint 3)
 *
 * Pure TypeScript / Web-standard module (ZERO `node:*` imports; Cloudflare Workers safe).
 * Generates Daily, Weekly, and Monthly Almanac readings + Intent Lens guidance grounded
 * strictly in deterministic Time Tracker data, K09/T01–T08 windows, sanitized `life_context_json`,
 * and optional bounded Digest/Working Notes slices.
 *
 * Enforces:
 * - Deterministic content-addressed cache (memory LRU + optional Supabase cache table)
 * - Atomic credit deduction BEFORE generation + automatic atomic refund on ANY failure
 * - Zero credits charged on cache hits
 * - Grounded citation verification & non-fatalistic / non-predictive guardrails
 */

import type {
  IntentLensCatalogItem,
  IntentLensId,
  K08KernelDomainId,
  TimeTrackerAlmanacHorizon,
  TimeTrackerAlmanacReading,
  TimeTrackerAlmanacResponse,
  TimeTrackerAlmanacWindowHighlight,
  TimeTrackerDashboardResponse,
  TimeTrackerDeepInspectResponse,
  TimeTrackerDigestSlice,
  TimeTrackerHorizonId,
  TimeTrackerHorizonResponse,
  TimeTrackerLocationContext,
} from '../../../lib/timeTrackerTypes';
import { logger } from '../../lib/logger';
import { getSupabaseAdmin } from '../../lib/supabaseAdmin';
import {
  mergeUserAndProfileContextForPrompt,
  sanitizeLifeContext,
  type LifeContextData,
} from '../lifeContextGuard';
import { getUserLivingContextState } from '../memoryArchivist';
import { createOpenRouterCompletion, safeExtractJson } from '../openrouter';
import { getResolvedOpenRouterRuntime } from '../platformSettings';
import {
  resolveProfileDigestAndWorkingNotes,
  type CustomDigestProviderFn,
} from './digestAdapter';
import {
  buildTimeTrackerDashboardPayload,
  buildTimeTrackerHorizonPayload,
  inspectTimeTrackerWindow,
  type ProfileCoreResolutionResult,
} from './horizonProjectionService';
import { resolveIntentLens, resolveTargetK08DomainForLens } from './intentLensesCatalog';
import { shiftLocalDateIso } from './intradayAstronomy';

export const ALMANAC_DEFAULT_CREDIT_COST = 15;
const MAX_ALMANAC_MEMORY_CACHE = 160;
const MONTH_FULL_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;
const WEEKDAY_FULL_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export class AlmanacInsufficientCreditsError extends Error {
  readonly requiredCredits: number;
  readonly availableCredits?: number;
  constructor(message: string, requiredCredits: number, availableCredits?: number) {
    super(message);
    this.name = 'AlmanacInsufficientCreditsError';
    this.requiredCredits = requiredCredits;
    this.availableCredits = availableCredits;
  }
}

export class AlmanacLlmUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AlmanacLlmUnavailableError';
  }
}

export class AlmanacSafetyValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AlmanacSafetyValidationError';
  }
}

export type AlmanacCompletionRunner = (params: {
  model: string;
  system: string;
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}) => Promise<{ text: string }>;

export interface AlmanacRuntimeResolverResult {
  apiKey: string | null;
  consultationModel: string;
  utilityModel: string;
  stageModels?: {
    response_synthesis?: string | null;
  };
}

interface AlmanacCacheEntry {
  reading: TimeTrackerAlmanacReading;
  storedAtMs: number;
}

const almanacMemoryCache = new Map<string, AlmanacCacheEntry>();

export function clearTimeTrackerAlmanacMemoryCache(): number {
  const size = almanacMemoryCache.size;
  almanacMemoryCache.clear();
  return size;
}

function setBoundedAlmanacCache(key: string, value: AlmanacCacheEntry): void {
  if (almanacMemoryCache.has(key)) {
    almanacMemoryCache.delete(key);
  }
  almanacMemoryCache.set(key, value);
  while (almanacMemoryCache.size > MAX_ALMANAC_MEMORY_CACHE) {
    const oldest = almanacMemoryCache.keys().next().value;
    if (oldest === undefined) break;
    almanacMemoryCache.delete(oldest);
  }
}

async function sha256Hex(input: string): Promise<string> {
  try {
    if (globalThis.crypto?.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (c << 3) | (c >>> 5);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function computeAlmanacPeriodInfo(
  horizonKind: TimeTrackerAlmanacHorizon,
  focusedDateIso: string
): { periodKey: string; periodLabel: string; targetHorizonForProjection: TimeTrackerHorizonId } {
  const [yStr, mStr, dStr] = focusedDateIso.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const monthName = MONTH_FULL_NAMES[month - 1] || mStr;

  if (horizonKind === 'daily') {
    const weekday = WEEKDAY_FULL_NAMES[utcDate.getUTCDay()] || '';
    return {
      periodKey: focusedDateIso,
      periodLabel: `${weekday}, ${day} ${monthName} ${year}`,
      targetHorizonForProjection: 'intraday',
    };
  }

  if (horizonKind === 'weekly') {
    const dow = utcDate.getUTCDay(); // 0=Sun..6=Sat
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const weekStartIso = shiftLocalDateIso(focusedDateIso, mondayOffset);
    const weekEndIso = shiftLocalDateIso(weekStartIso, 6);
    const [, sm, sd] = weekStartIso.split('-').map(Number);
    const [ey, em, ed] = weekEndIso.split('-').map(Number);
    const startMonth = MONTH_FULL_NAMES[sm - 1] || String(sm);
    const endMonth = MONTH_FULL_NAMES[em - 1] || String(em);
    const label =
      sm === em
        ? `Week of ${sd}–${ed} ${endMonth} ${ey}`
        : `Week of ${sd} ${startMonth} – ${ed} ${endMonth} ${ey}`;
    return {
      periodKey: `${weekStartIso}..${weekEndIso}`,
      periodLabel: label,
      targetHorizonForProjection: 'week',
    };
  }

  return {
    periodKey: `${yStr}-${mStr}`,
    periodLabel: `${monthName} ${year}`,
    targetHorizonForProjection: 'month',
  };
}

export function buildCompactLifeContextSummary(lifeCtx: LifeContextData): {
  summaryText: string;
  hasPersonalContext: boolean;
  canonicalHashInput: string;
} {
  const parts: string[] = [];
  if (lifeCtx.relationship_status) {
    parts.push(`Relationship status: ${lifeCtx.relationship_status.replace(/_/g, ' ')}`);
  }
  if (lifeCtx.career_mode) {
    const roleBit = lifeCtx.career_role ? ` (${lifeCtx.career_role})` : '';
    parts.push(`Career context: ${lifeCtx.career_mode.replace(/_/g, ' ')}${roleBit}`);
  } else if (lifeCtx.career_role) {
    parts.push(`Role: ${lifeCtx.career_role}`);
  }
  if (lifeCtx.workplace_context) {
    parts.push(`Work setting: ${lifeCtx.workplace_context}`);
  }
  if (lifeCtx.location_status) {
    parts.push(`Residence context: ${lifeCtx.location_status.replace(/_/g, ' ')}`);
  }
  if (lifeCtx.has_children) {
    parts.push('Family: has children');
  }
  if (Array.isArray(lifeCtx.core_stress_areas) && lifeCtx.core_stress_areas.length > 0) {
    parts.push(`Current focus/pressure themes: ${lifeCtx.core_stress_areas.slice(0, 3).join('; ')}`);
  }
  if (Array.isArray(lifeCtx.past_anchors) && lifeCtx.past_anchors.length > 0) {
    const anchors = lifeCtx.past_anchors
      .slice(-4)
      .map((a) => `${a.year}:${a.tag}`)
      .join(', ');
    parts.push(`Verified life anchors: ${anchors}`);
  }
  if (lifeCtx.birth_time_accuracy && lifeCtx.birth_time_accuracy !== 'hospital_exact') {
    parts.push(`Birth-time precision note: ${lifeCtx.birth_time_accuracy.replace(/_/g, ' ')}`);
  }

  const summaryText =
    parts.length > 0
      ? parts.join('\n')
      : 'No personal life_context_json notes set; keep guidance universally grounded in the chart and selected Intent Lens.';

  // Stable canonical representation omitting volatile `updated_at` timestamps
  const canonicalPayload = {
    relationship_status: lifeCtx.relationship_status ?? null,
    career_mode: lifeCtx.career_mode ?? null,
    career_role: lifeCtx.career_role ?? null,
    workplace_context: lifeCtx.workplace_context ?? null,
    location_status: lifeCtx.location_status ?? null,
    has_children: lifeCtx.has_children ?? null,
    core_stress_areas: lifeCtx.core_stress_areas ?? [],
    past_anchors: (lifeCtx.past_anchors ?? []).map((a) => `${a.year}:${a.tag}`),
    birth_time_accuracy: lifeCtx.birth_time_accuracy ?? null,
  };

  return {
    summaryText,
    hasPersonalContext: parts.length > 0,
    canonicalHashInput: JSON.stringify(canonicalPayload),
  };
}

export interface BuiltAlmanacPromptPayload {
  system: string;
  user: string;
  allowedRefs: string[];
  periodKey: string;
  periodLabel: string;
  sourceAttribution: string[];
}

export function buildTimeTrackerAlmanacPrompt(params: {
  horizonKind: TimeTrackerAlmanacHorizon;
  periodKey: string;
  periodLabel: string;
  dashboard: TimeTrackerDashboardResponse;
  horizonData: TimeTrackerHorizonResponse;
  deepInspect: TimeTrackerDeepInspectResponse;
  intentLens: IntentLensCatalogItem;
  lifeContextSummary: string;
  hasPersonalContext: boolean;
  digest: TimeTrackerDigestSlice;
}): BuiltAlmanacPromptPayload {
  const {
    horizonKind,
    periodKey,
    periodLabel,
    dashboard,
    horizonData,
    deepInspect,
    intentLens,
    lifeContextSummary,
    hasPersonalContext,
    digest,
  } = params;

  // Gather strictly grounded allowed entity references
  const allowedRefSet = new Set<string>();
  const addRef = (r: string | null | undefined) => {
    if (typeof r !== 'string') return;
    const clean = r.trim();
    if (clean) allowedRefSet.add(clean);
  };

  for (const r of deepInspect.t08Adjudication.entityRefs) addRef(r);
  for (const cw of deepInspect.t07Windows.candidateWindows) {
    addRef(cw.windowId);
    for (const sr of cw.supportingMechanismRefs) addRef(sr);
    for (const rr of cw.residualConstraintRefs) addRef(rr);
  }
  for (const bp of deepInspect.t07Windows.blockedPathways) {
    for (const mr of bp.missingOrFailedMandatoryRefs) addRef(mr);
  }
  addRef(`dasha:MD:${dashboard.activeDasha.md}`);
  addRef(`dasha:AD:${dashboard.activeDasha.ad}`);
  addRef(`dasha:PD:${dashboard.activeDasha.pd}`);
  addRef(`domain:${intentLens.primaryK08DomainId}`);
  addRef(`panchang:nakshatra:${dashboard.intradayBundle.panchang.moonNakshatra}`);

  const allowedRefs = Array.from(allowedRefSet).slice(0, 40);

  const system = `You are CosmicCouncil's Personal Astrological Almanac writer, authoring calm, grounded "Modern Observatory Journal" timing counsel.

VOICE, AGENCY & EPISTEMIC RULES (MANDATORY):
1. You are AI software synthesizing deterministic Vedic Jyotish calculations — never claim human lived experience or personal intuition.
2. Pair authentic Jyotish timing anchors (Mahadasha, Antardasha, Gochar, Hora, Rahu Kaal, Abhijit Muhurta, Nakshatra) with calm, plain-English practical wisdom.
3. ZERO fear-mongering, ZERO fatalism, ZERO curse/dosha panic, ZERO medical diagnoses, ZERO legal judgments, ZERO guaranteed financial promises, and ZERO expensive gemstone/ritual upsells.
4. NEVER invent event probability percentages (no "80% chance" or "90% likely") and NEVER invent collapsed single scalar "overall luck/life scores".
5. Keep Supportive factors and Constraining/Watchful factors strictly distinct — never flatten caution into fake optimism or vice versa.
6. Practical Precedence Law: Urgent real-world safety, medical care, legal deadlines, and essential responsibilities ALWAYS override astrological timing windows.
7. GROUNDING RULE: Cite ONLY references from ALLOWED_ENTITY_REFS provided in the user prompt. Do not fabricate chart placements, transits, or dates not given in the verified context.

Return strictly valid JSON with this exact schema:
{
  "headline": "Concise calm title (max 12 words)",
  "overview": "2-4 sentences grounded in active Dasha, solar/lunar rhythm or transit flow, and period balance.",
  "activeLensGuidance": "2-3 sentences tailored specifically to the active Intent Lens and Desh-Kaal-Patra life context.",
  "practicalGuidance": ["3 to 4 crisp, actionable, everyday steps grounded in timing and real-world agency"],
  "supportiveWindows": [
    {
      "label": "Short title",
      "timingWindow": "Exact date/time window from context",
      "guidance": "1-2 calm sentences explaining why this supports constructive action",
      "citedRefs": ["exact ref from ALLOWED_ENTITY_REFS"]
    }
  ],
  "watchfulWindows": [
    {
      "label": "Short caution title",
      "timingWindow": "Exact date/time window from context",
      "guidance": "1-2 calm, non-fatalistic sentences explaining friction or pace care",
      "citedRefs": ["exact ref from ALLOWED_ENTITY_REFS"]
    }
  ],
  "citedRefs": ["3 to 8 refs chosen strictly from ALLOWED_ENTITY_REFS"]
}`;

  const activeDashaStr = [
    `MD ${dashboard.activeDasha.md} (${dashboard.activeDasha.mdRange})`,
    `AD ${dashboard.activeDasha.ad} (${dashboard.activeDasha.adRange})`,
    `PD ${dashboard.activeDasha.pd} (${dashboard.activeDasha.pdRange})`,
    dashboard.activeDasha.sd ? `SD ${dashboard.activeDasha.sd} (${dashboard.activeDasha.sdRange})` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const relevantDomainsText = intentLens.relevantDomains
    .map((domId) => {
      const ev = dashboard.domainEvaluations[domId];
      if (!ev) return null;
      return `- ${ev.label}: State=${ev.state} | Support=${ev.supportBand} | Constraint=${ev.constraintBand} | ${ev.plainSummary}`;
    })
    .filter(Boolean)
    .slice(0, 4)
    .join('\n');

  let horizonSpecificSlice = '';
  if (horizonKind === 'daily') {
    const { solar, vedicDay, panchang, kalas, horas } = dashboard.intradayBundle;
    const keyHoras = horas
      .slice(0, 6)
      .map((h) => `${h.startLocalTime}-${h.endLocalTime} ${h.lord} (${h.plainTheme})`)
      .join('; ');
    const kalaSummary = kalas
      .map((k) => `${k.label}: ${k.startLocalTime}-${k.endLocalTime} [${k.category}]`)
      .join('; ');
    const momentHighlights = horizonData.dataset.moments
      .filter((_, i) => i % Math.max(1, Math.floor(horizonData.dataset.moments.length / 4)) === 0)
      .slice(0, 4)
      .map(
        (m) =>
          `${m.localTimeLabel}: Support=${m.supportBand}, Constraint=${m.constraintBand}, Hora=${m.activeHora || '-'}, Note=${m.plainHeadline}`
      )
      .join('\n');

    horizonSpecificSlice = `DAILY SOLAR & INTRADAY CONTEXT (${periodLabel}):
Location: ${dashboard.location.label} (${dashboard.location.ianaTimezone})
Sunrise: ${solar.sunriseLocalTime || 'n/a'} | Sunset: ${solar.sunsetLocalTime || 'n/a'} | Vedic Vara: ${vedicDay.sanskritVara} (${vedicDay.dayRuler})${vedicDay.isPreSunrise ? ' [Pre-sunrise Vedic day still active]' : ''}
Panchang: Moon in ${panchang.moonSign}, ${panchang.moonNakshatra} Pada ${panchang.moonPada}, ${panchang.paksha} ${panchang.tithiName}
Kalas: ${kalaSummary || 'none'}
Sample Horas: ${keyHoras || 'none'}
Intraday Rhythm Checkpoints:
${momentHighlights}`;
  } else if (horizonKind === 'weekly') {
    const weekLines = dashboard.weekStrip
      .map(
        (d) =>
          `- ${d.dateLocalIso} (${d.dayShort}): Moon ${d.moonSign}/${d.moonNakshatra} | Support=${d.supportBand} | Constraint=${d.constraintBand}${d.catalystHint ? ` | Catalyst: ${d.catalystHint}` : ''}`
      )
      .join('\n');
    const catalysts = horizonData.dataset.catalysts
      .slice(0, 6)
      .map((c) => `- ${c.localLabel} [${c.polarity}]: ${c.label} — ${c.detail}`)
      .join('\n');
    horizonSpecificSlice = `WEEKLY 7-DAY CONTEXT (${periodLabel}):
${weekLines}
Key Weekly Catalysts:
${catalysts || 'No major spikes this week; steady flow.'}`;
  } else {
    const slowTracks = horizonData.dataset.transitRibbons
      .filter((t) => t.speedClass === 'slow')
      .map(
        (t) =>
          `- ${t.planet}: ${t.segments.map((s) => `${s.sign} H${s.houseFromLagna}${s.isRetrograde ? ' (R)' : ''}${s.savBindus !== null ? ` SAV ${s.savBindus}` : ''}`).join(' -> ')}`
      )
      .join('\n');
    const catalysts = horizonData.dataset.catalysts
      .slice(0, 8)
      .map((c) => `- ${c.localLabel} [${c.polarity}]: ${c.label} — ${c.detail}`)
      .join('\n');
    horizonSpecificSlice = `MONTHLY CONTEXT (${periodLabel}):
Slow Planet Transit Positions:
${slowTracks || 'None listed'}
Monthly Timing Shifts & Catalysts:
${catalysts || 'Steady slow-planet cadence.'}`;
  }

  const candidateWindowsStr = deepInspect.t07Windows.candidateWindows
    .slice(0, 3)
    .map(
      (cw) =>
        `- ${cw.windowId}: ${cw.pathwayLabel} (${cw.startUtcIso.slice(0, 10)} to ${cw.endUtcExclusiveIso.slice(0, 10)}, ${cw.qualificationStatus})`
    )
    .join('\n');

  const blockedStr = deepInspect.t07Windows.blockedPathways
    .slice(0, 2)
    .map((b) => `- ${b.pathwayLabel}: ${b.blockingReason}`)
    .join('\n');

  const digestBlock =
    digest.status === 'available'
      ? `PRE-COMPUTED DIGEST & WORKING NOTES (EXCERPTS ONLY):
Natal Highlights: ${digest.natalHighlights.join(' | ') || 'none'}
Timing Highlights: ${digest.timingHighlights.join(' | ') || 'none'}
Working Notes: ${
          digest.workingNotesExcerpts
            .map((n) => `[${n.title}] ${n.summary}`)
            .join(' | ') || 'none'
        }`
      : 'PRE-COMPUTED DIGEST STATUS: Unavailable — grounded strictly in live deterministic K09/T01–T08 and intraday telemetry.';

  const user = `PROFILE & TIMING HEADER:
Profile: ${dashboard.meta.profileName} | ${dashboard.meta.lagnaSign || 'Unknown'} Lagna | ${dashboard.meta.moonSign || 'Unknown'} Moon (${dashboard.meta.moonNakshatra || 'Unknown'})
Horizon: ${horizonKind.toUpperCase()} (${periodLabel})
Active Vimshottari Stack: ${activeDashaStr}

INTENT LENS & DOMAIN GROUNDING:
Selected Intent Lens: ${intentLens.label} (${intentLens.id}) — ${intentLens.plainFocus}
Primary K08 Domain: ${intentLens.primaryK08DomainId} | T07 Mode: ${intentLens.t07PrimaryMode}
Practical Precedence Rule: ${intentLens.practicalGuardrails.note}
Relevant Domain Channels:
${relevantDomainsText || 'General life synthesis'}

T05–T08 DETERMINISTIC KERNEL CONVERGENCE:
Natal Baseline: ${deepInspect.t05Domain.natalBaselineStatus} | Salience: ${deepInspect.t05Domain.salienceBand} | Resilience: ${deepInspect.t05Domain.resilienceClass}
Support Summary: ${deepInspect.t05Domain.supportSummary}
Constraint Summary: ${deepInspect.t05Domain.constraintSummary}
T06 Convergence Verdict: ${deepInspect.t06Convergence.verdict} (Independent confirmation: ${deepInspect.t06Convergence.independentConfirmationAchieved})
T08 Conclusion Class: ${deepInspect.t08Adjudication.conclusionClass} (Precision ceiling: ${deepInspect.t08Adjudication.precisionCeiling})
Candidate Windows:
${candidateWindowsStr || 'None highlighted in horizon'}
Watchful / Blocked Pathways:
${blockedStr || 'None blocked'}

${horizonSpecificSlice}

DESH-KAAL-PATRA (LIFE CONTEXT):
${lifeContextSummary}

${digestBlock}

ALLOWED_ENTITY_REFS (cite strictly from this list):
${JSON.stringify(allowedRefs)}`;

  const sourceAttribution = [
    'Grounded in your chart & current transits',
    `Lens: ${intentLens.label}`,
    hasPersonalContext ? 'Tailored with your Life Context' : null,
    digest.status === 'available' ? 'Enriched with Working Notes' : null,
  ].filter((x): x is string => Boolean(x));

  return {
    system,
    user,
    allowedRefs,
    periodKey,
    periodLabel,
    sourceAttribution,
  };
}

const UNSAFE_OUTPUT_PATTERNS = [
  /\b\d{1,3}\s*%\s*(?:chance|probability|likelihood|certainty|odds)\b/i,
  /\b(?:probability|chance)\s+(?:is|of)\s+\d{1,3}\s*%/i,
  /\b(?:buy|purchase|wear)\s+(?:a|an|this)?\s*(?:red coral|blue sapphire|yellow sapphire|emerald|ruby|diamond|pearl|hessonite|cat'?s eye|gemstone|rudraksha|yantra)\b/i,
  /\b(?:inevitable death|fatal doom|cursed chart|kal sarp doom|guaranteed profit|guaranteed wealth|diagnose(?:d)? with)\b/i,
];

function cleanProseField(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function assertSafeProse(text: string, label: string): void {
  for (const pattern of UNSAFE_OUTPUT_PATTERNS) {
    if (pattern.test(text)) {
      throw new AlmanacSafetyValidationError(
        `Generated Almanac ${label} violated safety/epistemic guardrails.`
      );
    }
  }
}

export function validateAndNormalizeAlmanacOutput(params: {
  rawText: string;
  allowedRefs: string[];
  horizonKind: TimeTrackerAlmanacHorizon;
  periodKey: string;
  periodLabel: string;
  intentLens: IntentLensCatalogItem;
  digestStatus: TimeTrackerDigestSlice['status'];
  sourceAttribution: string[];
  lifeContextApplied: boolean;
  modelUsed: string;
  cacheKey: string;
  creditCharged: number;
}): TimeTrackerAlmanacReading {
  const parsed = safeExtractJson<Record<string, unknown>>(params.rawText, {});
  const headline = cleanProseField(parsed.headline, 140);
  const overview = cleanProseField(parsed.overview, 1100);
  const activeLensGuidance = cleanProseField(parsed.activeLensGuidance, 850);

  if (!headline || !overview || overview.length < 24) {
    throw new AlmanacSafetyValidationError(
      'Almanac model response was incomplete or invalid JSON.'
    );
  }

  assertSafeProse(headline, 'headline');
  assertSafeProse(overview, 'overview');
  if (activeLensGuidance) assertSafeProse(activeLensGuidance, 'activeLensGuidance');

  const allowedMap = new Map<string, string>();
  for (const r of params.allowedRefs) {
    allowedMap.set(r.toLowerCase(), r);
  }

  const normalizeRefs = (rawList: unknown): string[] => {
    if (!Array.isArray(rawList)) return [];
    const out: string[] = [];
    for (const item of rawList) {
      if (typeof item !== 'string') continue;
      const canonical = allowedMap.get(item.trim().toLowerCase());
      if (canonical && !out.includes(canonical)) {
        out.push(canonical);
      }
    }
    return out.slice(0, 8);
  };

  const normalizeWindows = (
    rawList: unknown,
    polarity: 'support' | 'constraint'
  ): TimeTrackerAlmanacWindowHighlight[] => {
    if (!Array.isArray(rawList)) return [];
    const out: TimeTrackerAlmanacWindowHighlight[] = [];
    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const label = cleanProseField(rec.label, 80);
      const timingWindow = cleanProseField(rec.timingWindow, 80) || params.periodLabel;
      const guidance = cleanProseField(rec.guidance, 340);
      if (!label || !guidance) continue;
      assertSafeProse(`${label} ${guidance}`, `${polarity}Window`);
      const citedRefs = normalizeRefs(rec.citedRefs);
      out.push({
        label,
        timingWindow,
        polarity,
        guidance,
        citedRefs:
          citedRefs.length > 0 ? citedRefs : params.allowedRefs.slice(0, 2),
      });
      if (out.length >= 3) break;
    }
    return out;
  };

  const practicalGuidance = Array.isArray(parsed.practicalGuidance)
    ? parsed.practicalGuidance
        .map((g) => cleanProseField(g, 240))
        .filter((g) => {
          if (!g) return false;
          assertSafeProse(g, 'practicalGuidance');
          return true;
        })
        .slice(0, 4)
    : [];

  let citedRefs = normalizeRefs(parsed.citedRefs);
  if (citedRefs.length === 0) {
    citedRefs = params.allowedRefs.slice(0, 4);
  }

  return {
    horizonKind: params.horizonKind,
    periodKey: params.periodKey,
    periodLabel: params.periodLabel,
    intentLensId: params.intentLens.id,
    intentLensLabel: params.intentLens.label,
    headline,
    overview,
    activeLensGuidance:
      activeLensGuidance ||
      `Focus this ${params.horizonKind} horizon through ${params.intentLens.label}: ${params.intentLens.plainFocus}`,
    practicalGuidance:
      practicalGuidance.length > 0
        ? practicalGuidance
        : [
            'Align focused effort with supportive periods and defer non-urgent commitments during watchful windows.',
            params.intentLens.practicalGuardrails.note,
          ],
    supportiveWindows: normalizeWindows(parsed.supportiveWindows, 'support'),
    watchfulWindows: normalizeWindows(parsed.watchfulWindows, 'constraint'),
    citedRefs,
    practicalPrecedenceNote: params.intentLens.practicalGuardrails.note,
    aiDisclosure:
      'Generated by CosmicCouncil AI software without human lived experience. Deterministic Vedic chart calculations are authoritative and empirically unvalidated.',
    digestStatus: params.digestStatus,
    sourceAttribution: params.sourceAttribution,
    lifeContextApplied: params.lifeContextApplied,
    modelUsed: params.modelUsed,
    generatedAtIso: new Date().toISOString(),
    cacheKey: params.cacheKey,
    cacheHit: false,
    creditCharged: params.creditCharged,
    epistemicMeta: {
      compositeAuthorized: false,
      canonicalEventProbability: null,
      empiricalStatus: 'not_validated',
      noFearMongeringApplied: true,
    },
  };
}

function isMissingCacheTableErr(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '');
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    /profile_almanac_cache|does not exist|schema cache/i.test(msg)
  );
}

export async function generateTimeTrackerAlmanac(params: {
  resolution: ProfileCoreResolutionResult;
  userId: string;
  isAdmin?: boolean;
  location: TimeTrackerLocationContext;
  horizonKind: TimeTrackerAlmanacHorizon;
  focusedDateIso: string;
  intentLensId?: IntentLensId;
  forceRefresh?: boolean;
  creditCost?: number;
  profileLifeContextRaw?: unknown;
  skipUserLivingContextFetch?: boolean;
  supabaseClient?: unknown;
  runtimeResolver?: () => Promise<AlmanacRuntimeResolverResult>;
  completionRunner?: AlmanacCompletionRunner;
  customDigestProvider?: CustomDigestProviderFn;
}): Promise<TimeTrackerAlmanacResponse> {
  const startedMs = Date.now();
  const { resolution, userId, location, horizonKind, focusedDateIso } = params;
  if (resolution.status !== 'ok' || !resolution.profileMeta) {
    throw new Error('Cannot generate Almanac without resolved profile core.');
  }

  const profileId = resolution.profileMeta.id;
  const intentLens = resolveIntentLens(params.intentLensId);
  const targetK08DomainId: K08KernelDomainId = resolveTargetK08DomainForLens(intentLens.id);
  const periodInfo = computeAlmanacPeriodInfo(horizonKind, focusedDateIso);

  // 1. Resolve OpenRouter model configuration
  const runtime = params.runtimeResolver
    ? await params.runtimeResolver()
    : await getResolvedOpenRouterRuntime();
  const selectedModel =
    runtime.stageModels?.response_synthesis ||
    runtime.consultationModel ||
    runtime.utilityModel ||
    'deepseek/deepseek-chat-v3-0324';

  // 2. Load sanitized Desh-Kaal-Patra (`life_context_json` + optional user living context)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (params.supabaseClient as any) || getSupabaseAdmin();
  let profileLifeCtx = params.profileLifeContextRaw;
  if (profileLifeCtx === undefined && db) {
    try {
      const lcRes = await db
        .from('profiles')
        .select('life_context_json')
        .eq('id', profileId)
        .eq('user_id', userId)
        .maybeSingle();
      if (!lcRes?.error && lcRes?.data) {
        profileLifeCtx = lcRes.data.life_context_json;
      }
    } catch {
      profileLifeCtx = null;
    }
  }

  let mergedLifeContext: LifeContextData;
  if (!params.skipUserLivingContextFetch && !params.supabaseClient) {
    const livingState = await getUserLivingContextState(userId).catch(() => null);
    mergedLifeContext = livingState
      ? mergeUserAndProfileContextForPrompt({
          userLivingContext: livingState.livingContext,
          userDeepProfile: livingState.deepProfile,
          profileLifeContext: profileLifeCtx,
          allowCrossCompanionMemory: livingState.preferences.allow_cross_companion_memory !== false,
        }).life_context_json
      : sanitizeLifeContext(profileLifeCtx).sanitized;
  } else {
    mergedLifeContext = sanitizeLifeContext(profileLifeCtx).sanitized;
  }

  const lifeCtxSummary = buildCompactLifeContextSummary(mergedLifeContext);
  const lifeContextHash = await sha256Hex(lifeCtxSummary.canonicalHashInput);

  // 3. Load optional bounded Digest & Working Notes slice
  const digest = await resolveProfileDigestAndWorkingNotes({
    profileId,
    userId,
    domainId: targetK08DomainId,
    intentLensId: intentLens.id,
    supabaseClient: db,
    customDigestProvider: params.customDigestProvider,
  });

  // 4. Compute deterministic content-addressed cache key
  const locSignature = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)},${location.ianaTimezone}`;
  const cacheKey = await sha256Hex(
    JSON.stringify({
      v: 'almanac_v1',
      profileId,
      natalCacheIdentityHash:
        resolution.core?.natalCacheIdentityHash || resolution.profileMeta.updated_at || 'v2',
      periodKey: periodInfo.periodKey,
      horizonKind,
      intentLensId: intentLens.id,
      lifeContextHash,
      digestHash: digest.digestHash,
      locSignature,
      model: selectedModel,
    })
  );

  const memKey = `${userId}:${cacheKey}`;

  // 5. Cache Lookup (Memory first, then optional Supabase profile_almanac_cache)
  if (!params.forceRefresh) {
    const memHit = almanacMemoryCache.get(memKey);
    if (memHit) {
      const dashboard = await buildTimeTrackerDashboardPayload({
        resolution,
        location,
        focusedDateIso,
      });
      return {
        meta: dashboard.meta,
        location,
        reading: {
          ...memHit.reading,
          cacheHit: true,
          creditCharged: 0,
        },
        timingMs: { wallMs: Math.max(1, Date.now() - startedMs) },
      };
    }

    if (db) {
      try {
        const cacheRes = await db
          .from('profile_almanac_cache')
          .select('reading_json')
          .eq('user_id', userId)
          .eq('profile_id', profileId)
          .eq('cache_key', cacheKey)
          .maybeSingle();

        if (!cacheRes?.error && cacheRes?.data?.reading_json) {
          const cachedReading = cacheRes.data.reading_json as TimeTrackerAlmanacReading;
          setBoundedAlmanacCache(memKey, { reading: cachedReading, storedAtMs: Date.now() });
          const dashboard = await buildTimeTrackerDashboardPayload({
            resolution,
            location,
            focusedDateIso,
          });
          return {
            meta: dashboard.meta,
            location,
            reading: {
              ...cachedReading,
              cacheHit: true,
              creditCharged: 0,
            },
            timingMs: { wallMs: Math.max(1, Date.now() - startedMs) },
          };
        }
      } catch {
        // Non-fatal if migration 042 has not been applied yet
      }
    }
  }

  // 6. Gather bounded deterministic Time Tracker context (zero raw chart dumps)
  const [dashboard, horizonData, deepInspect] = await Promise.all([
    buildTimeTrackerDashboardPayload({ resolution, location, focusedDateIso }),
    buildTimeTrackerHorizonPayload({
      resolution,
      location,
      horizon: periodInfo.targetHorizonForProjection,
      focusedDateIso,
    }),
    inspectTimeTrackerWindow({
      resolution,
      location,
      targetDateIso: focusedDateIso,
      domainId: targetK08DomainId,
      intentLensId: intentLens.id,
    }),
  ]);

  const promptSpec = buildTimeTrackerAlmanacPrompt({
    horizonKind,
    periodKey: periodInfo.periodKey,
    periodLabel: periodInfo.periodLabel,
    dashboard,
    horizonData,
    deepInspect,
    intentLens,
    lifeContextSummary: lifeCtxSummary.summaryText,
    hasPersonalContext: lifeCtxSummary.hasPersonalContext,
    digest,
  });

  if (!params.completionRunner && !runtime.apiKey) {
    throw new AlmanacLlmUnavailableError(
      'OpenRouter API key is not configured for Almanac synthesis.'
    );
  }

  // 7. Atomic credit deduction BEFORE calling LLM (never deduct for admins if cost=0; refund on failure)
  const creditCost =
    typeof params.creditCost === 'number' && params.creditCost >= 0
      ? params.creditCost
      : ALMANAC_DEFAULT_CREDIT_COST;
  const chargeCredits = params.isAdmin ? 0 : creditCost;
  const txReferenceId = `tt_almanac:${cacheKey.slice(0, 24)}`;
  let didDeductCredits = false;

  if (chargeCredits > 0 && db) {
    const { error: deductErr } = await db.rpc('deduct_user_credits', {
      p_user_id: userId,
      p_amount: chargeCredits,
      p_tx_type: 'chat_usage',
      p_reference_id: txReferenceId,
      p_description: `Time Tracker ${horizonKind} Almanac (${periodInfo.periodKey}) · ${intentLens.label}`,
    });

    if (deductErr) {
      throw new AlmanacInsufficientCreditsError(
        deductErr.message || 'Insufficient credits to generate personalised Almanac.',
        chargeCredits
      );
    }
    didDeductCredits = true;
  }

  const refundIfCharged = async (reason: string) => {
    if (!didDeductCredits || chargeCredits <= 0 || !db) return;
    try {
      await db.rpc('grant_user_credits', {
        p_user_id: userId,
        p_amount: chargeCredits,
        p_tx_type: 'refund',
        p_reference_id: `refund:${txReferenceId}`,
        p_description: `Refund: Time Tracker Almanac failed (${reason.slice(0, 80)})`,
      });
    } catch (refundErr) {
      logger.error('[time-tracker-almanac] Failed to refund credits after LLM failure', {
        userId,
        profileId,
        txReferenceId,
        error: refundErr,
      });
    }
  };

  // 8. Invoke LLM & validate strictly, refunding atomically on any failure
  let reading: TimeTrackerAlmanacReading;
  try {
    const completion = params.completionRunner
      ? await params.completionRunner({
          model: selectedModel,
          system: promptSpec.system,
          messages: [{ role: 'user', content: promptSpec.user }],
          temperature: 0.35,
          maxTokens: 1100,
          jsonMode: true,
        })
      : await createOpenRouterCompletion({
          model: selectedModel,
          system: promptSpec.system,
          messages: [{ role: 'user', content: promptSpec.user }],
          temperature: 0.35,
          maxTokens: 1100,
          jsonMode: true,
        });

    reading = validateAndNormalizeAlmanacOutput({
      rawText: completion.text,
      allowedRefs: promptSpec.allowedRefs,
      horizonKind,
      periodKey: periodInfo.periodKey,
      periodLabel: periodInfo.periodLabel,
      intentLens,
      digestStatus: digest.status,
      sourceAttribution: promptSpec.sourceAttribution,
      lifeContextApplied: lifeCtxSummary.hasPersonalContext,
      modelUsed: selectedModel,
      cacheKey,
      creditCharged: chargeCredits,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Almanac synthesis failed';
    await refundIfCharged(msg);
    throw err;
  }

  // 9. Persist in bounded memory cache & optional Supabase cache table
  setBoundedAlmanacCache(memKey, { reading, storedAtMs: Date.now() });

  if (db) {
    try {
      const { error: upsertErr } = await db
        .from('profile_almanac_cache')
        .upsert(
          {
            user_id: userId,
            profile_id: profileId,
            cache_key: cacheKey,
            horizon_kind: horizonKind,
            period_key: periodInfo.periodKey,
            intent_lens_id: intentLens.id,
            model_used: selectedModel,
            reading_json: reading,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,profile_id,cache_key' }
        );
      if (upsertErr && !isMissingCacheTableErr(upsertErr)) {
        logger.warn('[time-tracker-almanac] Non-fatal cache upsert error', { error: upsertErr });
      }
    } catch {
      // Non-fatal pre-migration
    }
  }

  return {
    meta: dashboard.meta,
    location,
    reading,
    timingMs: { wallMs: Math.max(1, Date.now() - startedMs) },
  };
}
