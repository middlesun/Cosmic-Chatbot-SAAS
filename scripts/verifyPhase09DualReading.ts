import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_READING_MODE,
  SIMPLE_READING_END_TAG,
  SIMPLE_READING_START_TAG,
  buildDualReadingPromptInstruction,
  estimateDualReadingTelemetry,
  findSimpleReadingTagIndex,
  normalizeReadingMode,
  parseDualReadingOutput,
  resolveDisplayedReading,
  stripSimpleReadingBlock,
} from '../lib/dualReading';

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`PASS [${passed}]: ${name}`);
}

// 1. Happy-path single-completion dual-reading parse
check('Dual-reading delimiter parses Detailed + companion Simple cleanly with zero tag leakage', () => {
  const detailed = [
    '## Career & Saturn Transit Analysis',
    'Your current Jupiter Mahadasha with Saturn Antardasha activates the 10th house of career responsibility and long-term structure.',
    'Because Saturn aspects the Lagna and 7th house from its current Gochar transit through Pisces, progress comes through disciplined consolidation rather than sudden leaps.',
    'Between March 2027 and November 2027, the Ashtakavarga bindu support in your career sector suggests steadier recognition for methodical work, alongside real-world constraints around workload and negotiation timelines.',
    'In Navamsa (D9), Jupiter remains dignified in Pisces, reinforcing steady mentorship and values-aligned growth while asking you to protect practical boundaries.',
  ].join('\n\n');

  const simple =
    'Right now you are in a steady building phase rather than a quick-leap moment. Your Jupiter–Saturn chapter (Mahadasha/Antardasha) puts focus on durable career foundations, so methodical effort and clear agreements matter more than rushing. This may feel like heavier responsibility at first, but the current Saturn transit supports lasting credibility once you pace your workload and prioritize realistic deadlines.';

  const combined = `${detailed}\n\n${SIMPLE_READING_START_TAG}\n${simple}\n${SIMPLE_READING_END_TAG}`;
  const parsed = parseDualReadingOutput(combined);

  assert.equal(parsed.parsed, true);
  assert.equal(parsed.fallbackUsed, false);
  assert.equal(parsed.fallbackReason, null);
  assert.equal(parsed.detailedContent, detailed);
  assert.equal(parsed.simpleContent, simple);
  assert.ok(!parsed.detailedContent.includes('SIMPLE_READING'));
  assert.ok(!parsed.simpleContent!.includes('SIMPLE_READING'));

  const tele = estimateDualReadingTelemetry(parsed.detailedContent, parsed.simpleContent, {
    parsed: parsed.parsed,
    fallbackUsed: parsed.fallbackUsed,
  });
  assert.ok(tele.simpleToDetailedRatio !== null && tele.simpleToDetailedRatio > 0.25 && tele.simpleToDetailedRatio < 0.7);
  assert.ok(tele.incrementalOutputTokensEstimate > 0);
  console.log(
    `   telemetry benchmark: detailed=${tele.detailedWords}w (~${tele.detailedApproxTokens} tok), simple=${tele.simpleWords}w (~${tele.simpleApproxTokens} tok), ratio=${tele.simpleToDetailedRatio}, delta=+${tele.incrementalOutputTokensEstimate} tok (+${tele.incrementalOutputPct}%)`
  );
});

// 2. Malformed / unclosed / missing delimiter fallback preserves full Detailed without slicing
check('Malformed, unclosed, missing, or stub delimiters fall back cleanly without dropping Detailed', () => {
  const authoritative =
    'Your 7th lord Venus is placed in the 11th house alongside Mercury. Relationships deepen through shared friendships and candid communication during this Gochar cycle.';

  // Missing delimiter
  const missing = parseDualReadingOutput(authoritative);
  assert.equal(missing.parsed, false);
  assert.equal(missing.fallbackUsed, true);
  assert.equal(missing.detailedContent, authoritative);
  assert.equal(missing.simpleContent, null);
  assert.equal(missing.fallbackReason, 'delimiter_missing');

  // Unclosed delimiter
  const unclosed = parseDualReadingOutput(`${authoritative}\n\n${SIMPLE_READING_START_TAG}\nHalf finished simple text`);
  assert.equal(unclosed.parsed, false);
  assert.equal(unclosed.fallbackUsed, true);
  assert.equal(unclosed.detailedContent, authoritative);
  assert.equal(unclosed.simpleContent, null);
  assert.equal(unclosed.fallbackReason, 'malformed_or_unclosed_delimiter');
  assert.ok(!unclosed.detailedContent.includes('SIMPLE_READING'));

  // Stub/too-short companion
  const stub = parseDualReadingOutput(
    `${authoritative}\n\n${SIMPLE_READING_START_TAG}\nToo short.\n${SIMPLE_READING_END_TAG}`
  );
  assert.equal(stub.parsed, false);
  assert.equal(stub.fallbackUsed, true);
  assert.equal(stub.detailedContent, authoritative);
  assert.equal(stub.simpleContent, null);
  assert.equal(stub.fallbackReason, 'simple_too_short');

  // Identical duplicate guard
  const dup = parseDualReadingOutput(
    `${authoritative}\n\n${SIMPLE_READING_START_TAG}\n${authoritative}\n${SIMPLE_READING_END_TAG}`
  );
  assert.equal(dup.parsed, false);
  assert.equal(dup.simpleContent, null);
  assert.equal(dup.fallbackReason, 'simple_identical_to_detailed');
});

