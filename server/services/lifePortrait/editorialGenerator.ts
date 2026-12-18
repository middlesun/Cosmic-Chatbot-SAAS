/**
 * CosmicCouncil Life Portrait — Progressive Editorial Generator & Gate-1 Verifier
 *
 * ZERO `node:*` imports. Pure TypeScript compatible with Express & Cloudflare Workers.
 * - Generates every mapped section in a domain (overview + all foundational + all pattern
 *   topics) in resumable micro-batches with zero fixed article/token/word limits.
 * - Verifies every generated section through `verifyLifePortraitSectionGate1`
 *   (fact_index URI grounding, D1 sign/house consistency, zero fabricated scalar
 *   scores/probabilities, and strict I01 Support vs Constraint separation).
 * - Persists a single canonical markdown + structured JSON ledger per section read
 *   identically by both Explore Mode and Report Mode.
 */

import type {
  LifePortraitAdminConfig,
  LifePortraitArticle,
  LifePortraitBodySection,
  LifePortraitCardSummary,
  LifePortraitDiscoveryBlueprint,
  LifePortraitDomainKey,
  LifePortraitDomainMeta,
  LifePortraitEditionStatus,
  LifePortraitPlanetAnchor,
} from '../../../lib/lifePortraitTypes';
import { SIGNS } from '../jyotishMath';
import type { NatalTruthDossierLayerA } from '../natalDossierDeterministic';
import {
  createOpenRouterCompletion,
  getConsultationModelAsync,
  safeExtractJson,
} from '../openrouter';
import { LIFE_PORTRAIT_DOMAINS } from './discoveryBlueprint';
import {
  buildSectionEvidencePacket,
  type LifePortraitChartEvidenceBundle,
  type LifePortraitSectionEvidencePacket,
} from './evidenceAssembler';
import type {
  LifePortraitRepositoryAdapter,
  LifePortraitSectionRow,
  LifePortraitTopicRow,
} from './repository';

export interface ParsedLifePortraitLlmSection {
  openingDropCapLead?: string;
  bodySections?: Array<{
    heading?: string;
    paragraphs?: string[];
    pullQuote?: string;
  }>;
  supportPoints?: string[];
  constraintPoints?: string[];
  practicalSynthesis?: string;
  citedFactRefs?: string[];
  technicalPlacements?: string[];
  technicalDivisionalContext?: string[];
  technicalKpSignals?: string[];
}

export interface Gate1SectionVerificationResult {
  passed: boolean;
  verifiedFactRefs: string[];
  rejectedFactRefs: string[];
  violations: string[];
  sanitized: {
    openingDropCapLead: string;
    bodySections: LifePortraitBodySection[];
    supportPoints: string[];
    constraintPoints: string[];
    practicalSynthesis: string;
    technicalPlacements: string[];
    technicalDivisionalContext: string[];
    technicalKpSignals: string[];
  };
}

export type CompleteLlmFn = (params: {
  model?: string;
  system?: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}) => Promise<{ text: string; modelUsed?: string }>;

const CANONICAL_PLANETS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const;

const PLANET_REGEX_PART = CANONICAL_PLANETS.join('|');
const SIGN_REGEX_PART = SIGNS.join('|');
const NO_OTHER_PLANET_GAP = `(?:(?!\\b(?:${PLANET_REGEX_PART})\\b)[^.\\n;,]){0,24}`;

const SIGN_PLACE_REGEX = new RegExp(
  `\\b(${PLANET_REGEX_PART})\\b${NO_OTHER_PLANET_GAP}\\b(?:in|placed in|sits in|occupies|occupying|posited in)\\s+(?:the\\s+sign\\s+of\\s+|sign\\s+)?(${SIGN_REGEX_PART})\\b`,
  'gi'
);
const HOUSE_PLACE_REGEX = new RegExp(
  `\\b(${PLANET_REGEX_PART})\\b${NO_OTHER_PLANET_GAP}\\b(?:in|placed in|sits in|occupies|occupying|posited in)\\s+(?:the\\s+)?(?:house\\s+|H)(\\d{1,2})\\b|\\b(${PLANET_REGEX_PART})\\b${NO_OTHER_PLANET_GAP}\\b(?:in|placed in|sits in|occupies|occupying|posited in)\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)\\s+house\\b`,
  'gi'
);

const PROBABILITY_FABRICATION_REGEX =
  /\b\d{1,3}(?:\.\d+)?\s*%\s*(?:chance|probability|likelihood|odds|certainty)\b/gi;
const SCALAR_COMPOSITE_FABRICATION_REGEX =
  /\b(?:overall|life|relationship|career|wealth|compatibility|chart)\s+score\s*(?:of|:)?\s*\d{1,3}(?:\s*\/\s*\d{2,3}|\s*out\s*of\s*\d{2,3})?/gi;

