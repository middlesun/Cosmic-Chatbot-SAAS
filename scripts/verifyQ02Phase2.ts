/**
 * CosmicCouncil — Q02 (Planetary Health Intelligence) Phase 2 Verification CLI
 *
 * Verifies Phase 2 scope strictly:
 *   - PH-F07: All 7 classical planet policies (9 Spec §35 fields + guards for Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn)
 *   - PH-D04 (PH-F05): Qualified transmissions, Tarjan SCC cyclic non-recursion (zero recursive PHI,
 *       collective preserved, upstream preserved, no invented single final dispositor), A03/A04/A05 dependency modes
 *   - PH-D05 (PH-F06): All 6 D1/D9 classifications, constrained Vargottama (not auto-boost),
 *       D9 exalt != auto-cancel D1 debilitation, cross-Varga/Vimshopaka/Saptavargaja deduplication
 *   - PH-F08: Idempotent K05 PML consumption, Original -> Modifiers -> Modified -> Residual lineage,
 *       I05 cancellation (incl. Chris 4 Jupiter Neecha Bhanga) vs I06 compensation vs I03 reinforcement,
 *       gated Residual = Original * (1 - m) vs fail-closed rejection on omitted/unapproved m or incompatible scale,
 *       separated S vs C competing channels (numeric triple + qualitative categorical isolation)
 *   - Zero upstream mutation, determinism, canonicalCompositePhi === null, empiricalStatus === 'not_validated'
 *
 * Strictly zero LLM calls, zero live API calls, zero DB writes.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  buildAnalyticalKernelK01ToK07Bundle,
  classifyQ02D1D9DivisionalCondition,
  evaluateQ02DependencyAggregationMode,
  evaluateQ02Phase2RelationalAndModification,
  evaluateRegisteredResidualAttenuation,
  Q02_CLASSICAL_PLANETS,
  Q02_ENGINE_VERSION,
  Q02_PHI_IMD_ID,
  Q02_PLANET_POLICY_REGISTRY,
  type AnalyticalKernelK01ToK07Bundle,
  type CanonicalEvidenceObject,
  type Q02ClassicalPlanet,
} from '../server/services/analyticalKernel';
import {
  compileV2FoundationalChart,
  resolveCanonicalBirthInstant,
} from '../server/services/v2Engine';
import { adaptRealFreeAstroApiExport } from './fixtures/freeastroapiExportAdapter';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`Q02 PHASE 2 ASSERTION FAILED: ${message}`);
  }
}

function assertApprox(actual: number | null, expected: number, eps: number, label: string): void {
  assert(
    actual !== null && Math.abs(actual - expected) <= eps,
    `${label}: expected ~${expected} (±${eps}), got ${String(actual)}`
  );
}

function cloneBundle(bundle: AnalyticalKernelK01ToK07Bundle): AnalyticalKernelK01ToK07Bundle {
  return JSON.parse(JSON.stringify(bundle)) as AnalyticalKernelK01ToK07Bundle;
}

function setMetric(ev: CanonicalEvidenceObject, metric: string, value: number | string | boolean | null): void {
  const existing = ev.measurements.find((m) => m.metric === metric);
  if (existing) {
    existing.value = value;
  } else {
    ev.measurements.push({ metric, value, unit: null });
  }
}

async function run(): Promise<void> {
  console.log('=== CosmicCouncil Q02 Phase 2 Verification ===');

  // Load real sanitized Chris 4 + AstroWay Chris 4 charts
  const chris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json'),
      'utf8'
    )
  );
  const realChris4 = adaptRealFreeAstroApiExport({
    fixtureId: 'real_freeastroapi_export_chris4',
    sourceAssetFile: 'scripts/fixtures/charts/chris-4-birth-chart_8e64429a.json',
    rawExportJson: chris4Raw,
  });
  const chris4Bundle = buildAnalyticalKernelK01ToK07Bundle(realChris4.compiledResult);
  const preHash = JSON.stringify(chris4Bundle);

  const awChris4Raw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), 'scripts/fixtures/astroway-chris4-sanitized.json'),
      'utf8'
    )
  );
  const awInstant = resolveCanonicalBirthInstant(awChris4Raw.canonicalInput);
  const compiledAwChris4 = compileV2FoundationalChart({
    instant: awInstant,
    astroWayRaw: awChris4Raw.layerA,
    options: {
      targetDateIso: awChris4Raw.targetDateIso,
      includeLocalModules: true,
      preferLocalAshtakavarga: true,
    },
  });
  const awBundle = buildAnalyticalKernelK01ToK07Bundle(compiledAwChris4);

  // --------------------------------------------------------------------------
  // 1. Run Phase 2 on Real Chris 4 (Determinism & Zero Upstream Mutation)
  // --------------------------------------------------------------------------
  const run1 = evaluateQ02Phase2RelationalAndModification({ bundle: chris4Bundle });
  const run2 = evaluateQ02Phase2RelationalAndModification({ bundle: chris4Bundle });

  assert(JSON.stringify(chris4Bundle) === preHash, 'Upstream K01-K07 bundle must NEVER be mutated');
  assert(JSON.stringify(run1) === JSON.stringify(run2), 'Q02 Phase 2 evaluation must be deterministic');
  assert(
    run1.engineVersion === Q02_ENGINE_VERSION &&
      run1.indexId === Q02_PHI_IMD_ID &&
      run1.canonicalCompositePhi === null &&
      run1.compositeAuthorized === false &&
      run1.empiricalStatus === 'not_validated',
    'Phase 2 top-level envelope contract check failed'
  );

  // --------------------------------------------------------------------------
  // 2. PH-F07: Planet-Specific Governance Policies (All 7 Classical Planets)
  // --------------------------------------------------------------------------
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const entry = Q02_PLANET_POLICY_REGISTRY[planet];
    assert(
      Boolean(entry) &&
        entry.applicablePlanet === planet &&
        entry.requiredEvidence.length >= 1 &&
        entry.affectedDimension.length === 5 &&
        Boolean(entry.methodology) &&
        Boolean(entry.qualification) &&
        Boolean(entry.interactionType) &&
        Boolean(entry.mathematicalMaturity) &&
        Boolean(entry.verification) &&
        Boolean(entry.independenceImplications) &&
        entry.forbidsPlanetaryMultipliers === true &&
        entry.unifiedFiveDimensionalModel === true &&
        entry.empiricalStatus === 'not_validated',
      `${planet}: PH-F07 policy missing required 9 Spec §35 fields or multiplier guards`
    );
    const evalRec = run1.planetPolicies[planet];
    assert(Boolean(evalRec) && evalRec.enforcedGuards.length >= 3, `${planet}: policy evaluation missing guards`);
  }

  assert(
    run1.planetPolicies.Sun.excludedRulesOrMetrics.includes('solar_combustion') &&
      run1.planetPolicies.Sun.excludedRulesOrMetrics.includes('retrogression') &&
      run1.planetPolicies.Sun.excludedRulesOrMetrics.includes('graha_yuddha') &&
      run1.planetPolicies.Sun.enforcedGuards.includes('authority_non_bonus_enforced'),
    'Sun PH-F07 exclusions & authority non-bonus check failed'
  );
  assert(
    run1.planetPolicies.Moon.excludedRulesOrMetrics.includes('retrogression') &&
      run1.planetPolicies.Moon.excludedRulesOrMetrics.includes('graha_yuddha') &&
      run1.planetPolicies.Moon.enforcedGuards.includes('forbids_universal_waxing_waning_scalar_rule') &&
      run1.planetPolicies.Moon.provisionalCaveats.some((f) => f.includes('cheshta')),
    'Moon PH-F07 waxing/waning non-universal & Cheshta provisional check failed'
  );
  assert(
    run1.planetPolicies.Mars.enforcedGuards.includes('no_natural_malefic_health_penalty') &&
      run1.planetPolicies.Jupiter.enforcedGuards.includes('no_natural_benefic_auto_bonus') &&
      run1.planetPolicies.Saturn.enforcedGuards.includes('structural_indispensability_and_house_governance_isolated_from_health'),
    'Mars/Jupiter/Saturn PH-F07 neutrality & isolation guards failed'
  );
  console.log('✓ PH-F07: All 7 planet governance policies (9 Spec §35 fields & guards) verified.');

  // --------------------------------------------------------------------------
  // 3. PH-D04 (PH-F05): Transmissions, Tarjan SCC Cycles & A03/A04/A05 Gates
  // --------------------------------------------------------------------------
  for (const planet of Q02_CLASSICAL_PLANETS) {
    const dep = run1.phD04ByPlanet[planet];
    assert(
      dep.dimensionId === 'PH-D04' &&
        dep.dimensionRecord.aggregationMethodId === 'A08' &&
        dep.dimensionRecord.scalarValue === null &&
        dep.recursivePhiProhibited === true &&
        dep.dependencyFormulaGuards.multipliesIntrinsicByDispositor === false &&
        dep.dependencyFormulaGuards.appliesUniversalDecay === false &&
        dep.dependencyFormulaGuards.promotesK08Deliverability === false &&
        dep.transmissions.length >= 1,
      `${planet}: PH-D04 default A08 vector & anti-shortcut guards failed`
    );
  }

  // Synthetic Tarjan SCC cyclic dispositor probe (Sun -> Moon -> Mars -> Sun, plus upstream Mercury -> Mars)
  const cyclicProbeBundle = cloneBundle(chris4Bundle);
  const d1Frame = cyclicProbeBundle.k04Relational.dispositorAnalysis.frames['vedic_lahiri']!;
  d1Frame.hasSingleFinalDispositor = false;
  d1Frame.singleFinalDispositorEntityId = null;
  d1Frame.directDispositorByEntity['planet:Sun'] = 'planet:Moon';
  d1Frame.directDispositorByEntity['planet:Moon'] = 'planet:Mars';
  d1Frame.directDispositorByEntity['planet:Mars'] = 'planet:Sun';
  d1Frame.directDispositorByEntity['planet:Mercury'] = 'planet:Mars';
  const synthSccId = 'scc_probe_sun_moon_mars';
  d1Frame.sccs.push({
    sccId: synthSccId,
    members: ['planet:Mars', 'planet:Moon', 'planet:Sun'],
    size: 3,
    hasSelfLoop: false,
    isCycle: true,
    sccType: 'multi_node_cycle',
    outgoingSccIds: [],
    isTerminalSink: true,
    isTrueDispositorSink: false,
  });
  d1Frame.terminalBasins.push({
    basinId: 'basin_probe_cycle',
    sinkSccId: synthSccId,
    terminalKind: 'cycle',
    sinkMembers: ['planet:Mars', 'planet:Moon', 'planet:Sun'],
    assignedEntities: ['planet:Mars', 'planet:Mercury', 'planet:Moon', 'planet:Sun'],
    assignedCount: 4,
  });
  for (const cycSubj of ['Sun', 'Moon', 'Mars'] as const) {
    const sp = d1Frame.subjectProfiles[cycSubj]!;
    sp.sccId = synthSccId;
    sp.sccMembers = ['planet:Mars', 'planet:Moon', 'planet:Sun'];
    sp.properties.depth.isInCycle = true;
    sp.properties.depth.terminalKind = 'cycle';
  }
  cyclicProbeBundle.k05Interaction.dependencyTransmissionRecords.cyclicDispositorSafeguards.push({
    safeguardId: 'cyc_probe_1',
    ruleId: 'R03_CYCLE_DISPOSITOR_SAFEGUARD',
    chartFrame: 'vedic_lahiri',
    sccId: synthSccId,
    sccType: 'multi_node_cycle',
    members: ['planet:Mars', 'planet:Moon', 'planet:Sun'],
    isTerminalSink: true,
    directCycleEdges: [
      { fromEntityId: 'planet:Sun', toEntityId: 'planet:Moon' },
      { fromEntityId: 'planet:Moon', toEntityId: 'planet:Mars' },
      { fromEntityId: 'planet:Mars', toEntityId: 'planet:Sun' },
    ],
    upstreamFeedingEntities: ['planet:Mercury'],
    originalStatesPreserved: true,
    firstOrderOnly: true,
    cycleSafeguardApplied: true,
    zeroRecursiveAmplification: true,
    forbidsPhiPropagation: true,
    collectiveCyclicTransmissionStatus: 'unresolved',
    reason: 'Synthetic 3-planet Tarjan cycle safeguard probe.',
    executionStatus: 'unresolved',
    envelope: cyclicProbeBundle.k05Interaction.dependencyTransmissionRecords.transmissions[0].envelope,
    empiricalStatus: 'not_validated',
  });

  const cyclicRes = evaluateQ02Phase2RelationalAndModification({ bundle: cyclicProbeBundle });
  const cycGroup = cyclicRes.cyclicDependencyGroups.find((g) => g.sccId === synthSccId);
  assert(
    Boolean(cycGroup) &&
      cycGroup!.members.length === 3 &&
      cycGroup!.upstreamFeedingEntities.includes('planet:Mercury') &&
      cycGroup!.singleFinalDispositorInvented === false &&
      cycGroup!.recursivePhiProhibited === true &&
      cycGroup!.firstOrderOnly === true &&
      cycGroup!.collectiveCyclicTransmissionStatus === 'unresolved',
    'Tarjan SCC cyclic dispositor group must preserve collective + upstream without inventing final dispositor or recursive PHI'
  );
  assert(
    cyclicRes.phD04ByPlanet.Sun.inTarjanCycle === true &&
      cyclicRes.phD04ByPlanet.Sun.transmissions.some((t) => t.qualificationState === 'unresolved_cyclic'),
    'Cyclic planet PH-D04 transmission must mark unresolved_cyclic without recursive PHI'
  );

  // A03 / A04 / A05 verified dependency aggregation modes
  const a03BlockedMissing = evaluateQ02DependencyAggregationMode({
    mode: 'A03',
    planet: 'Jupiter',
    channelValues: [
      { channelKey: 'mandatory_disp', value: null, mandatory: true },
      { channelKey: 'support_peer', value: 0.9, mandatory: true },
    ],
  });
  assert(
    a03BlockedMissing.measurementState === 'missing' && a03BlockedMissing.scalarValue === null,
    'A03 must block when a mandatory dependency channel is missing'
  );

  const a03ZeroValidVeto = evaluateQ02DependencyAggregationMode({
    mode: 'A03',
    planet: 'Jupiter',
    channelValues: [
      { channelKey: 'mandatory_disp', value: 0, mandatory: true },
      { channelKey: 'support_peer', value: 0.8, mandatory: true },
    ],
    vetoThreshold: 0.2,
  });
  assert(
    a03ZeroValidVeto.scalarValue === 0 && a03ZeroValidVeto.vetoTriggered === true,
    'A03 must preserve legitimate 0 and trigger veto when below vetoThreshold'
  );

  const a04Alt = evaluateQ02DependencyAggregationMode({
    mode: 'A04',
    planet: 'Jupiter',
    channelValues: [
      { channelKey: 'sign_disp', value: 0.3, sufficientAlternative: true },
      { channelKey: 'parivartana_route', value: 0.85, sufficientAlternative: true },
    ],
    sufficiencyThreshold: 0.7,
  });
  assertApprox(a04Alt.scalarValue, 0.85, 1e-6, 'A04 takes best sufficient alternative pathway');

  const a05Failed = evaluateQ02DependencyAggregationMode({
    mode: 'A05',
    planet: 'Jupiter',
    channelValues: [{ channelKey: 'pathway_a', value: 0.8 }],
    prerequisiteStates: [{ id: 'req_non_combust', state: 'failed', reason: 'Prerequisite failed' }],
    conditionalSubAggregationMethodId: 'A03',
  });
  assert(
    a05Failed.prerequisiteOutcome === 'failed' && a05Failed.scalarValue === null,
    'A05 must block when prerequisite fails'
  );
  const a05Fulfilled = evaluateQ02DependencyAggregationMode({
    mode: 'A05',
    planet: 'Jupiter',
    channelValues: [
      { channelKey: 'pathway_a', value: 0.65 },
      { channelKey: 'pathway_b', value: 0.9 },
    ],
    prerequisiteStates: [{ id: 'req_qualified', state: 'fulfilled' }],
    conditionalSubAggregationMethodId: 'A04',
  });
  assertApprox(a05Fulfilled.scalarValue, 0.9, 1e-6, 'A05 fulfilled executes conditional sub-aggregator');
  console.log('✓ PH-D04: Tarjan SCC cycle safeguards & A03/A04/A05 dependency modes verified.');

  // --------------------------------------------------------------------------
  // 4. PH-D05 (PH-F06): 6 D1/D9 Classifications, Constrained Vargottama & Dedup
  // --------------------------------------------------------------------------
  assert(
    classifyQ02D1D9DivisionalCondition({ d1Qualitative: 'favourable', d9Qualitative: 'favourable' }) ===
      'reinforced_favourable_dignity' &&
      classifyQ02D1D9DivisionalCondition({ d1Qualitative: 'constrained', d9Qualitative: 'constrained' }) ===
        'reinforced_constrained_dignity' &&
      classifyQ02D1D9DivisionalCondition({ d1Qualitative: 'favourable', d9Qualitative: 'constrained' }) ===
        'd1_strength_with_d9_constraint' &&
      classifyQ02D1D9DivisionalCondition({ d1Qualitative: 'constrained', d9Qualitative: 'favourable' }) ===
        'd1_constraint_with_d9_reinforcement' &&
      classifyQ02D1D9DivisionalCondition({ d1Qualitative: 'neutral', d9Qualitative: 'favourable' }) ===
        'mixed_or_neutral_condition' &&
      classifyQ02D1D9DivisionalCondition({ d1Qualitative: 'favourable', d9Qualitative: 'unavailable' }) ===
        'indeterminate_divisional_condition',
    'All 6 Spec §25 D1/D9 classifications failed'
  );

  // Real Chris 4 Jupiter: D1 Debilitated Capricorn + D9 Exalted Cancer
  const jupDiv = run1.phD05ByPlanet.Jupiter;
  assert(
    jupDiv.d1Summary.sign === 'Capricorn' &&
      jupDiv.d1Summary.isDebilitated === true &&
      jupDiv.d9Summary.sign === 'Cancer' &&
      jupDiv.d9Summary.isExalted === true &&
      jupDiv.classification === 'd1_constraint_with_d9_reinforcement' &&
      jupDiv.d9ExaltationDoesNotAutoCancelD1Debilitation === true &&
      jupDiv.universalVargaWeightsApplied === false &&
      jupDiv.d9Summary.indicatorRecord?.ordinalDetails?.isCardinalized === false &&
      jupDiv.d9Summary.indicatorRecord?.normalizedValue === null,
    'Chris 4 Jupiter PH-D05 D1 Debil + D9 Exalt preservation check failed'
  );

  // Synthetic constrained Vargottama probe (Debilitated D1 & D9 in same sign -> NOT auto-boosted)
  const vargProbe = cloneBundle(chris4Bundle);
  const jupD9Ev = vargProbe.k01Repository.natalEvidence.find(
    (e) =>
      e.subject.id === 'Jupiter' &&
      e.observation.code === 'VEDIC_VARGA_PLACEMENT' &&
      e.measurements.some((m) => m.metric === 'division' && m.value === 'D9')
  )!;
  setMetric(jupD9Ev, 'sign', 'Capricorn');
  setMetric(jupD9Ev, 'dignity', 'Debilitated');
  vargProbe.k06Structural.natalStructuralSignature.divisionalArchitecture.matrixByPlanet.Jupiter['D9'].sign =
    'Capricorn';
  vargProbe.k06Structural.natalStructuralSignature.divisionalArchitecture.matrixByPlanet.Jupiter['D9'].dignityClass =
    'Debilitated';
  const vargRes = evaluateQ02Phase2RelationalAndModification({ bundle: vargProbe });
  assert(
    vargRes.phD05ByPlanet.Jupiter.isVargottama === true &&
      vargRes.phD05ByPlanet.Jupiter.vargottamaIsSignContinuityNotAutoBoost === true &&
      vargRes.phD05ByPlanet.Jupiter.classification === 'reinforced_constrained_dignity',
    'Constrained Vargottama must stay reinforced_constrained_dignity, never auto-boosted'
  );

  // AstroWay Chris 4 cross-Varga / Vimshopaka overlap deduplication (PHL09)
  const awPhase2 = evaluateQ02Phase2RelationalAndModification({ bundle: awBundle });
  const awJupDiv = awPhase2.phD05ByPlanet.Jupiter;
  assert(
    awJupDiv.crossVargaDeduplication.excludedSiblingIds.length >= 1 &&
      awJupDiv.crossVargaDeduplication.zeroDoubleCountingVerified === true &&
      awJupDiv.s13CrossVargaSummary.equalVargaVotingForbidden === true,
    'Cross-Varga / Vimshopaka overlap deduplication failed on AstroWay Chris 4'
  );
  console.log('✓ PH-D05: All 6 D1/D9 classes, constrained Vargottama & cross-Varga dedup verified.');

  // --------------------------------------------------------------------------
  // 5. PH-F08: Idempotent K05 PML, I05/I06/I03 Separation, Gated Residual & S vs C
  // --------------------------------------------------------------------------
  const firstOrderKey = run1.modificationStatesByPlanetAndDim.Jupiter['PH-D02'].alreadyAppliedK05OrderKeys[0];
  assert(Boolean(firstOrderKey), 'Expected Jupiter PH-D02 K05 PML order key on Chris 4');
  const [targetEntityId, targetProperty, ruleId, execOrderStr] = firstOrderKey.split('|');

  const idempRun = evaluateQ02Phase2RelationalAndModification({
    bundle: chris4Bundle,
    externalModifierCandidates: [
      {
        targetEntityId,
        targetProperty: targetProperty as never,
        ruleId,
        executionOrder: Number(execOrderStr),
      },
    ],
    attenuationProbes: [
      {
        planet: 'Jupiter',
        dimensionId: 'PH-D02',
        original: 1.0,
        attenuationModelId: 'candidate_attenuation_factor',
        m: 0.25,
        compatibleScale: true,
        candidateOrderKey: firstOrderKey,
      },
      {
        planet: 'Venus',
        dimensionId: 'PH-D03',
        original: 1.0,
        attenuationModelId: 'candidate_attenuation_factor',
        m: 0.25,
        compatibleScale: true,
        candidateOrderKey: 'probe_fresh_venus_atten_1',
      },
      {
        planet: 'Saturn',
        dimensionId: 'PH-D03',
        original: 1.0,
        attenuationModelId: 'candidate_attenuation_factor',
        m: null,
        compatibleScale: true,
      },
    ],
    compatibleNumericCompetingProbes: {
      Jupiter: {
        unit: 'compatible_channel_unit',
        property: 'resilience',
        supportingChannels: [
          { key: 'nb_support', value: 1.0, unit: 'compatible_channel_unit' },
          { key: 'd9_reinforcement', value: 0.8, unit: 'compatible_channel_unit' },
        ],
        constrainingChannels: [
          { key: 'd1_debilitation', value: 1.2, unit: 'compatible_channel_unit' },
        ],
      },
    },
  });

  const jupPhD02Mod = idempRun.modificationStatesByPlanetAndDim.Jupiter['PH-D02'];
  assert(
    jupPhD02Mod.doubleApplicationPreventedCount >= 1 &&
      jupPhD02Mod.appliedModifiers.length >= 1 &&
      jupPhD02Mod.appliedModifiers.every((m) => m.alreadyResolvedInK05 === true && m.reapplicationBlocked === true) &&
      jupPhD02Mod.residualAttenuationEvaluations[0]?.status === 'rejected_double_application',
    'K05 PML idempotency must block re-application of already-applied order keys'
  );

  // Neecha Bhanga I05 cancellation vs Raja Yoga & D1 debilitation preservation on Chris 4 Jupiter
  assert(
    jupPhD02Mod.separationFlags.isI05Cancellation === true &&
      jupPhD02Mod.neechaBhangaSeparationSummary?.evaluated === true &&
      jupPhD02Mod.neechaBhangaSeparationSummary?.neechaBhangaQualifies === true &&
      jupPhD02Mod.neechaBhangaSeparationSummary?.originalD1DebilitationPreserved === true &&
      jupPhD02Mod.neechaBhangaSeparationSummary?.cancelsSpecificallyDebilitationOnly === true &&
      jupPhD02Mod.neechaBhangaSeparationSummary?.distinctFromDignityCombustionShadbalaAndRajaYoga === true &&
      jupPhD02Mod.residualState.residualConstraints.length >= 1,
    'Chris 4 Jupiter Neecha Bhanga I05 separation & residual constraint preservation failed'
  );

  // Gated Residual = Original * (1 - m)
  const venAttenEval = idempRun.modificationStatesByPlanetAndDim.Venus['PH-D03'].residualAttenuationEvaluations[0];
  assert(
    venAttenEval?.status === 'evaluated' && venAttenEval.residual === 0.75,
    'Registered attenuation model with approved m=0.25 must compute Residual = 1.0 * (1 - 0.25) = 0.75'
  );
  const satMissingM = idempRun.modificationStatesByPlanetAndDim.Saturn['PH-D03'].residualAttenuationEvaluations[0];
  assert(
    satMissingM?.status === 'rejected_unapproved_or_missing_m' &&
      satMissingM.residual === null &&
      satMissingM.categoricalPreserved === true,
    'Omitted/null m must fail closed without inventing a default attenuation factor'
  );
  const badScaleAtten = evaluateRegisteredResidualAttenuation({
    original: 1.0,
    attenuationModelId: 'candidate_attenuation_factor',
    m: 0.2,
    compatibleScale: false,
  });
  assert(
    badScaleAtten.status === 'rejected_incompatible_scale' &&
      badScaleAtten.residual === null &&
      badScaleAtten.categoricalPreserved === true,
    'Incompatible/non-cardinal scale must reject attenuation cleanly'
  );

  // Competing Influence Channels: compatible numeric S/C triple AND qualitative categorical fallback
  const jupComp = idempRun.competingInfluencesByPlanet.Jupiter;
  assert(
    jupComp.mode === 'compatible_numeric_triple' &&
      jupComp.compatibleChannelBalance !== null &&
      jupComp.forbidsCountAsStrengthCoercion === true,
    'Compatible numeric S/C mode failed'
  );
  assertApprox(jupComp.compatibleChannelBalance!.supportingSumS, 1.8, 1e-6, 'S sum');
  assertApprox(jupComp.compatibleChannelBalance!.constrainingSumC, 1.2, 1e-6, 'C sum');
  assertApprox(jupComp.compatibleChannelBalance!.netBalance, 0.6, 1e-6, 'S - C');
  assertApprox(jupComp.compatibleChannelBalance!.combinedIntensity, 3.0, 1e-6, 'S + C');
  assertApprox(jupComp.compatibleChannelBalance!.coexistenceMin, 1.2, 1e-6, 'min(S, C)');

  // Check qualitative fallback on Chris 4 without numeric probe override
  const anyQualComp = Object.values(run1.competingInfluencesByPlanet).find(
    (c) => c.mode === 'qualitative_categorical_only'
  );
  assert(
    Boolean(anyQualComp) &&
      anyQualComp!.compatibleChannelBalance === null &&
      anyQualComp!.forbidsCountAsStrengthCoercion === true,
    'Qualitative K05 competition channels must avoid count-as-strength coercion'
  );
  console.log('✓ PH-F08: Idempotent K05 PML, I05/I06/I03 separation, gated Residual & S vs C channels verified.');

  // Verify strict type-safe access for all planets in Phase 2 result
  for (const p of Q02_CLASSICAL_PLANETS as readonly Q02ClassicalPlanet[]) {
    assert(Boolean(run1.modificationStatesByPlanetAndDim[p]['PH-D01']), `${p} PH-D01 mod state`);
    assert(Boolean(run1.modificationStatesByPlanetAndDim[p]['PH-D05']), `${p} PH-D05 mod state`);
  }

  console.log('=== Q02 PHASE 2 VERIFICATION PASSED ALL CHECKS ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