// 3. Streaming delimiter detection & stripping
check('Streaming holdback detects and strips SIMPLE_READING tags cleanly', () => {
  const partial = `Detailed prose line.\n\n${SIMPLE_READING_START_TAG}\nDraft simple text`;
  const idx = findSimpleReadingTagIndex(partial);
  assert.ok(idx > 0);
  const stripped = stripSimpleReadingBlock(partial);
  assert.equal(stripped, 'Detailed prose line.');
  assert.ok(!stripped.includes('SIMPLE_READING'));
  assert.ok(!stripped.includes('Draft simple text'));
});

// 4. Default mode & historical message honest fallback (never slices last paragraph)
check('Default mode is detailed and historical messages without simple_content show honest notice', () => {
  assert.equal(DEFAULT_READING_MODE, 'detailed');
  assert.equal(normalizeReadingMode(undefined), 'detailed');
  assert.equal(normalizeReadingMode('simple'), 'simple');
  assert.equal(normalizeReadingMode('invalid'), 'detailed');

  const histDetailed = 'Paragraph one of classical analysis.\n\nParagraph two final conclusion.';
  const histSimpleView = resolveDisplayedReading({
    detailedContent: histDetailed,
    simpleContent: null,
    requestedMode: 'simple',
  });
  assert.equal(histSimpleView.effectiveMode, 'detailed');
  assert.equal(histSimpleView.text, histDetailed); // Full text preserved, never sliced!
  assert.equal(histSimpleView.hasSimpleReading, false);
  assert.equal(histSimpleView.showUnavailableNotice, true);

  const dualSimple =
    'A warm, clear plain-English explanation of the same placements and timing so it feels grounded and approachable for everyday readers.';
  const dualView = resolveDisplayedReading({
    detailedContent: histDetailed,
    simpleContent: dualSimple,
    requestedMode: 'simple',
  });
  assert.equal(dualView.effectiveMode, 'simple');
  assert.equal(dualView.text, dualSimple);
  assert.equal(dualView.hasSimpleReading, true);
  assert.equal(dualView.showUnavailableNotice, false);
});

// 5. Prompt coordinates cleanly with enable_fluency_instructions & upholds ethics
check('Dual-reading prompt coordinates with enable_fluency_instructions and preserves ethical invariants', () => {
  const prompt = buildDualReadingPromptInstruction({
    fluencyInstructionsEnabled: true,
    languageSlug: 'Hindi',
  });
  assert.ok(prompt.includes('ONE authoritative astrological investigation'));
  assert.ok(prompt.includes('ZERO contradiction'));
  assert.ok(prompt.includes('20–30% longer than a brief final summary'));
  assert.ok(prompt.includes('enable_fluency') || prompt.includes('fluency adaptation rules'));
  assert.ok(prompt.includes('zero fear-mongering'));
  assert.ok(prompt.includes('Hindi'));
});

