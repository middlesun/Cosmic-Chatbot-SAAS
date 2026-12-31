/**
 * CosmicCouncil — Portable Chart Intelligence `.md` Export Builder & Privacy Scrubber (Phase 4)
 *
 * Pure Web-standard TypeScript module (ZERO `node:*` imports; Cloudflare Workers safe).
 *
 * Produces:
 *   1. Full Lifetime Portable `.md` (`External AI Starter Instructions` + `§0–§4` via `markdownRenderer.ts` `mode: 'full'`).
 *   2. Future-Date Temporal Refresh `.md` (`External AI Temporal Refresh Header` + compact `§0` link + `§4` `T01–T08`/`K09`).
 *
 * Strict Privacy & Epistemic Safeguards:
 *   - Strips internal DB UUIDs, prompt secrets, bearer/API tokens, JWT-like strings, `ISR` / internal
 *     pipeline telemetry blocks, and any `[H]` AI-generated guesses.
 *   - Redacts exact decimal latitude/longitude coordinates by default (`includeCoordinates: false`),
 *     preserving city/state/country/timezone context. Exact coordinates are included ONLY when
 *     explicitly opted in by the user.
 *   - External AI Starter Instructions are clearly fenced from `[S]`/`[D]`/`[U]` chart facts.
 */

import type { NatalDedupDocument, TemporalDedupDocument } from './dedupTypes';
import { renderHybridMarkdown, renderTemporalHybridMarkdown } from './markdownRenderer';

export const PORTABLE_MD_EXPORT_VERSION = 'portable_md.v2' as const;
export const PORTABLE_MD_PACK_PRICE_USD = 2.5 as const;
export const PORTABLE_MD_PACK_PRICE_CREDITS = 2500 as const;
export const PORTABLE_MD_TEMPORAL_REFRESH_CREDITS = 250 as const;

export const PORTABLE_MD_MIN_YEAR = 1900;
export const PORTABLE_MD_MAX_YEAR = 2100;

export const PORTABLE_MD_TX_TYPE_NATAL_PACK = 'portable_md_pack' as const;
export const PORTABLE_MD_TX_TYPE_TEMPORAL = 'portable_md_temporal' as const;

export function buildNatalPackRefId(profileId: string): string {
  return `portable_md:${profileId}`;
}

export function buildTemporalRefreshRefId(profileId: string, targetDateIso: string): string {
  return `portable_md_temp:${profileId}:${targetDateIso}`;
}

export function buildRefundRefId(txRefId: string): string {
  return `refund:${txRefId}`;
}

/**
 * Strictly validates a calendar date string (`YYYY-MM-DD`) within [1900, 2100].
 */
export function validateTargetDateIso(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    year < PORTABLE_MD_MIN_YEAR ||
    year > PORTABLE_MD_MAX_YEAR ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

export function buildSafeExportFilename(
  profileLabel: string,
  kind: 'full' | 'temporal',
  targetDateIso?: string | null
): string {
  const safeBase =
    profileLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'chart';
  const datePart = targetDateIso && validateTargetDateIso(targetDateIso) ? targetDateIso : 'latest';
  return kind === 'full'
    ? `cosmiccouncil-${safeBase}-portable-chart-${datePart}.md`
    : `cosmiccouncil-${safeBase}-temporal-refresh-${datePart}.md`;
}

export interface PortableMarkdownScrubOptions {
  includeCoordinates: boolean;
  profileId?: string | null;
  profileLabel?: string | null;
}

export interface PortableMarkdownScrubResult {
  markdown: string;
  redactedItemsCount: number;
  bytes: number;
  words: number;
  estimatedTokens: number;
}

const UUID_REGEX =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

const SECRET_PATTERNS: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  // Bearer / JWT tokens
  {
    pattern: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    replacement: 'Bearer [REDACTED]',
  },
  {
    pattern: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
    replacement: '[REDACTED_TOKEN]',
  },
  // Common API keys & secret formats
  {
    pattern: /\b(?:sk|pk|rk|dodo|sb_secret|ghp|AIza)[-_A-Za-z0-9]{12,}\b/g,
    replacement: '[REDACTED_KEY]',
  },
  {
    pattern:
      /(?:OPENROUTER_API_KEY|SUPABASE_SERVICE_ROLE_KEY|DODO_API_KEY|DODO_WEBHOOK_SECRET|FREE_ASTRO_API_KEY|ASTROLOGY_API_KEY|SYSTEM_PROMPT_SECRET)\s*[:=]\s*[^\s\n]+/gi,
    replacement: '[REDACTED_ENV_SECRET]',
  },
];