function splitD1TestableClauses(text: string): string[] {
  return text
    .split(/[.;\n]+|(?:\b(?:while|whereas|although|though)\b)/i)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s.length > 0 &&
        !/\b(?:d9|d10|d2|navamsha|navamsa|dashamsha|hora|chalit|varga|gochar|transit)\b/i.test(s)
    );
}

function isNegatedBeforeIndex(clause: string, index: number): boolean {
  const prefix = clause.slice(Math.max(0, index - 28), index).toLowerCase();
  return /\b(?:not|no|never|without|free\s+of|free\s+from|avoid(?:s|ed|ing)?|non|lack(?:s|ing)?|absent)\s*$/.test(
    prefix
  );
}

function stripProhibitedClaims(text: string): { cleaned: string; flagged: string[] } {
  const flagged: string[] = [];
  let cleaned = text.replace(PROBABILITY_FABRICATION_REGEX, (m) => {
    flagged.push(`Stripped fabricated probability claim "${m}"`);
    return 'meaningful potential';
  });
  cleaned = cleaned.replace(SCALAR_COMPOSITE_FABRICATION_REGEX, (m) => {
    flagged.push(`Stripped fabricated scalar composite score "${m}"`);
    return 'balanced chart pattern';
  });
  return { cleaned: cleaned.trim(), flagged };
}

/**
 * Gate-1 verification for Life Portrait prose sections:
 * - Verifies `citedFactRefs` against `layerA.fact_index`
 * - Audits D1 planet-in-sign and planet-in-house statements against `layerA.planetary_facts`
 * - Enforces anti-probability and anti-scalar-score invariants
 * - Keeps `supportPoints` and `constraintPoints` non-collapsed (I01)
 */
