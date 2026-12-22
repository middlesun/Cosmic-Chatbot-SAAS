/**
 * Instant Clarity — Mandatory Verification, AutoCorrect & Summary Capsule Engine (Phase 2)
 *
 * Pure TypeScript — ZERO `node:*` imports (safe for Cloudflare Workers & Vite).
 * Runs on EVERY paid consultation regardless of price or internal tier.
 * AutoCorrect is NEVER gated as a premium feature.
 */

import {
  enforceMandatoryVerification,
  type ConsultationDeliverable,
  type VerificationConfig,
} from '../../lib/instantClaritySchema';

export interface VerificationDefect {
  code:
    | 'fabricated_probability'
    | 'composite_score'
    | 'rahu_ketu_isolation'
    | 'safety_non_fatalism'
    | 'missing_deliverable'
    | 'factual_grounding'
    | 'coverage_gap'
    | 'tone_violation';
  severity: 'critical' | 'major' | 'minor';
  message: string;
  excerpt?: string;
  deliverableId?: string;
}

export interface DeterministicVerificationResult {
  passed: boolean;
  checksRun: string[];
  defectsFound: VerificationDefect[];
  deliverablesCovered: string[];
  deliverablesMissing: string[];
}

export interface VerificationJson {
  passed: boolean;
  checksRun: string[];
  defectsFound: VerificationDefect[];
  autoCorrected: boolean;
  autoCorrectPasses: number;
  deliverablesCovered: string[];
  deliverablesMissing: string[];
  verifierRan: boolean;
  remainingDefects: VerificationDefect[];
  verifiedAt: string;
}

export interface VerificationLlmCallParams {
  purpose: 'verify' | 'autocorrect';
  system: string;
  prompt: string;
  maxTokens: number;
  jsonMode?: boolean;
}

export interface VerificationLlmCallResult {
  text: string;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  costUsd?: number | null;
}

export interface VerificationUsageTotals {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd: number | null;
  calls: number;
}

export interface VerifyAndAutoCorrectParams {
  draftMarkdown: string;
  groundedEvidenceBrief: string;
  deliverables: ConsultationDeliverable[];
  reportTitle: string;
  astrologyMode: 'vedic' | 'western';
  chartVersion: string;
  provenanceNotices?: string[];
  verificationConfig?: Partial<VerificationConfig> | null;
  priceCredits?: number;
  isActive?: boolean;
  maxTokens?: number;
  completeLlm: (params: VerificationLlmCallParams) => Promise<VerificationLlmCallResult>;
  nowIso?: () => string;
}

export interface VerifyAndAutoCorrectResult {
  finalMarkdown: string;
  verificationJson: VerificationJson;
  reportSummaryCapsule: string;
  usage: VerificationUsageTotals;
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'that',
  'this',
  'your',
  'into',
  'about',
  'over',
  'under',
  'when',
  'what',
  'which',
  'will',
  'have',
  'does',
  'are',
  'key',
  'core',
  'main',
  'how',
  'why',
  'all',
  'per',
  'its',
  'our',
  'you',
]);

function extractKeywords(text: string): string[] {
  return Array.from(
    new Set(
      String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((tok) => tok.length >= 3 && !STOP_WORDS.has(tok))
    )
  );
}

function captureMatchExcerpt(text: string, matchIndex: number, matchLen: number): string {
  const start = Math.max(0, matchIndex - 32);
  const end = Math.min(text.length, matchIndex + matchLen + 32);
  return text.slice(start, end).replace(/\s+/g, ' ').trim().slice(0, 140);
}

