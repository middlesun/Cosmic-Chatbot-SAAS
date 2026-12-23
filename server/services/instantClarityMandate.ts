/**
 * Deterministic Investigative Mandate Builder for Instant Clarity
 *
 * Pure Web-standard TypeScript (ZERO `node:*` imports; Cloudflare Workers safe).
 * Assembles one cohesive scope-led investigative mandate from existing product and
 * order fields — zero duplicate Admin prompt boxes. Returns both the structured
 * object and formatted prompt text so Phase 2 synthesis, Phase 3 verification,
 * and the Admin Inspector all consume the exact same artifact.
 */

import type { ConsultationDeliverable } from '../../lib/instantClaritySchema';

export interface InvestigativeMandate {
  reportTitle: string;
  reportCategory: string;
  astrologyMode: 'vedic' | 'western';
  primaryQuestion: string;
  deliverables: Array<{
    id: string;
    title: string;
    description: string;
  }>;
  investigativeInstructions: string | null;
  intakeAnswers: Record<string, string>;
  additionalQuestions: string | null;
  customQuestionText: string | null;
  targetReportLengthWords: number;
  maxOutputTokens: number;
  language: string;
  isSynastry: boolean;
}

export interface BuildInvestigativeMandateParams {
  reportTitle: string;
  reportCategory: string;
  astrologyMode: 'vedic' | 'western';
  customerQuestion?: string | null;
  deliverables?: ConsultationDeliverable[] | null;
  investigativeInstructions?: string | null;
  intakeAnswers?: Record<string, unknown> | null;
  userQuestions?: string | null;
  customQuestionText?: string | null;
  targetReportLengthWords?: number | null;
  maxOutputTokens?: number | null;
  language?: string | null;
  isSynastry?: boolean;
}

export interface BuiltInvestigativeMandate {
  structured: InvestigativeMandate;
  text: string;
}

function sanitizeIntakeEntries(
  answers: Record<string, unknown> | null | undefined
): Record<string, string> {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(answers)) {
    if (!key || key.startsWith('_')) continue;
    if (value === undefined || value === null) continue;
    const str = typeof value === 'object' ? JSON.stringify(value) : String(value).trim();
    if (!str) continue;
    out[key.trim()] = str.slice(0, 1200);
  }
  return out;
}

export function buildInvestigativeMandate(
  params: BuildInvestigativeMandateParams
): BuiltInvestigativeMandate {
  const reportTitle = String(params.reportTitle || 'Consultation').trim();
  const reportCategory = String(params.reportCategory || 'General').trim();
  const customQuestionText =
    typeof params.customQuestionText === 'string' && params.customQuestionText.trim()
      ? params.customQuestionText.trim()
      : null;
  const additionalQuestions =
    typeof params.userQuestions === 'string' && params.userQuestions.trim()
      ? params.userQuestions.trim()
      : null;
  const primaryQuestion =
    (typeof params.customerQuestion === 'string' && params.customerQuestion.trim()
      ? params.customerQuestion.trim()
      : null) ||
    customQuestionText ||
    additionalQuestions ||
    reportTitle;

  const deliverables = Array.isArray(params.deliverables)
    ? params.deliverables
        .filter((d) => d && typeof d.title === 'string' && d.title.trim().length > 0)
        .map((d, idx) => ({
          id: typeof d.id === 'string' && d.id.trim() ? d.id.trim() : `deliverable_${idx + 1}`,
          title: d.title.trim(),
          description:
            typeof d.description === 'string' && d.description.trim()
              ? d.description.trim()
              : '',
        }))
    : [];

  const investigativeInstructions =
    typeof params.investigativeInstructions === 'string' &&
    params.investigativeInstructions.trim()
      ? params.investigativeInstructions.trim()
      : null;

  const intakeAnswers = sanitizeIntakeEntries(params.intakeAnswers);
  const targetReportLengthWords =
    typeof params.targetReportLengthWords === 'number' &&
    Number.isFinite(params.targetReportLengthWords) &&
    params.targetReportLengthWords >= 200
      ? Math.round(params.targetReportLengthWords)
      : 2200;
  const maxOutputTokens =
    typeof params.maxOutputTokens === 'number' &&
    Number.isFinite(params.maxOutputTokens) &&
    params.maxOutputTokens >= 400
      ? Math.round(params.maxOutputTokens)
      : 4800;
  const language =
    typeof params.language === 'string' && params.language.trim()
      ? params.language.trim()
      : 'English';
  const isSynastry = Boolean(params.isSynastry);

  const structured: InvestigativeMandate = {
    reportTitle,
    reportCategory,
    astrologyMode: params.astrologyMode,
    primaryQuestion,
    deliverables,
    investigativeInstructions,
    intakeAnswers,
    additionalQuestions,
    customQuestionText,
    targetReportLengthWords,
    maxOutputTokens,
    language,
    isSynastry,
  };

  const blocks: string[] = [
    `INVESTIGATIVE MANDATE — ${reportTitle} (${reportCategory})`,
    `PRIMARY QUESTION:\n${primaryQuestion}`,
  ];

  if (deliverables.length > 0) {
    blocks.push(
      [
        'PROMISED INVESTIGATIVE DELIVERABLES (address EVERY item cohesively in one integrated investigation — do NOT split into repetitive disconnected mini-answers):',
        ...deliverables.map((d, idx) =>
          d.description
            ? `${idx + 1}. [${d.id}] ${d.title} — ${d.description}`
            : `${idx + 1}. [${d.id}] ${d.title}`
        ),
      ].join('\n')
    );
  }

  if (investigativeInstructions) {
    blocks.push(`PRODUCT-SPECIFIC INVESTIGATIVE INSTRUCTIONS:\n${investigativeInstructions}`);
  }

  const intakeKeys = Object.keys(intakeAnswers);
  if (intakeKeys.length > 0) {
    blocks.push(
      [
        'CUSTOMER CONTEXT & STRUCTURED INTAKE:',
        ...intakeKeys.map((k) => `- ${k}: ${intakeAnswers[k]}`),
      ].join('\n')
    );
  }

  const extraQuestionParts: string[] = [];
  if (additionalQuestions && additionalQuestions !== primaryQuestion) {
    extraQuestionParts.push(`Additional user questions:\n${additionalQuestions}`);
  }
  if (customQuestionText && customQuestionText !== primaryQuestion && customQuestionText !== additionalQuestions) {
    extraQuestionParts.push(`Custom consultation question:\n${customQuestionText}`);
  }
  if (extraQuestionParts.length > 0) {
    blocks.push(`ADDITIONAL CUSTOMER QUESTIONS:\n${extraQuestionParts.join('\n\n')}`);
  }

  blocks.push(
    `EDITORIAL TARGET LENGTH GUIDANCE:\nAim for approximately ${targetReportLengthWords.toLocaleString('en-US')} words of clear, substantive, well-organized prose (zero filler). Note: this editorial length goal is separate from the technical completion token ceiling (${maxOutputTokens} tokens).`
  );

  if (isSynastry) {
    blocks.push(
      'DUAL-CHART SYNASTRY DISCIPLINE:\nKeep Chart A and Chart B placements, lords, dashas, strengths, and constraints strictly labeled and separated — never merge or swap indicators between individuals.'
    );
  }

  return {
    structured,
    text: blocks.join('\n\n'),
  };
}