export function verifyLifePortraitSectionGate1(
  parsed: ParsedLifePortraitLlmSection,
  card: Pick<LifePortraitCardSummary, 'summaryHook' | 'factRefs'>,
  layerA: NatalTruthDossierLayerA
): Gate1SectionVerificationResult {
  const violations: string[] = [];
  const factIndex = layerA.fact_index || {};
  const pMap = new Map(
    (layerA.planetary_facts || []).map((pf) => [pf.planet.toLowerCase(), pf])
  );

  // 1. Verify citedFactRefs against fact_index
  const rawCited = Array.isArray(parsed.citedFactRefs) ? parsed.citedFactRefs : card.factRefs;
  const verifiedSet = new Set<string>();
  const rejectedFactRefs: string[] = [];

  for (const ref of rawCited) {
    if (typeof ref !== 'string' || !ref.trim()) continue;
    const cleanRef = ref.trim();
    if (cleanRef in factIndex) {
      verifiedSet.add(cleanRef);
    } else {
      rejectedFactRefs.push(cleanRef);
    }
  }
  if (verifiedSet.size === 0) {
    for (const fallbackRef of card.factRefs) {
      if (fallbackRef in factIndex) verifiedSet.add(fallbackRef);
    }
  }

  // 2. Clean prose & check D1 sign/house consistency
  const leadRes = stripProhibitedClaims(
    typeof parsed.openingDropCapLead === 'string' && parsed.openingDropCapLead.trim()
      ? parsed.openingDropCapLead
      : card.summaryHook
  );
  violations.push(...leadRes.flagged);

  const bodySections: LifePortraitBodySection[] = [];
  if (Array.isArray(parsed.bodySections)) {
    for (const sec of parsed.bodySections) {
      if (!sec || typeof sec !== 'object') continue;
      const heading =
        typeof sec.heading === 'string' && sec.heading.trim()
          ? stripProhibitedClaims(sec.heading).cleaned
          : undefined;
      const paragraphs: string[] = [];
      if (Array.isArray(sec.paragraphs)) {
        for (const p of sec.paragraphs) {
          if (typeof p !== 'string' || !p.trim()) continue;
          const res = stripProhibitedClaims(p);
          violations.push(...res.flagged);
          if (res.cleaned) paragraphs.push(res.cleaned);
        }
      }
      const pullQuoteRaw =
        typeof sec.pullQuote === 'string' && sec.pullQuote.trim()
          ? stripProhibitedClaims(sec.pullQuote)
          : null;
      if (pullQuoteRaw) violations.push(...pullQuoteRaw.flagged);
      if (paragraphs.length > 0) {
        bodySections.push({
          ...(heading ? { heading } : {}),
          paragraphs,
          ...(pullQuoteRaw?.cleaned ? { pullQuote: pullQuoteRaw.cleaned } : {}),
        });
      }
    }
  }
  if (bodySections.length === 0) {
    bodySections.push({ paragraphs: [leadRes.cleaned] });
  }

  const supportPoints = (Array.isArray(parsed.supportPoints) ? parsed.supportPoints : [])
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .map((s) => {
      const r = stripProhibitedClaims(s);
      violations.push(...r.flagged);
      return r.cleaned;
    });

  const constraintPoints = (Array.isArray(parsed.constraintPoints) ? parsed.constraintPoints : [])
    .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    .map((s) => {
      const r = stripProhibitedClaims(s);
      violations.push(...r.flagged);
      return r.cleaned;
    });

  const synthRes = stripProhibitedClaims(
    typeof parsed.practicalSynthesis === 'string' && parsed.practicalSynthesis.trim()
      ? parsed.practicalSynthesis
      : card.summaryHook
  );
  violations.push(...synthRes.flagged);

  // D1 placement consistency audit across prose
  const allProseText = [
    leadRes.cleaned,
    ...bodySections.flatMap((s) => [s.heading || '', ...s.paragraphs, s.pullQuote || '']),
    ...supportPoints,
    ...constraintPoints,
    synthRes.cleaned,
  ].join('\n');

  const d1Clauses = splitD1TestableClauses(allProseText);
  const d1Contradictions: string[] = [];

  for (const clause of d1Clauses) {
    SIGN_PLACE_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = SIGN_PLACE_REGEX.exec(clause)) !== null) {
      if (isNegatedBeforeIndex(clause, m.index)) continue;
      const pf = pMap.get(m[1].toLowerCase());
      if (pf && pf.sign.toLowerCase() !== m[2].toLowerCase()) {
        d1Contradictions.push(`D1 sign mismatch: ${pf.planet} is in ${pf.sign}, not ${m[2]}`);
      }
    }

    HOUSE_PLACE_REGEX.lastIndex = 0;
    while ((m = HOUSE_PLACE_REGEX.exec(clause)) !== null) {
      if (isNegatedBeforeIndex(clause, m.index)) continue;
      const pName = (m[1] || m[3] || '').toLowerCase();
      const claimedHouse = Number(m[2] || m[4] || 0);
      const pf = pMap.get(pName);
      if (
        pf &&
        claimedHouse >= 1 &&
        claimedHouse <= 12 &&
        claimedHouse !== pf.house &&
        claimedHouse !== pf.chalitHouse
      ) {
        d1Contradictions.push(
          `D1 house mismatch: ${pf.planet} is in House ${pf.house}, not House ${claimedHouse}`
        );
      }
    }
  }

  violations.push(...d1Contradictions);

  const technicalPlacements = Array.isArray(parsed.technicalPlacements)
    ? parsed.technicalPlacements.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  const technicalDivisionalContext = Array.isArray(parsed.technicalDivisionalContext)
    ? parsed.technicalDivisionalContext.filter(
        (x): x is string => typeof x === 'string' && x.trim().length > 0
      )
    : [];
  const technicalKpSignals = Array.isArray(parsed.technicalKpSignals)
    ? parsed.technicalKpSignals.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];

  return {
    passed: d1Contradictions.length === 0,
    verifiedFactRefs: Array.from(verifiedSet),
    rejectedFactRefs,
    violations,
    sanitized: {
      openingDropCapLead: leadRes.cleaned,
      bodySections,
      supportPoints,
      constraintPoints,
      practicalSynthesis: synthRes.cleaned,
      technicalPlacements,
      technicalDivisionalContext,
      technicalKpSignals,
    },
  };
}

const LEAD_MARKER = '<!-- lp:lead -->';
const BODY_MARKER = '<!-- lp:body -->';
const SYNTHESIS_MARKER = '<!-- lp:synthesis -->';

/**
 * Losslessly serializes opening lead, body sections (with headings & pull quotes),
 * and practical synthesis into a readable markdown document persisted once in
 * `life_portrait_sections.body_markdown`.
 */
export function serializeArticleBodyToMarkdown(input: {
  openingDropCapLead: string;
  bodySections: LifePortraitBodySection[];
  practicalSynthesis: string;
}): string {
  const lines: string[] = [];
  lines.push(LEAD_MARKER);
  lines.push(input.openingDropCapLead.trim());
  lines.push('');
  lines.push(BODY_MARKER);

  for (const sec of input.bodySections) {
    if (sec.heading) {
      lines.push(`## ${sec.heading.trim()}`);
      lines.push('');
    }
    for (const p of sec.paragraphs) {
      lines.push(p.trim());
      lines.push('');
    }
    if (sec.pullQuote) {
      lines.push(`> ${sec.pullQuote.trim()}`);
      lines.push('');
    }
  }

  lines.push(SYNTHESIS_MARKER);
  lines.push(input.practicalSynthesis.trim());
  return lines.join('\n').trim();
}