const INTERNAL_LINE_PATTERNS: ReadonlyArray<RegExp> = [
  // Prompt secret / internal system prompt leakage lines
  /^\s*(?:[-*]\s*)?(?:SYSTEM[_\s]+PROMPT|INTERNAL[_\s]+SYSTEM[_\s]+INSTRUCTIONS?|PRIVATE[_\s]+ADMIN[_\s]+PROMPT)\s*[:=].*$/i,
  // ISR / internal orchestration / pipeline telemetry lines
  /^\s*(?:[-*]\s*)?(?:ISR[_\s]*(?:ID|TRACE|SNAPSHOT|BRIEF)|executionId|lazyV2BridgeInvoked|pipelineTrace|internalPromptLeak)\b.*$/i,
  // Raw AI guess / `[H]` hypothesis lines so zero AI speculation is baked into deterministic exports
  /^\s*(?:[-*]\s*)?\[H\](?:\s|:|\().*$/i,
];

const INTERNAL_BLOCK_PATTERNS: ReadonlyArray<RegExp> = [
  // Strip fenced internal ISR / system prompt / telemetry blocks
  /```(?:isr|system_prompt|internal_trace|pipeline_telemetry)[\s\S]*?```/gi,
  // Strip explicit HTML/comment markers for internal notes
  /<!--\s*(?:INTERNAL|SYSTEM_PROMPT|ISR|SECRET)[\s\S]*?-->/gi,
];

const COORDINATE_PATTERNS: ReadonlyArray<{ pattern: RegExp; replacement: string }> = [
  // Explicit lat/lon labels like `Lat: 23.2557, Lon: 87.8569` or `Latitude: 23.2557° N, Longitude: 87.8569° E`
  {
    pattern:
      /\b(?:lat(?:itude)?)\s*[:=]\s*[-+]?\d{1,3}(?:\.\d+)?(?:\s*°?\s*[NS])?\s*[,;/|]\s*(?:lon(?:g(?:itude)?)?|lng)\s*[:=]\s*[-+]?\d{1,3}(?:\.\d+)?(?:\s*°?\s*[EW])?/gi,
    replacement: '[coordinates omitted for privacy]',
  },
  // Compact tuple like `(23.2557, 87.8569)` or `23.2557°N, 87.8569°E`
  {
    pattern:
      /\b[-+]?\d{1,2}\.\d{2,}\s*°?\s*[NS]?\s*,\s*[-+]?\d{1,3}\.\d{2,}\s*°?\s*[EW]?\b/g,
    replacement: '[coordinates omitted]',
  },
  // Separate labeled lines/segments: `latitude: 23.2557` / `longitude: 87.8569`
  {
    pattern: /\b(?:latitude|longitude)\s*[:=]\s*[-+]?\d{1,3}(?:\.\d+)?(?:\s*°?\s*[NSEW])?/gi,
    replacement: '[coordinate omitted]',
  },
  // JSON-like `"latitude": 23.2557` / `"longitude": 87.8569`
  {
    pattern: /"(?:latitude|longitude|lat|lon|lng)"\s*:\s*[-+]?\d{1,3}(?:\.\d+)?/gi,
    replacement: '"coordinate": "[omitted]"',
  },
];

function utf8ByteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

/**
 * Scrubs internal identifiers, secrets, telemetry, `[H]` AI guesses, and (by default)
 * exact birth coordinates from exported portable `.md` content.
 */
export function scrubPortableMarkdownForExport(
  rawMarkdown: string,
  options: PortableMarkdownScrubOptions
): PortableMarkdownScrubResult {
  let text = String(rawMarkdown || '');
  let redactedItemsCount = 0;

  // 1. Strip internal fenced blocks / comments
  for (const blockPattern of INTERNAL_BLOCK_PATTERNS) {
    text = text.replace(blockPattern, () => {
      redactedItemsCount += 1;
      return '';
    });
  }

  // 2. Strip secret / token / API key strings
  for (const rule of SECRET_PATTERNS) {
    text = text.replace(rule.pattern, () => {
      redactedItemsCount += 1;
      return rule.replacement;
    });
  }

  // 3. Filter out internal telemetry, prompt secrets, and `[H]` AI-generated guesses line by line
  const filteredLines: string[] = [];
  for (const line of text.split('\n')) {
    if (INTERNAL_LINE_PATTERNS.some((p) => p.test(line))) {
      redactedItemsCount += 1;
      continue;
    }
    // Strip inline `[H]` speculation tags without discarding factual chart columns
    const strippedH = line.replace(/\s*\[H\](?=\s|$|[.,;:])/g, () => {
      redactedItemsCount += 1;
      return '';
    });
    filteredLines.push(strippedH);
  }
  text = filteredLines.join('\n');

  // 4. Replace explicit profile UUID first, then any remaining internal DB UUIDs
  const safeRef = options.profileLabel
    ? `chart-ref:${options.profileLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 24) || 'profile'}`
    : 'chart-ref:portable';

  if (options.profileId && options.profileId.trim()) {
    const escaped = options.profileId.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    text = text.replace(new RegExp(escaped, 'gi'), () => {
      redactedItemsCount += 1;
      return safeRef;
    });
  }
  text = text.replace(UUID_REGEX, () => {
    redactedItemsCount += 1;
    return '[internal-id-removed]';
  });

  // 5. Coordinate privacy protection (OFF by default unless explicitly enabled)
  if (!options.includeCoordinates) {
    for (const rule of COORDINATE_PATTERNS) {
      text = text.replace(rule.pattern, () => {
        redactedItemsCount += 1;
        return rule.replacement;
      });
    }
  }

  // Collapse excessive blank lines introduced by block/line stripping
  const normalized = text.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  const bytes = utf8ByteLength(normalized);
  const words = normalized.trim().split(/\s+/).filter(Boolean).length;

  return {
    markdown: normalized,
    redactedItemsCount,
    bytes,
    words,
    estimatedTokens: Math.ceil(bytes / 4),
  };
}

/**
 * Concise External AI Starter Instructions prepended to every Full Portable `.md` export.
 * Explicitly fenced from `[S]`/`[D]`/`[U]` deterministic chart facts below.
 */
export function buildExternalAiStarterHeader(params: {
  profileLabel: string;
  targetDateIso?: string | null;
  includeCoordinates: boolean;
  includesTemporal: boolean;
}): string {
  const dateLine = params.targetDateIso
    ? `Active Temporal Snapshot Date: \`${params.targetDateIso}\``
    : 'Temporal Snapshot: Not attached (Natal-only export)';

  return [
    `> **INSTRUCTIONS FOR EXTERNAL AI ASSISTANTS (ChatGPT · Claude · Gemini · Local LLMs)**`,
    `> *This header is guidance for reading the file below — it is NOT a chart calculation.*`,
    `>`,
    `> You are reading a deterministic **CosmicCouncil Portable AI Chart Pack** (\`${PORTABLE_MD_EXPORT_VERSION}\`) for **${params.profileLabel}**.`,
    `> ${dateLine} | Coordinates Included: **${params.includeCoordinates ? 'Yes (user opted in)' : 'No (redacted for privacy; city/timezone retained)'}**`,
    `>`,
    `> **How to Read Sections \`§0–§4\`:**`,
    `> - **\`§0\` Conventions & Birth Foundation:** Ayanamsa, True/Mean node convention, house frames, and calculation provenance. Never mix conventions silently.`,
    `> - **\`§1\` Chart Bedrock:** Verified planetary placements, dignities, Vargas, Shadbala, Ashtakavarga, houses, KP, and Dashas.`,
    `> - **\`§2\` Structural, Yogas/Doshas & Reconciliations:** Relational links, configuration modifiers, conflict adjudications, and shared interned dictionary (\`L*\`, \`R*\`, \`C*\` — look up each code in \`§2.0\`).`,
    `> - **\`§3\` Domain Deliverability & K10 Verdicts:** Pre-adjudicated 9-domain evidence and non-composite conclusions.`,
    `> - **\`§4\` Temporal Layer (\`T01–T08\` + \`K09\`):** ${params.includesTemporal ? 'Included below for the active target date.' : 'Attach a Temporal Refresh `.md` file to inspect transits/dashas for a specific date.'}`,
    `>`,
    `> **Mandatory Epistemic Rules — Do Not Violate:**`,
    `> 1. **\`I01\` Non-Subtraction:** Keep supportive factors (\`S\` / \`T_S\`) and constraints (\`C\` / \`T_C\`) strictly separate. Never subtract them into a single net score.`,
    `> 2. **\`K10\` Non-Composite Verdicts:** Never invent overall chart/life/relationship/career scalar scores or event probability percentages.`,
    `> 3. **\`Q08\` Birth-Time Sensitivity:** Respect Bucket A (robust) vs B/C/D (sensitive/indeterminate) before making cusp- or divisional-dependent claims.`,
    `> 4. **Rahu/Ketu \`null\` Isolation:** Lunar nodes have \`null\` (never \`0\`) for classical 7-planet Shadbala and Ashtakavarga.`,
    `> 5. **Reliability Tags:** Treat \`[S]\` as established deterministic computation, \`[D]\` as provisional/disputed, and \`[U]\` as unavailable/missing (never guess missing data).`,
    `> 6. **Zero Fatalism & Real-World Safety:** Ground guidance in agency and plain English. Never provide medical, legal, or guaranteed financial claims.`,
    '',
    '---',
    '',
  ].join('\n');
}

function formatAyanamsaConvention(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const vedic = typeof rec.vedic === 'string' && rec.vedic.trim() ? rec.vedic.trim() : null;
    const deg =
      typeof rec.vedicValueDegrees === 'number' && Number.isFinite(rec.vedicValueDegrees)
        ? ` (${rec.vedicValueDegrees.toFixed(6)}°)`
        : '';
    const kp = typeof rec.kp === 'string' && rec.kp.trim() ? rec.kp.trim() : null;
    const kpDeg =
      typeof rec.kpValueDegrees === 'number' && Number.isFinite(rec.kpValueDegrees)
        ? ` (${rec.kpValueDegrees.toFixed(6)}°)`
        : '';
    const parts: string[] = [];
    if (vedic) parts.push(`${vedic}${deg}`);
    if (kp) parts.push(`KP: ${kp}${kpDeg}`);
    if (parts.length > 0) return parts.join(' / ');
  }
  return 'lahiri';
}