// 6. Server wiring: single investigation, V3 persistence w/ fallback, no billing weight change
check('Server runs single investigation with dual-reading wiring and zero billing weight edits', () => {
  const adaptiveSrc = read('server/services/adaptiveCiConsultation.ts');
  const directSrc = read('server/services/directCiConsultation.ts');
  const chatRouteSrc = read('server/routes/chat.ts');
  const appSrc = read('server/app.ts');
  const authSrc = read('server/middleware/auth.ts');

  assert.ok(adaptiveSrc.includes('buildDualReadingPromptInstruction'));
  assert.ok(adaptiveSrc.includes('parseDualReadingOutput'));
  assert.ok(adaptiveSrc.includes('findSimpleReadingTagIndex'));
  assert.ok(directSrc.includes('buildDualReadingPromptInstruction'));
  assert.ok(directSrc.includes('parseDualReadingOutput'));
  assert.ok(chatRouteSrc.includes('MESSAGE_SELECT_COLUMNS_V3'));
  assert.ok(chatRouteSrc.includes('simple_content, reading_mode_default'));
  assert.ok(chatRouteSrc.includes('dual_reading_telemetry'));
  assert.ok(chatRouteSrc.includes('billingWeightsChanged: false'));
  assert.ok(appSrc.includes('default_reading_mode'));
  assert.ok(authSrc.includes('default_reading_mode'));
  // Ensure only ONE call to runAdaptiveCiVedicConsultation & streamConsultationResponse
  assert.equal((chatRouteSrc.match(/streamConsultationResponse\(/g) || []).length, 1);
});

// 7. Frontend controls, instant free switch, historical notice, disclosure arrow & persistence
check('ChatWorkspace & MessageThread implement instant free Simple|Detailed toggle and honest fallback', () => {
  const wsSrc = read('components/app/ChatWorkspace.tsx');
  const mtSrc = read('components/app/MessageThread.tsx');

  assert.ok(wsSrc.includes("DEFAULT_READING_MODE_STORAGE_KEY = 'cc_default_reading_mode_v1'"));
  assert.ok(wsSrc.includes('handleChangeResponseMode'));
  assert.ok(wsSrc.includes('default_reading_mode: nextMode'));
  assert.ok(wsSrc.includes('aria-label="Reading mode"'));
  assert.ok(wsSrc.includes("responseLength: sendPillar === 'council' ? 'detailed' : responseLength"));
  // Verify no duplicate switcher or chat API call inside handleChangeResponseMode
  const handlerBlock = wsSrc.slice(
    wsSrc.indexOf('const handleChangeResponseMode = useCallback('),
    wsSrc.indexOf('const [pendingMemory, setPendingMemory]')
  );
  assert.ok(!handlerBlock.includes('/api/chat/'));
  assert.ok(!handlerBlock.includes('credits'));

  assert.ok(mtSrc.includes('resolveDisplayedReading'));
  assert.ok(mtSrc.includes('aria-label="Message reading mode"'));
  assert.ok(mtSrc.includes('Simple view unavailable for earlier responses'));
  assert.ok(mtSrc.includes('View technical analysis & grounding'));
  assert.ok(mtSrc.includes('min-h-0 overflow-y-auto overscroll-contain'));
});

// 8. Chat layout & scroll cleanup (ComposerTabStrip & ChatSidebar)
check('ComposerTabStrip removes 9-char forced ".." truncation and ChatSidebar fixes nested scrolling', () => {
  const tabSrc = read('components/app/ComposerTabStrip.tsx');
  const sidebarSrc = read('components/app/ChatSidebar.tsx');

  assert.ok(!tabSrc.includes('TAB_LABEL_MAX_CHARS = 9'));
  assert.ok(!tabSrc.includes('FIXED_DESKTOP_TAB_WIDTH = 108'));
  assert.ok(!tabSrc.includes('formatFixedTabLabel'));
  assert.ok(tabSrc.includes('pr-11'));
  assert.ok(tabSrc.includes('overflow-x-auto'));
  assert.ok(tabSrc.includes('bg-[#FFFFFF]'));
  assert.ok(tabSrc.includes('bg-[#EFEAE0]'));

  assert.ok(sidebarSrc.includes('flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-3'));
  assert.ok(sidebarSrc.includes('flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3 space-y-2.5'));
});

// 9. Migration 056 follows Migration 055, is idempotent, additive, and preserves RLS safety
check('Migration 056 is additive, idempotent, and documents preflight/verify SQL', () => {
  const mig = read('supabase/migrations/056_chat_dual_reading_modes.sql');
  assert.ok(mig.includes('ADD COLUMN IF NOT EXISTS simple_content text NULL'));
  assert.ok(mig.includes('ADD COLUMN IF NOT EXISTS reading_mode_default text NULL'));
  assert.ok(mig.includes("ADD COLUMN IF NOT EXISTS default_reading_mode text NOT NULL DEFAULT 'detailed'"));
  assert.ok(mig.includes('Preflight check'));
  assert.ok(mig.includes('Post-apply verify'));
  assert.ok(!/DROP TABLE|DROP COLUMN|TRUNCATE/i.test(mig));
});

console.log(`\nALL_PHASE_09_CHECKS_PASSED (${passed}/${passed})`);