export function parseArticleBodyFromMarkdown(
  markdown: string,
  fallbackSummary = ''
): {
  openingDropCapLead: string;
  bodySections: LifePortraitBodySection[];
  practicalSynthesis: string;
} {
  const raw = (markdown || '').trim();
  if (!raw) {
    return {
      openingDropCapLead: fallbackSummary,
      bodySections: fallbackSummary ? [{ paragraphs: [fallbackSummary] }] : [],
      practicalSynthesis: fallbackSummary,
    };
  }

  const leadIdx = raw.indexOf(LEAD_MARKER);
  const bodyIdx = raw.indexOf(BODY_MARKER);
  const synthIdx = raw.indexOf(SYNTHESIS_MARKER);

  if (leadIdx !== -1 && bodyIdx !== -1) {
    const lead = raw
      .slice(leadIdx + LEAD_MARKER.length, bodyIdx)
      .trim();
    const bodyChunk =
      synthIdx !== -1
        ? raw.slice(bodyIdx + BODY_MARKER.length, synthIdx).trim()
        : raw.slice(bodyIdx + BODY_MARKER.length).trim();
    const synthesis =
      synthIdx !== -1
        ? raw.slice(synthIdx + SYNTHESIS_MARKER.length).trim()
        : fallbackSummary;

    const bodySections: LifePortraitBodySection[] = [];
    let current: LifePortraitBodySection = { paragraphs: [] };
    const blocks = bodyChunk
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    for (const block of blocks) {
      if (block.startsWith('## ')) {
        if (current.heading || current.paragraphs.length > 0 || current.pullQuote) {
          bodySections.push(current);
        }
        current = { heading: block.slice(3).trim(), paragraphs: [] };
      } else if (block.startsWith('> ')) {
        current.pullQuote = block
          .split('\n')
          .map((l) => l.replace(/^>\s?/, '').trim())
          .join(' ')
          .trim();
      } else {
        current.paragraphs.push(block);
      }
    }
    if (current.heading || current.paragraphs.length > 0 || current.pullQuote) {
      bodySections.push(current);
    }

    return {
      openingDropCapLead: lead || fallbackSummary,
      bodySections:
        bodySections.length > 0
          ? bodySections
          : [{ paragraphs: [lead || fallbackSummary] }],
      practicalSynthesis: synthesis || fallbackSummary,
    };
  }

  // Fallback for plain markdown
  const paras = raw
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  return {
    openingDropCapLead: paras[0] || fallbackSummary,
    bodySections: [{ paragraphs: paras.slice(1).length > 0 ? paras.slice(1) : paras }],
    practicalSynthesis: fallbackSummary,
  };
}

/**
 * Maps a persisted `life_portrait_sections` row to a `LifePortraitArticle`
 * read identically by both Explore Mode (`ExploreArticleModal`) and Report Mode
 * (`ReportModeReader`).
 */
export function sectionRowToArticle(
  row: LifePortraitSectionRow,
  domainMeta?: LifePortraitDomainMeta,
  fallbackCard?: LifePortraitCardSummary
): LifePortraitArticle {
  const meta =
    domainMeta ||
    LIFE_PORTRAIT_DOMAINS.find((d) => d.key === row.domain_key) ||
    LIFE_PORTRAIT_DOMAINS[0];
  const parsed = parseArticleBodyFromMarkdown(row.body_markdown, row.summary_hook);
  const tn = row.technical_notes_json || {};

  const validPlanet = (tn.planetAnchor || fallbackCard?.planetAnchor || meta.planetAnchor) as LifePortraitPlanetAnchor;

  return {
    id: row.topic_slug,
    domainKey: row.domain_key,
    sectionKind: row.section_kind,
    chapterKicker:
      tn.chapterKicker ||
      fallbackCard?.kickerLabel ||
      `Chapter ${meta.chapterRoman} · ${meta.navLabel}`,
    title: row.title,
    subtitle: row.subtitle,
    astrologicalSignature:
      tn.astrologicalSignature || fallbackCard?.astrologicalSignature || '',
    planetAnchor: validPlanet,
    illustrationKey:
      tn.illustrationKey || fallbackCard?.illustrationKey || meta.illustrationKey,
    readMinutesEstimate:
      typeof tn.readMinutesEstimate === 'number'
        ? tn.readMinutesEstimate
        : fallbackCard?.readMinutesEstimate ?? Math.max(4, Math.ceil((row.body_markdown?.length || 900) / 1100)),
    openingDropCapLead: parsed.openingDropCapLead,
    bodySections: parsed.bodySections,
    supportPoints: Array.isArray(row.support_points_json) ? row.support_points_json : [],
    constraintPoints: Array.isArray(row.constraint_points_json) ? row.constraint_points_json : [],
    practicalSynthesis: parsed.practicalSynthesis,
    technicalNotes: {
      placements: Array.isArray(tn.placements) ? tn.placements : [],
      divisionalContext: Array.isArray(tn.divisionalContext) ? tn.divisionalContext : [],
      kpAndHouseSignals: Array.isArray(tn.kpAndHouseSignals) ? tn.kpAndHouseSignals : [],
      appliedLaws: Array.isArray(tn.appliedLaws) ? tn.appliedLaws : [],
      birthTimeSensitivity:
        typeof tn.birthTimeSensitivity === 'string' ? tn.birthTimeSensitivity : null,
      verificationStatus: row.verification_status || 'verified_deterministic',
      empiricalStatus: 'not_validated',
    },
    factRefs: Array.isArray(row.cited_fact_refs_json) ? row.cited_fact_refs_json : [],
  };
}