function formatNodeConvention(raw: unknown): string {
  if (typeof raw === 'string' && raw.trim()) return raw.trim();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as Record<string, unknown>;
    const parts: string[] = [];
    if (typeof rec.requested === 'string' && rec.requested.trim()) {
      parts.push(`req:${rec.requested.trim()}`);
    }
    if (typeof rec.vedicObserved === 'string' && rec.vedicObserved.trim()) {
      parts.push(`vedic:${rec.vedicObserved.trim()}`);
    }
    if (typeof rec.kpObserved === 'string' && rec.kpObserved.trim()) {
      parts.push(`kp:${rec.kpObserved.trim()}`);
    }
    if (parts.length > 0) return parts.join(' / ');
    if (typeof rec.ephemerisObserved === 'string' && rec.ephemerisObserved.trim()) {
      return rec.ephemerisObserved.trim();
    }
  }
  return 'mean';
}

function formatTemporalEphemerisProvenance(provRaw: unknown): string {
  const prov =
    provRaw && typeof provRaw === 'object' && !Array.isArray(provRaw)
      ? (provRaw as Record<string, unknown>)
      : {};
  const ephemerisProvenance =
    typeof prov.ephemerisProvenance === 'string' && prov.ephemerisProvenance.trim()
      ? prov.ephemerisProvenance.trim()
      : 'unknown';
  const precisionClass =
    typeof prov.precisionClass === 'string' && prov.precisionClass.trim()
      ? prov.precisionClass.trim()
      : 'unknown';
  const providerSource =
    typeof prov.providerSource === 'string' && prov.providerSource.trim()
      ? prov.providerSource.trim()
      : 'unknown';
  const inputLimited = prov.inputLimited === true;

  const isLocalFallback =
    precisionClass === 'simplified_local_fallback' ||
    /local_deterministic|fallback/i.test(providerSource);
  const isDailyCache = !isLocalFallback && /daily_transits|daily/i.test(providerSource);

  const label = isLocalFallback
    ? 'Local deterministic approximate sidereal ephemeris fallback (non-today or uncached date; intraday Muhurta and exact stations input-limited)'
    : isDailyCache
      ? `Cached provider daily_transits ephemeris (${providerSource})`
      : `Provider ephemeris (${providerSource})`;

  return `${label} [provenance=\`${ephemerisProvenance}\`, precision=\`${precisionClass}\`, source=\`${providerSource}\`, inputLimited=\`${inputLimited}\`]`;
}

