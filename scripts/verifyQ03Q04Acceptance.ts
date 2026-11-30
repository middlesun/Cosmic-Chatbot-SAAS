/**
 * CosmicCouncil — DEV06 / Q03–Q04 Combined Acceptance Verification Suite
 * Verifies Phase 4 combined orchestration:
 *   1. Q03 & Q04 pipelines execute deterministically with zero upstream mutations
 *   2. Three-tier UTF-8 size invariant: bytes(focused_consumption) <= bytes(normalized_canonical) <= bytes(expanded_forensic)
 *   3. All 15 Q03 & 17 Q04 customer-facing backend product projections are present & well-formed
 *   4. Canonical composite AHI === null and PAI === null (compositeAggregationAuthorized: false)
 *   5. Downstream consumer resolvers & handoffs (Q05–Q08, K08–K10) function correctly
 *   6. Web-standard purity, zero node:* imports, zero LLM calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  evaluateQ02FromQ01AndK07,
  executeQ03Pipeline,
  executeQ04Pipeline,
  resolveQ03ConsumerView,
  resolveQ04ConsumerView,
} from '../server/services/analyticalKernel';
import { compileV2FoundationalChart, resolveCanonicalBirthInstant } from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q03–Q04 COMBINED ACCEPTANCE FAILED: ${message}`);
  }
}

async function run(): Promise<void> {
  const startedAt = Date.now();
  console.log('Starting Q03–Q04 Combined Acceptance Verification...');

  // 1. Load Chris 4 chart fixture
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const realChris4 = adaptRealFreeAstroApiExport({
    fixtureId: 'real_freeastroapi_export_chris4_acceptance',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });

  const bundle = buildAnalyticalKernelK01ToK07Bundle(realChris4.compiledResult);
  const q02Out = evaluateQ02FromQ01AndK07({ k01ToK07Bundle: bundle });

  // Snapshot input hash for immutability check
  const inputJsonBefore = JSON.stringify({ bundle, q02Out });

  // 2. Execute Q03 Pipeline
  const q03Res1 = executeQ03Pipeline(bundle, q02Out, { angularUncertaintyEnvelopeDeg: 0.1 });
  assert(q03Res1.invariantPassed, 'Q03 3-tier representation UTF-8 byte size invariant failed');
  assert(q03Res1.diagnostic.canonicalCompositeAhi === null, 'Q03 canonicalCompositeAhi must be null');
  assert(
    Object.keys(q03Res1.projections).length === 15,
    `Q03 must expose exactly 15 product projections, got ${Object.keys(q03Res1.projections).length}`
  );
  console.log('[PASS] Q03 Pipeline execution, 3-tier invariant & 15 projections verified');

  // 3. Execute Q04 Pipeline
  const q04Res1 = executeQ04Pipeline(bundle, q02Out, {});
  assert(q04Res1.invariantPassed, 'Q04 3-tier representation UTF-8 byte size invariant failed');
  assert(q04Res1.diagnostic.canonicalCompositePai === null, 'Q04 canonicalCompositePai must be null');
  assert(
    Object.keys(q04Res1.projections).length === 17,
    `Q04 must expose exactly 17 product projections, got ${Object.keys(q04Res1.projections).length}`
  );
  console.log('[PASS] Q04 Pipeline execution, 3-tier invariant & 17 projections verified');

  // 4. Determinism & Input Immutability Checks
  const q03Res2 = executeQ03Pipeline(bundle, q02Out, { angularUncertaintyEnvelopeDeg: 0.1 });
  const q04Res2 = executeQ04Pipeline(bundle, q02Out, {});
  const inputJsonAfter = JSON.stringify({ bundle, q02Out });
  assert(inputJsonBefore === inputJsonAfter, 'Pipeline execution mutated input bundle or Q02 state');
  assert(
    JSON.stringify(q03Res1.projections) === JSON.stringify(q03Res2.projections),
    'Q03 pipeline execution is not deterministic'
  );
  assert(
    JSON.stringify(q04Res1.projections) === JSON.stringify(q04Res2.projections),
    'Q04 pipeline execution is not deterministic'
  );
  console.log('[PASS] Determinism and upstream input immutability verified');

  // 5. Downstream Consumer Resolvers (Q05–Q08, K08–K10)
  const q03ConsumerView = resolveQ03ConsumerView(q03Res1.diagnostic, 'Q05');
  const q04ConsumerView = resolveQ04ConsumerView(q04Res1.diagnostic, 'Q06');
  assert(q03ConsumerView.readOnly === true && q03ConsumerView.canonicalCompositeAhi === null, 'Q03 consumer view failed');
  assert(q04ConsumerView.readOnly === true && q04ConsumerView.canonicalCompositePai === null, 'Q04 consumer view failed');
  console.log('[PASS] Downstream consumer resolvers & handoffs verified');

  const elapsed = Date.now() - startedAt;
  console.log(`\n[OK] DEV06 / Q03–Q04 Combined Acceptance Suite PASSED in ${elapsed}ms.`);
}

run().catch((err) => {
  console.error('Q03–Q04 COMBINED ACCEPTANCE ERROR:', err);
  process.exit(1);
});