export function buildLifePortraitSectionPrompt(
  packet: LifePortraitSectionEvidencePacket,
  extraEditorialVoice?: string | null
): {
  system: string;
  user: string;
} {
  const extraVoiceBlock =
    typeof extraEditorialVoice === 'string' && extraEditorialVoice.trim()
      ? `\nEDITORIAL HOUSE STYLE OVERRIDE:\n${extraEditorialVoice.trim()}\n`
      : '';

  const system = `You are the Chief Editorial Astrologer for CosmicCouncil Life Portrait ("Modern Observatory Journal" voice).
Imagine commissioning an exceptional Vedic astrologer to study a birth chart end-to-end and publishing the reading as an enduring personal digital book.

NON-NEGOTIABLE ANALYTICAL & VOICE MANDATES:
1. Voice: Calm, grounded, psychologically incisive, plain-English clarity paired with exact classical Jyotish terminology (Mahadasha, Navamsa/D9, Bhava Chalit, KP Sub-Lord, Neecha Bhanga, Ashtakavarga, Shadbala).
2. Zero fear-mongering, zero fatalism, zero superstition exploitation, zero expensive ritual/gemstone upsells, zero medical/legal diagnoses, and zero guaranteed financial claims.
3. NEVER invent event probability percentages (e.g., "72% chance") and NEVER invent single collapsed overall chart/life/relationship/career scalar scores.
4. I01 Non-Subtraction: Keep supportive factors ("supportPoints") strictly separate from structural friction ("constraintPoints") — never subtract them into a net score.
5. Cite ONLY fact URIs that exist verbatim inside the supplied relevantFactIndex keys.
6. Whole-Chart Depth: Interpret this specific topic in the context of the ENTIRE birth chart (Lagnesh, D1/D9 contrasts, Bhava Chalit shifts, dispositors, yogas, dosha mitigations, and active Dasha), never in isolation or as generic textbook copy.
7. Write cleanly and completely at whatever natural depth this placement deserves — never artificially pad or truncate.${extraVoiceBlock}

Respond strictly with valid JSON matching:
{
  "openingDropCapLead": "2-3 evocative grounded opening sentences tailored specifically to this birth chart",
  "bodySections": [
    { "heading": "Editorial Subheading", "paragraphs": ["...", "..."], "pullQuote": "Optional concise reflective pull quote" }
  ],
  "supportPoints": ["Distinct chart-verified supportive factors"],
  "constraintPoints": ["Distinct structural friction or discipline areas"],
  "practicalSynthesis": "Actionable, agency-respecting practical counsel",
  "citedFactRefs": ["fact:..."],
  "technicalPlacements": ["Verified D1/Nakshatra note"],
  "technicalDivisionalContext": ["D9 / D10 / D2 divisional note"],
  "technicalKpSignals": ["KP or house-lord note"]
}`;

  const overrideInstruction = packet.topicPromptOverride
    ? `\nAdmin Topic Editorial Guidance:\n${packet.topicPromptOverride}\n`
    : '';

  const hybridMdParts: string[] = [];
  if (packet.domainSliceMarkdown?.trim()) {
    hybridMdParts.push(
      `DOMAIN SLICE CONSULTATION SHEET (${packet.domainMeta.key} · K08 + K10 + T06–T08 · Snapshot 044):\n${packet.domainSliceMarkdown.trim()}`
    );
  }
  if (packet.fullNatalMarkdown?.trim()) {
    hybridMdParts.push(
      `FULL NATAL CONSULTATION SHEET (Deterministic Snapshot 044):\n${packet.fullNatalMarkdown.trim()}`
    );
  }
  const hybridMdBlock = hybridMdParts.length > 0 ? `\n\n${hybridMdParts.join('\n\n---\n\n')}` : '';

  const user = `Publication Chapter: Chapter ${packet.domainMeta.chapterRoman} — ${packet.domainMeta.editorialTitle}
Section Kind: ${packet.card.sectionKind}
Topic Title: ${packet.card.title}
Subtitle: ${packet.card.subtitle}
Astrological Signature: ${packet.card.astrologicalSignature}
Deterministic Hook: ${packet.card.summaryHook}${overrideInstruction}${hybridMdBlock}

WHOLE-CHART EVIDENCE PACKET (${packet.profileLabel}):
${JSON.stringify({
  chartSummary: packet.chartSummary,
  wholeChartPlanets: packet.wholeChartPlanets,
  houseLordships: packet.houseLordships,
  validatedYogas: packet.validatedYogas,
  suppressedYogas: packet.suppressedYogas,
  doshasAndHiddenRisks: packet.doshasAndHiddenRisks,
  dispositorBackbone: packet.dispositorBackbone,
  aspectsMatrix: packet.aspectsMatrix,
  domainPreAudits: packet.domainPreAudits,
  specialPoints: packet.specialPoints,
  unresolvedContradictions: packet.unresolvedContradictions,
  karakaPlacements: packet.karakaPlacements,
  vargaHighlights: packet.vargaHighlights,
  kpSummary: packet.kpSummary,
  triggeredFormulaLaws: packet.triggeredFormulaLaws.map((l) => ({
    key: l.canonicalKey,
    title: l.title,
    guidance: l.promptBody,
  })),
  toolkitInsights: packet.toolkitInsights,
  optionalDigestHighlights: packet.optionalDigestHighlights,
  relevantFactIndex: packet.relevantFactIndex,
})}`;

  return { system, user };
}