export function buildExternalAiTemporalRefreshHeader(params: {
  profileLabel: string;
  targetDateIso: string;
  natalCacheIdentityHash: string;
  includeCoordinates: boolean;
  ephemerisProvenanceLabel?: string;
}): string {
  const provLine = params.ephemerisProvenanceLabel
    ? `> Ephemeris Source: ${params.ephemerisProvenanceLabel}`
    : null;
  return [
    `> **INSTRUCTIONS FOR EXTERNAL AI ASSISTANTS — TEMPORAL REFRESH (\`${PORTABLE_MD_EXPORT_VERSION}\`)**`,
    `> *This header is guidance for reading the file below — it is NOT a chart calculation.*`,
    `>`,
    `> This is a **Future-Date / Target-Date Temporal Refresh** for **${params.profileLabel}** targeting **\`${params.targetDateIso}\`**.`,
    `> Paired Natal Hash Link: \`${params.natalCacheIdentityHash}\` | Coordinates Included: **${params.includeCoordinates ? 'Yes' : 'No (redacted for privacy)'}**`,
    ...(provLine ? [provLine] : []),
    `>`,
    `> Pair \`§4\` below with the user's **Lifetime Natal Portable \`.md\`** sharing the same Natal Hash Link. Preserve \`I01\` non-subtraction (\`T_S\` vs \`T_C\`), \`[S]\`/\`[D]\`/\`[U]\` tags, zero fabricated probabilities, and real-world agency.`,
    '',
    '---',
    '',
  ].join('\n');
}

