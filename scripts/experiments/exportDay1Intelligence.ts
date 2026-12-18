/**
 * Day 1 Complete, Untruncated K06, K08, and K10 Intelligence Exporter.
 *
 * Exports for both `freeastroapi_chris4_v2` and `astroway_chris4` (chris4 horoscope):
 *   - scripts/experiments/output/day1_exports/<id>.k06_full.json
 *   - scripts/experiments/output/day1_exports/<id>.k08_full.json
 *   - scripts/experiments/output/day1_exports/<id>.k10_full.json
 *   - scripts/experiments/output/day1_exports/day1_manifest.json
 *
 * Preserves ALL actual existing findings, mechanisms, evidence references, qualifications,
 * adjudication reasoning, and functional expression pathways — zero new interpretations,
 * zero summarization, zero truncation. Resolves referenced `sharedCatalogs` IDs alongside
 * each export so the Vedic assistant has zero dangling references.
 *
 * Run:
 *   npx tsx scripts/experiments/exportDay1Intelligence.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK03K04Bundle,
  evaluateDev07K08K09Pipeline,
  evaluateK05ToK07FromK04Bundle,
  evaluateQ01FromK07Bundle,
  evaluateQ02FromQ01AndK07,
  evaluateQ03Q04CombinedPackage,
  evaluateQ05Q06CombinedPackage,
  evaluateQ07Q08CombinedPackage,
} from '../../server/services/analyticalKernel';
import { evaluateK10Adjudication } from '../../server/services/analyticalKernel/k10RefineEngine';
import {
  runChartIntelligenceNatalPipeline,
  type ChartIntelligenceNatalBundle,
} from '../../server/services/chartIntelligence';
import { buildFullCharterK10Propositions } from '../../server/services/chartIntelligence/dedupBuilder';
import { getBenchmarkFixtureEntry } from '../../server/services/workingNotes/fixtureRegistry';
import {
  compileV2FoundationalChart,
  prepareLayerCAnalyticalInput,
  resolveCanonicalBirthInstant,
} from '../../server/services/v2Engine';

const TARGET_DATE_ISO = '2026-12-15';
const OUT_DIR = path.resolve(process.cwd(), 'scripts/experiments/output');
const EXPORT_DIR = path.join(OUT_DIR, 'day1_exports');

type Rec = Record<string, unknown>;

function resolveNatalEngine(fixtureKey: 'freeastroapi_chris4_v2' | 'astroway_chris4') {
  const entry = getBenchmarkFixtureEntry(fixtureKey);
  if (!entry) throw new Error(`Missing fixture ${fixtureKey}`);
  if (entry.executionKind === 'saved_profile_bridge') {
    const bundle: ChartIntelligenceNatalBundle = runChartIntelligenceNatalPipeline(entry.bridgeInput, {
      productionLean: false,
      laboratoryActive: true,
    });
    const k10 = evaluateK10Adjudication({
      k01ToK07: bundle.k01ToK07!,
      q07q08: bundle.q07q08!,
      k08Deliverability: bundle.k08!,
      propositions: buildFullCharterK10Propositions(bundle.k01ToK07!, bundle.k08!),
      maxFollowUpGapsPerProposition: 4,
    });
    return { k01ToK07: bundle.k01ToK07!, k08: bundle.k08!, k10 };
  }

  const instant = resolveCanonicalBirthInstant(entry.canonicalInput);
  const compiled = compileV2FoundationalChart({
    instant,
    astroWayRaw: entry.layerA,
    options: {
      targetDateIso: TARGET_DATE_ISO,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const layerCInput = prepareLayerCAnalyticalInput(compiled);
  const k01ToK04 = buildAnalyticalKernelK03K04Bundle(layerCInput, {
    productionLean: false,
    laboratoryActive: true,
  });
  const k01ToK07 = evaluateK05ToK07FromK04Bundle(k01ToK04, {
    productionLean: false,
    laboratoryActive: true,
  });
  const q01 = evaluateQ01FromK07Bundle(k01ToK07, {
    productionLean: false,
    laboratoryActive: true,
  });
  const q02 = evaluateQ02FromQ01AndK07({
    k01ToK07Bundle: k01ToK07,
    q01Output: q01,
    productionLean: false,
    laboratoryActive: true,
  });
  const q03q04 = evaluateQ03Q04CombinedPackage(k01ToK07, q02, {
    q03Options: { productionLean: false, laboratoryActive: true },
    q04Options: { productionLean: false, laboratoryActive: true },
  });
  const q05q06 = evaluateQ05Q06CombinedPackage(
    k01ToK07,
    q02,
    q03q04.q03.diagnostic,
    q03q04.q04.diagnostic,
    { productionLean: false, laboratoryActive: true }
  );
  const q07q08 = evaluateQ07Q08CombinedPackage({
    k01ToK07Bundle: k01ToK07,
    q02Output: q02,
    q01Output: q01,
    q03Output: q03q04.q03.diagnostic,
    q04Output: q03q04.q04.diagnostic,
    q05q06Output: q05q06,
    options: { birthInstant: instant, productionLean: false, laboratoryActive: true },
  });
  const k08k09 = evaluateDev07K08K09Pipeline({
    k01ToK07Bundle: k01ToK07,
    q07q08Output: q07q08,
    options: { referenceDateIso: TARGET_DATE_ISO, productionLean: false, laboratoryActive: true },
  });
  const k10 = evaluateK10Adjudication({
    k01ToK07,
    q07q08,
    k08Deliverability: k08k09.k08Deliverability,
    propositions: buildFullCharterK10Propositions(k01ToK07, k08k09.k08Deliverability),
    maxFollowUpGapsPerProposition: 4,
  });
  return { k01ToK07, k08: k08k09.k08Deliverability, k10 };
}

function collectReferencedCatalogEntries(payload: unknown, sharedCatalogs: Rec): Rec {
  const text = JSON.stringify(payload);
  const resolved: Rec = {};
  for (const [catName, catObj] of Object.entries(sharedCatalogs)) {
    if (!catObj || typeof catObj !== 'object' || Array.isArray(catObj)) continue;
    const hits: Rec = {};
    for (const [k, v] of Object.entries(catObj as Rec)) {
      if (text.includes(`"${k}"`)) hits[k] = v;
    }
    if (Object.keys(hits).length > 0) resolved[catName] = hits;
  }
  return resolved;
}

function main() {
  fs.mkdirSync(EXPORT_DIR, { recursive: true });

  const specs = [
    {
      id: 'chris4-faa',
      fixtureKey: 'freeastroapi_chris4_v2' as const,
      natalFile: 'freeastroapi_chris4_v2.full_natal.json',
      microMd: 'scripts/experiments/output/chris4-faa.micro.md',
      fullMd: 'scripts/experiments/output/chris4-faa.full.md',
    },
    {
      id: 'chris4-aw',
      fixtureKey: 'astroway_chris4' as const,
      natalFile: 'astroway_chris4.full_natal.json',
      microMd: 'scripts/experiments/output/chris4-aw.micro.md',
      fullMd: 'scripts/experiments/output/chris4-aw.full.md',
    },
  ];

  const manifest: Rec = {
    generatedAtUtc: new Date().toISOString(),
    scope: 'Day 1 complete untruncated K06, K08, and K10 exports (raw engine outputs + dedup projections + resolved catalogs)',
    epistemicNote: 'Zero new interpretations, zero summarization, zero truncation. All existing findings, mechanisms, evidence references, qualifications, adjudication reasoning, and functional expression pathways preserved verbatim.',
    exports: {},
  };

  for (const spec of specs) {
    const natalDoc = JSON.parse(fs.readFileSync(path.join(OUT_DIR, spec.natalFile), 'utf8')) as Rec;
    const sharedCatalogs = (natalDoc.sharedCatalogs ?? {}) as Rec;
    const { k01ToK07, k08, k10 } = resolveNatalEngine(spec.fixtureKey);

    // K06 COMPLETE (raw engine k06Structural — includes houseRecords, findings, collectivePlanetaryCores,
    // houseInterconnectionMatrix, qualifications, evidenceRefs — untruncated + dedup comparison)
    const k06Raw = k01ToK07.k06Structural;
    const k06Dedup = (natalDoc.relationalAndStructural as Rec).k06StructuralArchitecture;
    const k06Export = {
      exportId: `${spec.id}.k06_full`,
      fixtureKey: spec.fixtureKey,
      source: 'authoritative_engine_k06Structural_untruncated',
      counts: {
        rawFindingsCount: k06Raw.findings.length,
        dedupFindingsCount: (k06Dedup as Rec).structuralFindingsRestoredCount,
        houseRecordsCount: k06Raw.natalStructuralSignature?.houseArchitecture?.houseRecords?.length ?? 0,
      },
      rawK06Structural: k06Raw,
      dedupK06Projection: k06Dedup,
      referencedSharedCatalogs: collectReferencedCatalogEntries(k06Dedup, sharedCatalogs),
    };

    // K08 COMPLETE (raw engine k08Deliverability — all 9 domains, houseDeliverabilityProfiles,
    // planetaryResponsibilityProfiles, configurationDeliverabilityRecords, functionalExpressionPathways — untruncated)
    const k08Dedup = natalDoc.deliverabilityAndDomains;
    const k08Export = {
      exportId: `${spec.id}.k08_full`,
      fixtureKey: spec.fixtureKey,
      source: 'authoritative_engine_k08Deliverability_untruncated',
      counts: {
        domainsCount: Object.keys(k08.domainDeliverability).length,
        houseProfilesCount: Object.keys(k08.houseDeliverabilityProfiles).length,
        planetaryResponsibilitiesCount: k08.planetaryResponsibilityProfiles.length,
        configurationDeliverabilityRecordsCount: k08.configurationDeliverabilityRecords.length,
        functionalExpressionPathwaysCount: k08.functionalExpressionPathways.length,
      },
      rawK08Deliverability: k08,
      dedupK08Projection: k08Dedup,
      referencedSharedCatalogs: collectReferencedCatalogEntries(k08Dedup, sharedCatalogs),
    };

    // K10 COMPLETE (raw engine evaluateK10Adjudication — every proposition, REFINE verdict,
    // adjudication reasoning, evidence references, contradictions, challenges, lineage dedup, followUpGaps — untruncated)
    const k10Dedup = natalDoc.natalK10Complete;
    const k10Export = {
      exportId: `${spec.id}.k10_full`,
      fixtureKey: spec.fixtureKey,
      source: 'authoritative_engine_k10Adjudication_untruncated',
      counts: {
        rawPropositionResultsCount: k10.propositionResults.length,
        dedupPropositionsCount: (k10Dedup as Rec).propositionsCount,
        k10FindingCatalogCount: Object.keys(((k10Dedup as Rec).k10FindingCatalog ?? {}) as Rec).length,
      },
      rawK10Adjudication: k10,
      dedupK10Projection: k10Dedup,
      referencedSharedCatalogs: collectReferencedCatalogEntries(k10Dedup, sharedCatalogs),
    };

    const k06Path = path.join(EXPORT_DIR, `${spec.id}.k06_full.json`);
    const k08Path = path.join(EXPORT_DIR, `${spec.id}.k08_full.json`);
    const k10Path = path.join(EXPORT_DIR, `${spec.id}.k10_full.json`);

    fs.writeFileSync(k06Path, JSON.stringify(k06Export, null, 2));
    fs.writeFileSync(k08Path, JSON.stringify(k08Export, null, 2));
    fs.writeFileSync(k10Path, JSON.stringify(k10Export, null, 2));

    (manifest.exports as Rec)[spec.id] = {
      fixtureKey: spec.fixtureKey,
      k06File: path.relative(process.cwd(), k06Path),
      k06Bytes: fs.statSync(k06Path).size,
      k06Counts: k06Export.counts,
      k08File: path.relative(process.cwd(), k08Path),
      k08Bytes: fs.statSync(k08Path).size,
      k08Counts: k08Export.counts,
      k10File: path.relative(process.cwd(), k10Path),
      k10Bytes: fs.statSync(k10Path).size,
      k10Counts: k10Export.counts,
      correctedMicroMd: spec.microMd,
      correctedMicroMdBytes: fs.statSync(path.resolve(process.cwd(), spec.microMd)).size,
      correctedFullMd: spec.fullMd,
      correctedFullMdBytes: fs.statSync(path.resolve(process.cwd(), spec.fullMd)).size,
    };
  }

  const manifestPath = path.join(EXPORT_DIR, 'day1_manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(JSON.stringify(manifest, null, 2));
}

main();