export function buildCardRowsForDomain(params: {
  blueprint: LifePortraitDiscoveryBlueprint;
  domainKey: LifePortraitDomainKey;
  editionId: string;
  userId: string;
  profileId: string;
  birthTimeCaution: string | null;
}) {
  const dom = params.blueprint.domains.find((d) => d.meta.key === params.domainKey);
  if (!dom) return { cards: [] as LifePortraitCardSummary[], skeletons: [] };

  const cards: LifePortraitCardSummary[] = [
    ...(dom.overviewCard ? [dom.overviewCard] : []),
    ...dom.foundationalCards,
    ...dom.patternCards,
  ];

  const skeletons = cards.map((card, idx) => ({
    edition_id: params.editionId,
    user_id: params.userId,
    profile_id: params.profileId,
    domain_key: params.domainKey,
    topic_slug: card.id,
    section_kind: card.sectionKind,
    title: card.title,
    prominence_rank: idx + 1,
    subtitle: card.subtitle,
    summary_hook: card.summaryHook,
    technical_notes_json: {
      astrologicalSignature: card.astrologicalSignature,
      planetAnchor: card.planetAnchor,
      illustrationKey: card.illustrationKey,
      readMinutesEstimate: card.readMinutesEstimate,
      chapterKicker: card.kickerLabel,
      birthTimeSensitivity: params.birthTimeCaution,
      verificationStatus: 'verified_deterministic' as const,
      empiricalStatus: 'not_validated' as const,
    },
    cited_fact_refs_json: card.factRefs,
    sort_order: idx + 1,
  }));

  return { cards, skeletons };
}

export async function deriveEditionGenerationStatus(
  repo: LifePortraitRepositoryAdapter,
  editionId: string
): Promise<LifePortraitEditionStatus> {
  const allSections = await repo.listSectionsByEdition(editionId);
  if (allSections.length === 0) return 'blueprint_ready';
  const anyGenerating = allSections.some((s) => s.generation_status === 'generating');
  const anyPending = allSections.some((s) => s.generation_status === 'pending');
  const anyComplete = allSections.some((s) => s.generation_status === 'complete');
  const anyFailed = allSections.some((s) => s.generation_status === 'failed');

  if (anyGenerating || anyPending) return 'generating';
  if (anyComplete && anyFailed) return 'partial';
  if (anyFailed && !anyComplete) return 'failed';
  if (anyComplete) return 'complete';
  return 'blueprint_ready';
}

export interface GenerateDomainBatchResult {
  domainKey: LifePortraitDomainKey;
  editionId: string;
  processedCount: number;
  completedTotalInDomain: number;
  failedTotalInDomain: number;
  totalInDomain: number;
  editionStatus: LifePortraitEditionStatus;
  hasZeroCompletedInDomain: boolean;
}

/**
 * Progressive, resumable micro-batch orchestrator.
 * Processes all `pending` or `failed` sections inside a domain in micro-batches of 2,
 * persisting each completed section immediately so polling reveals essays as they finish.
 */