export interface PortableMarkdownAssemblyOutput {
  markdown: string;
  filename: string;
  starterPrompt: string;
  redactedItemsCount: number;
  includesTemporal: boolean;
  targetDateIso: string | null;
  packVersion: typeof PORTABLE_MD_EXPORT_VERSION;
  stats: {
    bytes: number;
    words: number;
    lines: number;
    estimatedTokens: number;
    natalBytes: number;
    temporalBytes: number;
  };
}

export function assemblePortableFullMarkdown(params: {
  natalDedup: NatalDedupDocument;
  temporalDedup?: TemporalDedupDocument | null;
  profileId?: string | null;
  profileLabel: string;
  includeCoordinates?: boolean;
  targetDateIso?: string | null;
}): PortableMarkdownAssemblyOutput {
  const includeCoordinates = Boolean(params.includeCoordinates);
  const rendered = renderHybridMarkdown(params.natalDedup, params.temporalDedup ?? null, {
    mode: 'full',
    profileLabel: params.profileLabel,
  });

  const resolvedTargetDate =
    params.targetDateIso ??
    params.temporalDedup?.epistemicAndNatalReference?.targetDateIso ??
    null;

  const starterHeader = buildExternalAiStarterHeader({
    profileLabel: params.profileLabel,
    targetDateIso: resolvedTargetDate,
    includeCoordinates,
    includesTemporal: rendered.includesTemporal,
  });

  const scrubbed = scrubPortableMarkdownForExport(`${starterHeader}${rendered.markdown}`, {
    includeCoordinates,
    profileId: params.profileId ?? params.natalDedup.epistemicAndConventions.profileId,
    profileLabel: params.profileLabel,
  });

  const lines = scrubbed.markdown.split('\n').length;
  return {
    markdown: scrubbed.markdown,
    filename: buildSafeExportFilename(params.profileLabel, 'full', resolvedTargetDate),
    starterPrompt: starterHeader.trim(),
    redactedItemsCount: scrubbed.redactedItemsCount,
    includesTemporal: rendered.includesTemporal,
    targetDateIso: resolvedTargetDate,
    packVersion: PORTABLE_MD_EXPORT_VERSION,
    stats: {
      bytes: scrubbed.bytes,
      words: scrubbed.words,
      lines,
      estimatedTokens: scrubbed.estimatedTokens,
      natalBytes: rendered.stats.natalBytes,
      temporalBytes: rendered.stats.temporalBytes,
    },
  };
}