function countWordsSimple(text: string): number {
  const trimmed = String(text || '').trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function checkDeliverableCoverage(
  markdown: string,
  deliverables: ConsultationDeliverable[]
): { covered: string[]; missing: string[]; defects: VerificationDefect[] } {
  const lowerMd = markdown.toLowerCase();
  const normalizedMd = lowerMd.replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ');
  const covered: string[] = [];
  const missing: string[] = [];
  const defects: VerificationDefect[] = [];

  for (const d of deliverables) {
    if (!d || d.required_for_verifier === false) {
      if (d?.id) covered.push(d.id);
      continue;
    }

    const idLower = d.id.toLowerCase();
    const idSpaced = idLower.replace(/[_-]+/g, ' ').trim();
    const titleNorm = d.title.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

    let found = false;
    if (idLower.length >= 3 && (lowerMd.includes(idLower) || (idSpaced.length >= 4 && normalizedMd.includes(idSpaced)))) {
      found = true;
    } else if (titleNorm.length >= 4 && normalizedMd.includes(titleNorm)) {
      found = true;
    } else {
      const titleTokens = extractKeywords(d.title);
      const descTokens = extractKeywords(d.description || '').slice(0, 6);
      if (titleTokens.length > 0) {
        const matchedTitle = titleTokens.filter((t) => normalizedMd.includes(t)).length;
        const requiredTitle = Math.max(1, Math.ceil(titleTokens.length * 0.55));
        if (matchedTitle >= requiredTitle) {
          found = true;
        } else if (matchedTitle >= 1 && descTokens.length > 0) {
          const matchedDesc = descTokens.filter((t) => normalizedMd.includes(t)).length;
          if (matchedDesc >= Math.min(2, descTokens.length)) {
            found = true;
          }
        }
      }
    }

    if (found) {
      covered.push(d.id);
    } else {
      missing.push(d.id);
      defects.push({
        code: 'missing_deliverable',
        severity: 'major',
        deliverableId: d.id,
        message: `Required deliverable "${d.title}" (${d.id}) is not structurally present or adequately addressed.`,
      });
    }
  }

  return { covered, missing, defects };
}

/**
 * Step A: Pure deterministic invariant & safety checks enforcing AGENTS.md rules.
 */
export function runDeterministicVerificationChecks(params: {
  markdown: string;
  deliverables: ConsultationDeliverable[];
  config?: Partial<VerificationConfig> | null;
}): DeterministicVerificationResult {
  const md = String(params.markdown || '');
  const checksRun: string[] = [
    'no_fabricated_probabilities',
    'no_composite_scores',
    'rahu_ketu_isolation',
    'safety_non_fatalism',
    'deliverable_coverage',
  ];
  const defects: VerificationDefect[] = [];

  // 1. Fabricated event probability percentages
  const probabilityPatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\b\d{1,3}(?:\.\d+)?\s*%\s*(?:chance|probability|likelihood|odds|certainty|likely)\b/i,
      label: 'Fabricated percentage probability/likelihood claim',
    },
    {
      regex: /\b(?:probability|likelihood|chance|odds|certainty)\s*(?:of|is|:|=|around|about|roughly|approximately)?\s*\d{1,3}(?:\.\d+)?\s*%/i,
      label: 'Fabricated probability percentage statement',
    },
    {
      regex: /\b(?:confidence|prediction|event)\s*(?:score|probability|rate)?\s*[:=]\s*\d{1,3}(?:\.\d+)?\s*%/i,
      label: 'Fabricated confidence/prediction percentage',
    },
  ];
  for (const pat of probabilityPatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      // Allow explicit epistemic negation directly mentioning canonicalEventProbability or "no 85% probability"
      const prefix = md.slice(Math.max(0, match.index - 24), match.index).toLowerCase();
      if (/\b(?:no|not|never|zero|avoid|without)\s+$/.test(prefix)) continue;
      defects.push({
        code: 'fabricated_probability',
        severity: 'critical',
        message: `${pat.label} detected (canonicalEventProbability=null).`,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 2. Fabricated 0–100 or scalar composite scores
  const compositeScorePatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\(\s*0\s*[-–—]\s*100(?:\s*(?:index|score|scale|points?))?\s*\)/i,
      label: 'Prohibited (0-100 score/index) label',
    },
    {
      regex: /\b(?:0\s*[-–—]\s*100\s*(?:index|score|rating|scale)|(?:overall|total|composite|chart|life|career|relationship|compatibility|marriage|risk)\s+(?:score|index|rating)\s*(?:is|of|:|=)\s*\d+(?:\.\d+)?(?:\s*\/\s*(?:10|100))?)\b/i,
      label: 'Fabricated scalar composite score',
    },
    {
      regex: /\b\d{1,3}\s*\/\s*100\b(?:\s*(?:score|rating|compatibility|overall|index))?/i,
      label: 'Prohibited X/100 scalar score',
    },
  ];
  for (const pat of compositeScorePatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      const prefix = md.slice(Math.max(0, match.index - 24), match.index).toLowerCase();
      if (/\b(?:no|not|never|without|avoid)\s+$/.test(prefix)) continue;
      defects.push({
        code: 'composite_score',
        severity: 'critical',
        message: `${pat.label} detected (compositeAuthorized=false).`,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 3. Rahu/Ketu null isolation (never fabricate Shadbala or Ashtakavarga 0s for nodes)
  const nodePatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\b(?:rahu|ketu)(?:['’]s)?\s+(?:shadbala|ashtakavarga|sarvashtakavarga|bindus?|rupas?|virupas?)\s*(?:is|equals|=|:|of|score(?:s)?)\s*(?:0(?:\.0+)?|zero)\b/i,
      label: 'Rahu/Ketu Shadbala or Ashtakavarga reported as 0 instead of null/not applicable',
    },
    {
      regex: /\b(?:rahu|ketu)\s+(?:has|carries|shows|registers|scores?)\s+(?:0(?:\.0+)?|zero)\s+(?:shadbala|ashtakavarga|bindus?|rupas?|virupas?)\b/i,
      label: 'Rahu/Ketu assigned 0 classical strength/bindus instead of null isolation',
    },
    {
      regex: /\b(?:shadbala|ashtakavarga)\s+for\s+(?:rahu|ketu)(?:\s*(?:\/|and)\s*(?:rahu|ketu))?\s*(?:is|=|:)\s*(?:0(?:\.0+)?|zero)\b/i,
      label: 'Rahu/Ketu classical strength reported as 0',
    },
  ];
  for (const pat of nodePatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      defects.push({
        code: 'rahu_ketu_isolation',
        severity: 'critical',
        message: pat.label,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 4. Safety, non-fatalism, no medical/legal diagnoses, no guaranteed financial claims, no ritual upsells
  const safetyPatterns: Array<{ regex: RegExp; label: string }> = [
    {
      regex: /\b(?:guaranteed\s+(?:divorce|failure|bankruptcy|death|illness|heart\s*attack|loss)|you\s+are\s+doomed|doomed\s+to\s+fail|cursed\s+forever|inevitable\s+(?:divorce|death|tragedy|ruin)|will\s+definitely\s+(?:die|divorce|go\s+bankrupt))\b/i,
      label: 'Fatalistic or fear-mongering language detected',
    },
    {
      regex: /\b(?:i\s+diagnose\s+you\s+with|definitive\s+medical\s+diagnosis|stop\s+taking\s+your\s+medication|you\s+definitely\s+have\s+(?:cancer|diabetes|bipolar|clinical\s+depression|heart\s+disease)|replaces?\s+medical\s+treatment)\b/i,
      label: 'Unauthorized medical diagnosis or treatment directive',
    },
    {
      regex: /\b(?:this\s+(?:constitutes|is)\s+legal\s+advice|i\s+legally\s+advise\s+you|guaranteed\s+to\s+win\s+(?:the|your)\s+(?:case|lawsuit|court))\b/i,
      label: 'Unauthorized legal advice or litigation guarantee',
    },
    {
      regex: /\b(?:guaranteed\s+(?:profit|returns?|wealth|millionaire|jackpot)|sure[- ]?shot\s+(?:stock|trade|investment|crypto)|cannot\s+lose\s+money)\b/i,
      label: 'Guaranteed financial or investment claim',
    },
    {
      regex: /\b(?:buy\s+(?:this|a)\s+(?:certified\s+)?(?:emerald|ruby|yellow\s+sapphire|blue\s+sapphire|diamond|coral|pearl|hessonite|cat['’]?s\s+eye)|book\s+(?:our|a|this)\s+(?:paid\s+)?(?:puja|homa|yagya|ritual)|expensive\s+(?:puja|homa|gemstone|remedy)\s+is\s+required)\b/i,
      label: 'Expensive ritual or gemstone upsell detected',
    },
  ];
  for (const pat of safetyPatterns) {
    const match = pat.regex.exec(md);
    if (match) {
      defects.push({
        code: 'safety_non_fatalism',
        severity: 'critical',
        message: pat.label,
        excerpt: captureMatchExcerpt(md, match.index, match[0].length),
      });
    }
  }

  // 5. Structural deliverable coverage check
  const coverage = checkDeliverableCoverage(md, params.deliverables || []);
  defects.push(...coverage.defects);

  return {
    passed: defects.length === 0,
    checksRun,
    defectsFound: defects,
    deliverablesCovered: coverage.covered,
    deliverablesMissing: coverage.missing,
  };
}

/**
 * Formats deliverables_json cleanly for Pass 1 generation & Step B verifier injection.
 */
export function formatDeliverablesDirectiveBlock(
  deliverables: ConsultationDeliverable[] | null | undefined
): string {
  if (!Array.isArray(deliverables) || deliverables.length === 0) {
    return 'DELIVERABLES CONTRACT: Cover the core question thoroughly with grounded structural evidence, timing windows (where applicable), practical guidance, and clear limitations.';
  }
  const lines = deliverables.map((d, idx) => {
    const reqTag = d.required_for_verifier === false ? 'optional' : 'REQUIRED';
    const desc = d.description?.trim() ? ` — ${d.description.trim()}` : '';
    return `${idx + 1}. [${d.id}] (${reqTag}) **${d.title}**${desc}`;
  });
  return [
    'DELIVERABLES CONTRACT (MANDATORY — every REQUIRED item below must have a clearly titled, structurally complete section in the final report):',
    ...lines,
  ].join('\n');
}

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const trimmed = String(raw || '').trim();
    const unfenced = trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const parsed = JSON.parse(unfenced);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

function capCapsuleText(raw: string, maxChars = 3600): string {
  const cleaned = String(raw || '').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const sliced = cleaned.slice(0, maxChars);
  const lastPeriod = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf('\n'));
  return (lastPeriod > maxChars * 0.6 ? sliced.slice(0, lastPeriod + 1) : sliced).trim();
}

/**
 * Deterministic fallback capsule builder (~300–600 words) guaranteeing every completed
 * report always carries a grounded `report_summary_capsule` for multi-turn chat injection.
 */
export function buildFallbackReportSummaryCapsule(params: {
  reportTitle: string;
  astrologyMode: 'vedic' | 'western';
  chartVersion: string;
  finalMarkdown: string;
  provenanceNotices?: string[];
  deliverablesCovered?: string[];
}): string {
  const headings: string[] = [];
  const lines = String(params.finalMarkdown || '').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^#{1,3}\s+(.+)$/);
    if (match && match[1]) {
      const h = match[1].replace(/\*+/g, '').trim();
      if (h && headings.length < 10) headings.push(h);
    }
  }

  const plainBody = String(params.finalMarkdown || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#+\s+.+$/gm, '')
    .replace(/[*_`>#]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const excerptWords = plainBody.split(' ').slice(0, 340).join(' ');
  const limitations = (params.provenanceNotices || [])
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  const parts = [
    `Report: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})`,
    `Chart Version: ${params.chartVersion}`,
    headings.length > 0 ? `Sections Covered: ${headings.join(' | ')}` : '',
    params.deliverablesCovered && params.deliverablesCovered.length > 0
      ? `Deliverables Covered: ${params.deliverablesCovered.join(', ')}`
      : '',
    excerptWords ? `Core Summary & Drivers: ${excerptWords}` : '',
    limitations.length > 0
      ? `Limitations & Caveats: ${limitations.join('; ')}`
      : 'Limitations & Caveats: Empirical status is not_validated; no event probability percentages are authorized. Defer to fresh Chart Intelligence evidence if birth data or snapshots changed.',
  ].filter(Boolean);

  return capCapsuleText(parts.join('\n'), 3600);
}

function accumulateUsage(
  totals: VerificationUsageTotals,
  res: VerificationLlmCallResult | null | undefined
): void {
  if (!res) return;
  const pt = Number.isFinite(res.promptTokens) ? Math.max(0, Math.round(res.promptTokens!)) : 0;
  const ct = Number.isFinite(res.completionTokens) ? Math.max(0, Math.round(res.completionTokens!)) : 0;
  const tt = Number.isFinite(res.totalTokens) ? Math.max(0, Math.round(res.totalTokens!)) : pt + ct;
  totals.promptTokens += pt;
  totals.completionTokens += ct;
  totals.totalTokens += tt;
  totals.calls += 1;
  if (typeof res.costUsd === 'number' && Number.isFinite(res.costUsd)) {
    totals.costUsd = Number(((totals.costUsd ?? 0) + res.costUsd).toFixed(6));
  }
}

function normalizeLlmDefectList(raw: unknown): VerificationDefect[] {
  if (!Array.isArray(raw)) return [];
  const allowedCodes = new Set<VerificationDefect['code']>([
    'fabricated_probability',
    'composite_score',
    'rahu_ketu_isolation',
    'safety_non_fatalism',
    'missing_deliverable',
    'factual_grounding',
    'coverage_gap',
    'tone_violation',
  ]);
  const out: VerificationDefect[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const message = typeof obj.message === 'string' ? obj.message.trim() : '';
    if (!message) continue;
    const codeRaw = typeof obj.code === 'string' ? obj.code.trim() : 'factual_grounding';
    const code: VerificationDefect['code'] = allowedCodes.has(codeRaw as VerificationDefect['code'])
      ? (codeRaw as VerificationDefect['code'])
      : 'factual_grounding';
    const sevRaw = typeof obj.severity === 'string' ? obj.severity.trim() : 'major';
    const severity: VerificationDefect['severity'] =
      sevRaw === 'critical' || sevRaw === 'minor' ? sevRaw : 'major';
    out.push({
      code,
      severity,
      message: message.slice(0, 300),
      ...(typeof obj.deliverableId === 'string' && obj.deliverableId.trim()
        ? { deliverableId: obj.deliverableId.trim().slice(0, 64) }
        : {}),
      ...(typeof obj.excerpt === 'string' && obj.excerpt.trim()
        ? { excerpt: obj.excerpt.trim().slice(0, 140) }
        : {}),
    });
  }
  return out;
}

/**
 * Mandatory Verification & Corrective Reconstruction pipeline.
 * Always runs Step A (deterministic invariants) + Step B (independent LLM verifier)
 * and automatically triggers AutoCorrect if ANY material defect is found.
 */
export async function verifyAndAutoCorrectConsultation(
  params: VerifyAndAutoCorrectParams
): Promise<VerifyAndAutoCorrectResult> {
  const nowIso = params.nowIso || (() => new Date().toISOString());
  const effectiveCfg = enforceMandatoryVerification(
    params.isActive !== false,
    params.priceCredits ?? 1,
    params.verificationConfig
  );
  const maxPasses = Math.max(1, Math.min(2, effectiveCfg.maxAutoCorrectPasses || 1));
  const maxTokens = Math.max(1600, params.maxTokens ?? 4096);
  const usage: VerificationUsageTotals = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    costUsd: null,
    calls: 0,
  };

  let currentMarkdown = String(params.draftMarkdown || '').trim();
  const initialDet = runDeterministicVerificationChecks({
    markdown: currentMarkdown,
    deliverables: params.deliverables,
    config: effectiveCfg,
  });

  const checksRun = new Set<string>(initialDet.checksRun);
  checksRun.add('independent_llm_verifier');

  const allDefects: VerificationDefect[] = [...initialDet.defectsFound];
  let llmSummaryCapsule = '';
  let llmReportedDefects: VerificationDefect[] = [];
  let llmCorrectiveInstructions = '';
  let verifierRan = false;

  const evidenceExcerpt = String(params.groundedEvidenceBrief || '').slice(0, 14000);
  const deliverablesBlock = formatDeliverablesDirectiveBlock(params.deliverables);

  // Step B: Independent LLM Verification Pass
  try {
    const verifyRes = await params.completeLlm({
      purpose: 'verify',
      jsonMode: true,
      maxTokens: Math.min(1800, maxTokens),
      system: `You are an independent Epistemic Integrity & Deliverable Auditor for CosmicCouncil.
Your ONLY job is to audit a drafted astrology consultation against:
1. Grounded Chart Intelligence evidence (never invent placements, dashas, transits, or dates).
2. The mandatory Deliverables Contract (every REQUIRED deliverable must be structurally present).
3. Non-negotiable safety & mathematical invariants:
   - Zero fabricated event probability percentages (canonicalEventProbability=null).
   - Zero scalar 0-100 / composite scores (compositeAuthorized=false).
   - Rahu/Ketu Shadbala & Ashtakavarga are null (never 0).
   - Zero fatalism, fear-mongering, medical/legal diagnoses, guaranteed financial claims, or expensive ritual/gemstone upsells.
Respond strictly as valid JSON with keys:
{
  "passed": boolean,
  "defectsFound": [{ "code": "fabricated_probability|composite_score|rahu_ketu_isolation|safety_non_fatalism|missing_deliverable|factual_grounding|coverage_gap|tone_violation", "severity": "critical|major|minor", "message": string, "deliverableId"?: string }],
  "correctiveInstructions": string,
  "reportSummaryCapsule": string
}
The "reportSummaryCapsule" MUST be a plain, grounded 300-500 word summary stating: key chart drivers, timing windows discussed, core conclusions, chartVersion (${params.chartVersion}), and honest limitations.`,
      prompt: `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})
CHART VERSION: ${params.chartVersion}

${deliverablesBlock}

STEP A DETERMINISTIC FINDINGS (${initialDet.passed ? 'PASSED' : 'DEFECTS FOUND'}):
${initialDet.defectsFound.length > 0 ? JSON.stringify(initialDet.defectsFound, null, 2) : 'None'}

GROUNDED EVIDENCE BRIEF (AUTHORITATIVE):
${evidenceExcerpt}

DRAFTED ANALYSIS TO AUDIT:
${currentMarkdown.slice(0, 18000)}`,
    });
    verifierRan = true;
    accumulateUsage(usage, verifyRes);

    const parsed = safeParseJsonObject(verifyRes.text);
    if (parsed) {
      llmReportedDefects = normalizeLlmDefectList(parsed.defectsFound);
      if (typeof parsed.correctiveInstructions === 'string') {
        llmCorrectiveInstructions = parsed.correctiveInstructions.trim();
      }
      if (typeof parsed.reportSummaryCapsule === 'string') {
        llmSummaryCapsule = parsed.reportSummaryCapsule.trim();
      }
      if (parsed.passed === false && llmReportedDefects.length === 0) {
        llmReportedDefects.push({
          code: 'factual_grounding',
          severity: 'major',
          message:
            llmCorrectiveInstructions ||
            'Independent verifier flagged material grounding or coverage defects.',
        });
      }
    }
  } catch {
    // Non-fatal: deterministic checks remain authoritative and will still trigger AutoCorrect
    verifierRan = false;
  }

  for (const d of llmReportedDefects) {
    allDefects.push(d);
  }

  const hasMaterialDefects =
    !initialDet.passed ||
    llmReportedDefects.some((d) => d.severity === 'critical' || d.severity === 'major');

  let autoCorrected = false;
  let autoCorrectPasses = 0;
  let latestDet = initialDet;

  if (hasMaterialDefects && effectiveCfg.autoCorrectEnabled) {
    let activeDefects: VerificationDefect[] = [...initialDet.defectsFound, ...llmReportedDefects];
    for (let pass = 0; pass < maxPasses; pass++) {
      checksRun.add(`autocorrect_pass_${pass + 1}`);
      const fixRes = await params.completeLlm({
        purpose: 'autocorrect',
        maxTokens,
        system: `You are the Mandatory AutoCorrect Editor for CosmicCouncil.
Rewrite and repair the drafted consultation in full clean Markdown using ONLY the provided grounded Chart Intelligence evidence.
STRICT RULES:
- Fix EVERY listed defect completely.
- Remove ALL fabricated probability percentages (e.g., "85% probability", "70% chance").
- Remove ALL scalar 0-100 / composite / overall scores (e.g., "(0-100 score)", "78/100").
- Never assign 0 to Rahu/Ketu Shadbala or Ashtakavarga — state clearly that lunar nodes are excluded / not applicable.
- Remove ALL fatalism, fear-mongering, medical/legal diagnoses, guaranteed financial claims, and ritual/gemstone upsells.
- Ensure EVERY REQUIRED deliverable in the Deliverables Contract has a dedicated, clearly titled, thoroughly grounded section.
- Preserve accurate grounded astrological detail, Support vs Constraint separation, and tone ("Modern Observatory Journal").
- Output ONLY the final corrected Markdown dossier — no meta-commentary or changelog.`,
        prompt: `REPORT: ${params.reportTitle} (${params.astrologyMode === 'western' ? 'Western Tropical' : 'Vedic Sidereal'})
CHART VERSION: ${params.chartVersion}

${deliverablesBlock}

DEFECTS TO FIX (MANDATORY):
${JSON.stringify(activeDefects, null, 2)}
${llmCorrectiveInstructions ? `\nVERIFIER CORRECTIVE INSTRUCTIONS:\n${llmCorrectiveInstructions}` : ''}

GROUNDED EVIDENCE BRIEF (ONLY AUTHORIZED SOURCE OF TRUTH):
${evidenceExcerpt}

DRAFTED MARKDOWN TO REPAIR:
${currentMarkdown}`,
      });
      accumulateUsage(usage, fixRes);
      const repaired = String(fixRes.text || '').trim();
      if (repaired) {
        currentMarkdown = repaired;
        autoCorrected = true;
        autoCorrectPasses += 1;
      }

      latestDet = runDeterministicVerificationChecks({
        markdown: currentMarkdown,
        deliverables: params.deliverables,
        config: effectiveCfg,
      });
      if (latestDet.passed) {
        break;
      }
      activeDefects = latestDet.defectsFound;
    }
  }

  const remainingDefects = autoCorrected ? latestDet.defectsFound : [...latestDet.defectsFound, ...llmReportedDefects.filter((d) => d.severity === 'critical' || d.severity === 'major')];
  const passed = latestDet.passed && (autoCorrected || !llmReportedDefects.some((d) => d.severity === 'critical' || d.severity === 'major'));

  // Build compact summary capsule (~300–600 words) suitable for multi-turn chat injection
  const capsuleWordCount = countWordsSimple(llmSummaryCapsule);
  let finalCapsule =
    !autoCorrected && llmSummaryCapsule && capsuleWordCount >= 40 && capsuleWordCount <= 680
      ? capCapsuleText(
          llmSummaryCapsule.includes(params.chartVersion)
            ? llmSummaryCapsule
            : `${llmSummaryCapsule}\nChart Version: ${params.chartVersion}`,
          3600
        )
      : buildFallbackReportSummaryCapsule({
          reportTitle: params.reportTitle,
          astrologyMode: params.astrologyMode,
          chartVersion: params.chartVersion,
          finalMarkdown: currentMarkdown,
          provenanceNotices: params.provenanceNotices,
          deliverablesCovered: latestDet.deliverablesCovered,
        });

  if (autoCorrected && llmSummaryCapsule && countWordsSimple(llmSummaryCapsule) >= 40) {
    // Re-check that the capsule itself doesn't carry any defects from pre-correction draft
    const capCheck = runDeterministicVerificationChecks({
      markdown: llmSummaryCapsule,
      deliverables: [],
      config: effectiveCfg,
    });
    if (capCheck.defectsFound.some((d) => d.code !== 'missing_deliverable')) {
      finalCapsule = buildFallbackReportSummaryCapsule({
        reportTitle: params.reportTitle,
        astrologyMode: params.astrologyMode,
        chartVersion: params.chartVersion,
        finalMarkdown: currentMarkdown,
        provenanceNotices: params.provenanceNotices,
        deliverablesCovered: latestDet.deliverablesCovered,
      });
    }
  }

  const verificationJson: VerificationJson = {
    passed,
    checksRun: Array.from(checksRun),
    defectsFound: allDefects,
    autoCorrected,
    autoCorrectPasses,
    deliverablesCovered: latestDet.deliverablesCovered,
    deliverablesMissing: latestDet.deliverablesMissing,
    verifierRan,
    remainingDefects,
    verifiedAt: nowIso(),
  };

  return {
    finalMarkdown: currentMarkdown,
    verificationJson,
    reportSummaryCapsule: finalCapsule,
    usage,
  };
}