export async function generateDomainSectionsBatchWithDeps(params: {
  repo: LifePortraitRepositoryAdapter;
  evidenceBundle: LifePortraitChartEvidenceBundle;
  blueprint: LifePortraitDiscoveryBlueprint;
  editionId: string;
  domainKey: LifePortraitDomainKey;
  topicsBySlug?: Map<string, LifePortraitTopicRow>;
  adminConfig?: Pick<LifePortraitAdminConfig, 'editorialVoiceInstructions' | 'stageModels'> | null;
  extraSystemInstructions?: string | null;
  batchSize?: number;
  completeLlm?: CompleteLlmFn;
  modelResolver?: () => Promise<string>;
}): Promise<GenerateDomainBatchResult> {
  const batchSize = Math.max(1, params.batchSize ?? 2);
  const completeLlm: CompleteLlmFn =
    params.completeLlm ??
    (async (req) => {
      const res = await createOpenRouterCompletion({
        model: req.model,
        system: req.system,
        messages: req.messages,
        temperature: req.temperature,
        maxTokens: req.maxTokens,
        jsonMode: req.jsonMode,
      });
      return { text: res.text, modelUsed: req.model };
    });
  const resolveModel = params.modelResolver ?? getConsultationModelAsync;

  const baseMeta =
    LIFE_PORTRAIT_DOMAINS.find((d) => d.key === params.domainKey) || LIFE_PORTRAIT_DOMAINS[0];
  const domBlueprint = params.blueprint.domains.find((d) => d.meta.key === params.domainKey);
  const domainMeta = domBlueprint?.meta ?? baseMeta;
  const allDomainCards: LifePortraitCardSummary[] = domBlueprint
    ? [
        ...(domBlueprint.overviewCard ? [domBlueprint.overviewCard] : []),
        ...domBlueprint.foundationalCards,
        ...domBlueprint.patternCards,
      ]
    : [];
  const cardById = new Map(allDomainCards.map((c) => [c.id, c]));

  const sections = await params.repo.listSectionsByEdition(params.editionId, params.domainKey);
  const queue = sections.filter(
    (s) => s.generation_status === 'pending' || s.generation_status === 'failed'
  );

  await params.repo.updateEditionStatus(params.editionId, 'generating', null);

  let defaultModel: string;
  try {
    defaultModel = await resolveModel();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unable to resolve AI model';
    for (const s of queue) {
      await params.repo.updateSectionRow(s.id, {
        generation_status: 'failed',
        technical_notes_json: {
          ...s.technical_notes_json,
          errorMessage: msg,
        },
      });
    }
    const status = await deriveEditionGenerationStatus(params.repo, params.editionId);
    await params.repo.updateEditionStatus(params.editionId, status, msg);
    const after = await params.repo.listSectionsByEdition(params.editionId, params.domainKey);
    const completed = after.filter((x) => x.generation_status === 'complete').length;
    const failed = after.filter((x) => x.generation_status === 'failed').length;
    return {
      domainKey: params.domainKey,
      editionId: params.editionId,
      processedCount: queue.length,
      completedTotalInDomain: completed,
      failedTotalInDomain: failed,
      totalInDomain: after.length,
      editionStatus: status,
      hasZeroCompletedInDomain: completed === 0,
    };
  }

  let processedCount = 0;

  for (let i = 0; i < queue.length; i += batchSize) {
    const batch = queue.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (sec) => {
        processedCount++;
        const card = cardById.get(sec.topic_slug) ?? {
          id: sec.topic_slug,
          domainKey: sec.domain_key,
          sectionKind: sec.section_kind,
          title: sec.title,
          subtitle: sec.subtitle,
          prominenceRank: sec.prominence_rank,
          kickerLabel:
            sec.technical_notes_json?.chapterKicker || `Chapter ${domainMeta.chapterRoman}`,
          astrologicalSignature: sec.technical_notes_json?.astrologicalSignature || '',
          summaryHook: sec.summary_hook,
          planetAnchor: (sec.technical_notes_json?.planetAnchor ||
            domainMeta.planetAnchor) as LifePortraitPlanetAnchor,
          illustrationKey:
            sec.technical_notes_json?.illustrationKey || domainMeta.illustrationKey,
          isUnlocked: true,
          hasArticle: false,
          readMinutesEstimate: sec.technical_notes_json?.readMinutesEstimate ?? 5,
          factRefs: Array.isArray(sec.cited_fact_refs_json) ? sec.cited_fact_refs_json : [],
        };

        const topicOverride = params.topicsBySlug?.get(sec.topic_slug);
        const stageModelOverride =
          sec.section_kind === 'overview'
            ? params.adminConfig?.stageModels?.overviewModelId
            : params.adminConfig?.stageModels?.discoveryEssayModelId;
        const targetModel = topicOverride?.model_override || stageModelOverride || defaultModel;
        const repairModel =
          params.adminConfig?.stageModels?.verificationModelId || targetModel;

        await params.repo.updateSectionRow(sec.id, {
          generation_status: 'generating',
        });

        try {
          const packet = buildSectionEvidencePacket(
            params.evidenceBundle,
            domainMeta,
            card,
            topicOverride?.prompt_instruction_override ?? null
          );
          const combinedVoice = [
            params.adminConfig?.editorialVoiceInstructions,
            params.extraSystemInstructions,
          ]
            .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
            .join('\n\n');
          const prompts = buildLifePortraitSectionPrompt(packet, combinedVoice || null);

          const completion = await completeLlm({
            model: targetModel,
            system: prompts.system,
            messages: [{ role: 'user', content: prompts.user }],
            temperature: 0.42,
            jsonMode: true,
          });

          const parsed = safeExtractJson<ParsedLifePortraitLlmSection>(completion.text, {});
          const hasUsefulBody =
            (typeof parsed.openingDropCapLead === 'string' &&
              parsed.openingDropCapLead.trim().length > 20) ||
            (Array.isArray(parsed.bodySections) && parsed.bodySections.length > 0);

          if (!hasUsefulBody) {
            throw new Error('Model response lacked structured editorial body content.');
          }

          let gate1 = verifyLifePortraitSectionGate1(
            parsed,
            card,
            params.evidenceBundle.layerA
          );

          // Single grounding repair attempt if D1 sign/house mismatch occurred
          if (!gate1.passed) {
            const repairPrompt = `${prompts.user}\n\nCORRECTION REQUIRED — Fix these exact factual inconsistencies before returning valid JSON:\n- ${gate1.violations.join('\n- ')}`;
            const repairRes = await completeLlm({
              model: repairModel,
              system: prompts.system,
              messages: [{ role: 'user', content: repairPrompt }],
              temperature: 0.25,
              jsonMode: true,
            });
            const repaired = safeExtractJson<ParsedLifePortraitLlmSection>(repairRes.text, {});
            gate1 = verifyLifePortraitSectionGate1(
              repaired,
              card,
              params.evidenceBundle.layerA
            );
            if (!gate1.passed) {
              throw new Error(`Gate-1 verification failed: ${gate1.violations[0]}`);
            }
          }

          const bodyMarkdown = serializeArticleBodyToMarkdown({
            openingDropCapLead: gate1.sanitized.openingDropCapLead,
            bodySections: gate1.sanitized.bodySections,
            practicalSynthesis: gate1.sanitized.practicalSynthesis,
          });

          const readMinutesEstimate = Math.max(
            3,
            Math.round(bodyMarkdown.split(/\s+/).length / 190)
          );

          await params.repo.updateSectionRow(sec.id, {
            body_markdown: bodyMarkdown,
            support_points_json: gate1.sanitized.supportPoints,
            constraint_points_json: gate1.sanitized.constraintPoints,
            cited_fact_refs_json: gate1.verifiedFactRefs,
            verification_status: 'verified_deterministic',
            generation_status: 'complete',
            model_used: completion.modelUsed || targetModel,
            technical_notes_json: {
              ...sec.technical_notes_json,
              placements:
                gate1.sanitized.technicalPlacements.length > 0
                  ? gate1.sanitized.technicalPlacements
                  : [card.astrologicalSignature],
              divisionalContext: gate1.sanitized.technicalDivisionalContext,
              kpAndHouseSignals:
                gate1.sanitized.technicalKpSignals.length > 0
                  ? gate1.sanitized.technicalKpSignals
                  : gate1.verifiedFactRefs.map(
                      (ref) =>
                        `${ref}: ${params.evidenceBundle.layerA.fact_index[ref] || ''}`
                    ),
              appliedLaws: packet.triggeredFormulaLaws.map((l) => l.canonicalKey),
              birthTimeSensitivity:
                params.evidenceBundle.layerA.birth_time_sensitivity.caution_note,
              verificationStatus: 'verified_deterministic',
              empiricalStatus: 'not_validated',
              readMinutesEstimate,
              errorMessage: null,
            },
          });
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : 'Section generation failed.';
          await params.repo.updateSectionRow(sec.id, {
            generation_status: 'failed',
            technical_notes_json: {
              ...sec.technical_notes_json,
              errorMessage: errMsg,
            },
          });
        }
      })
    );
  }

  const afterSections = await params.repo.listSectionsByEdition(
    params.editionId,
    params.domainKey
  );
  const completedCount = afterSections.filter((s) => s.generation_status === 'complete').length;
  const failedCount = afterSections.filter((s) => s.generation_status === 'failed').length;
  const editionStatus = await deriveEditionGenerationStatus(params.repo, params.editionId);
  const firstErr =
    afterSections.find((s) => s.generation_status === 'failed')?.technical_notes_json
      ?.errorMessage ?? null;
  await params.repo.updateEditionStatus(params.editionId, editionStatus, firstErr);

  return {
    domainKey: params.domainKey,
    editionId: params.editionId,
    processedCount,
    completedTotalInDomain: completedCount,
    failedTotalInDomain: failedCount,
    totalInDomain: afterSections.length,
    editionStatus,
    hasZeroCompletedInDomain: completedCount === 0,
  };
}