export function assemblePortableTemporalRefreshMarkdown(params: {
  natalDedup: Pick<NatalDedupDocument, 'epistemicAndConventions'>;
  temporalDedup: TemporalDedupDocument;
  profileId?: string | null;
  profileLabel: string;
  includeCoordinates?: boolean;
  targetDateIso: string;
}): PortableMarkdownAssemblyOutput {
  const includeCoordinates = Boolean(params.includeCoordinates);
  const epi = params.natalDedup.epistemicAndConventions;
  const bi = epi.birthInstant;
  const locationLine = includeCoordinates
    ? `${bi.city}${bi.state ? `, ${bi.state}` : ''}, ${bi.country} (${bi.latitude.toFixed(4)}, ${bi.longitude.toFixed(4)})`
    : `${bi.city}${bi.state ? `, ${bi.state}` : ''}, ${bi.country} [coordinates omitted for privacy]`;

  const ayanamsaText = formatAyanamsaConvention(epi.conventions?.ayanamsa);
  const nodeConvText = formatNodeConvention(epi.conventions?.nodeConvention);
  const ephemerisProvenanceText = formatTemporalEphemerisProvenance(
    params.temporalDedup.epistemicAndNatalReference?.provenanceAndEphemeris
  );

  const sec0Link = [
    '## §0 Profile Link & Calculation Convention Anchor',
    `- **Profile:** ${params.profileLabel} | **Birth Date:** \`${bi.birthDate}\` | **Birth Time:** \`${bi.birthTime}\` (${bi.birthTimePrecision})`,
    `- **Location:** ${locationLine} | **Timezone:** \`${bi.ianaTimezone}\` (UTC${bi.historicalUtcOffsetHours >= 0 ? '+' : ''}${bi.historicalUtcOffsetHours})`,
    `- **Natal Hash Link:** \`${epi.natalCacheIdentityHash}\` | **Bundle Version:** \`${epi.engineBundleVersion}\``,
    `- **Conventions:** Ayanamsa \`${ayanamsaText}\` | Node \`${nodeConvText}\``,
    `- **Ephemeris Provenance (${params.targetDateIso}):** ${ephemerisProvenanceText}`,
    '',
  ].join('\n');

  const renderedTemporal = renderTemporalHybridMarkdown(params.temporalDedup, {
    mode: 'full',
    profileLabel: params.profileLabel,
  });

  const starterHeader = buildExternalAiTemporalRefreshHeader({
    profileLabel: params.profileLabel,
    targetDateIso: params.targetDateIso,
    natalCacheIdentityHash: epi.natalCacheIdentityHash,
    includeCoordinates,
    ephemerisProvenanceLabel: ephemerisProvenanceText,
  });

  const scrubbed = scrubPortableMarkdownForExport(
    `${starterHeader}${sec0Link}\n${renderedTemporal.markdown}`,
    {
      includeCoordinates,
      profileId: params.profileId ?? epi.profileId,
      profileLabel: params.profileLabel,
    }
  );

  const lines = scrubbed.markdown.split('\n').length;
  return {
    markdown: scrubbed.markdown,
    filename: buildSafeExportFilename(params.profileLabel, 'temporal', params.targetDateIso),
    starterPrompt: starterHeader.trim(),
    redactedItemsCount: scrubbed.redactedItemsCount,
    includesTemporal: true,
    targetDateIso: params.targetDateIso,
    packVersion: PORTABLE_MD_EXPORT_VERSION,
    stats: {
      bytes: scrubbed.bytes,
      words: scrubbed.words,
      lines,
      estimatedTokens: scrubbed.estimatedTokens,
      natalBytes: 0,
      temporalBytes: scrubbed.bytes,
    },
  };
}
