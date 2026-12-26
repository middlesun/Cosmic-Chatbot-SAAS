/**
 * Targeted offline verification suite for the dedicated Transit Tracker module.
 * Run with: npx tsx scripts/verifyTransitTracker.ts
 */
import assert from 'node:assert/strict';
import { buildTransitSnapshot } from '../server/services/transits/transitSnapshotService';
import {
  getCosmicCouncilParashariAspects,
  getHouseForSign,
  getOrdinal,
  getSignForHouse,
  formatDaysRemaining,
  localPartsToUtcDate,
} from '../components/app/transits/transitHelpers';

async function main() {

  // 1. Canonical K04/K09 Parashari aspect checks
  const rahuAspects = getCosmicCouncilParashariAspects('Rahu', 3);
  assert.deepEqual(
    rahuAspects.map((a) => a.house),
    [9],
    'Rahu must cast ONLY 7th universal aspect under K04/K09'
  );
  const ketuAspects = getCosmicCouncilParashariAspects('Ketu', 9);
  assert.deepEqual(
    ketuAspects.map((a) => a.house),
    [3],
    'Ketu must cast ONLY 7th universal aspect under K04/K09'
  );
  assert.deepEqual(
    getCosmicCouncilParashariAspects('Mars', 1).map((a) => a.house).sort((a, b) => a - b),
    [4, 7, 8],
    'Mars must cast 4th, 7th, 8th'
  );
  assert.deepEqual(
    getCosmicCouncilParashariAspects('Jupiter', 1).map((a) => a.house).sort((a, b) => a - b),
    [5, 7, 9],
    'Jupiter must cast 5th, 7th, 9th'
  );
  assert.deepEqual(
    getCosmicCouncilParashariAspects('Saturn', 1).map((a) => a.house).sort((a, b) => a - b),
    [3, 7, 10],
    'Saturn must cast 3rd, 7th, 10th'
  );

  // 2. All 12 Ascendants bijection
  for (let lagna = 0; lagna < 12; lagna += 1) {
    for (let house = 1; house <= 12; house += 1) {
      const sign = getSignForHouse(house, lagna);
      assert.equal(getHouseForSign(sign, lagna), house, `House/sign mismatch lagna=${lagna} h=${house}`);
    }
  }

  // 3. Ordinals & singular/plural remaining labels
  assert.equal(getOrdinal(1), '1st');
  assert.equal(getOrdinal(2), '2nd');
  assert.equal(getOrdinal(3), '3rd');
  assert.equal(getOrdinal(4), '4th');
  assert.equal(getOrdinal(11), '11th');
  assert.equal(getOrdinal(12), '12th');
  assert.equal(formatDaysRemaining(24).label, '24 hours');
  assert.equal(formatDaysRemaining(48).label, '2 days');
  assert.equal(formatDaysRemaining(72).label, '3 days');
  assert.equal(formatDaysRemaining(1).label, '1 hour');

  // 4. Timezone wall-clock conversion check (Asia/Kolkata UTC+05:30)
  const istDate = localPartsToUtcDate('2026-12-25', '12:00', 'Asia/Kolkata');
  assert.ok(istDate, 'IST date conversion must succeed');
  assert.equal(istDate.toISOString(), '2026-12-25T06:30:00.000Z');

  // 5. Snapshot computation & cache behavior
  const snap1 = await buildTransitSnapshot({
    atUtc: '2026-12-25T12:00:00.000Z',
    timezone: 'UTC',
    compareProvider: false,
  });
  assert.equal(snap1.planets.length, 9, 'Must return all 9 grahas');
  assert.equal(snap1.ayanamsaConvention, 'lahiri');
  assert.equal(snap1.nodeConvention, 'mean_node');
  assert.equal(snap1.aspectConvention, 'parashari_whole_sign_k04_k09');
  assert.equal(snap1.cacheHit, false);

  // Rahu/Ketu isolation
  for (const nodeName of ['Rahu', 'Ketu'] as const) {
    const node = snap1.planets.find((p) => p.name === nodeName)!;
    assert.equal(node.dignityFramework, 'node_excluded', `${nodeName} must use node_excluded framework`);
    assert.equal(node.naturalMaitri, null, `${nodeName} naturalMaitri must be strictly null`);
    assert.equal(node.signDignity, 'None', `${nodeName} signDignity must be None`);
    assert.ok(node.isRetrograde, `${nodeName} mean node must be retrograde`);
  }

  // Verify Rahu and Ketu are exact 180 deg opposition
  const rahu = snap1.planets.find((p) => p.name === 'Rahu')!;
  const ketu = snap1.planets.find((p) => p.name === 'Ketu')!;
  const sep = Math.abs((((ketu.longitude - rahu.longitude) % 360) + 360) % 360 - 180);
  assert.ok(sep < 0.01, `Rahu-Ketu opposition error too large: ${sep}`);

  // Verify ingress bounds bracket reference instant
  for (const p of snap1.planets) {
    assert.ok(p.prevIngress && p.nextIngress, `${p.name} should have valid ingress bounds`);
    assert.ok(p.prevIngress!.hoursFromReference <= 0, `${p.name} prevIngress must be <= 0h`);
    assert.ok(p.nextIngress!.hoursFromReference >= 0, `${p.name} nextIngress must be >= 0h`);
    assert.ok(p.stayProgressPct !== null && p.stayProgressPct >= 0 && p.stayProgressPct <= 100);
  }

  // Cache hit check on identical instant
  const snap1Hit = await buildTransitSnapshot({
    atUtc: '2026-12-25T12:00:00.000Z',
    timezone: 'UTC',
    compareProvider: false,
  });
  assert.equal(snap1Hit.cacheHit, true, 'Repeated identical snapshot must hit cache');

  // 6. Intraday Moon movement check (Moon moves ~6° in 12 hours)
  const snapLater = await buildTransitSnapshot({
    atUtc: '2026-12-26T00:00:00.000Z',
    timezone: 'UTC',
    compareProvider: false,
  });
  const moonA = snap1.planets.find((p) => p.name === 'Moon')!;
  const moonB = snapLater.planets.find((p) => p.name === 'Moon')!;
  const moonDelta = (((moonB.longitude - moonA.longitude) % 360) + 360) % 360;
  assert.ok(moonDelta > 5 && moonDelta < 8, `Expected Moon ~6-7.5° in 12h, got ${moonDelta}`);

  // 7. Historical & future window checks
  const snap1950 = await buildTransitSnapshot({
    atUtc: '1950-01-26T04:30:00.000Z',
    timezone: 'Asia/Kolkata',
    compareProvider: false,
  });
  assert.equal(snap1950.planets.length, 9);

  const snap2035 = await buildTransitSnapshot({
    atUtc: '2035-06-15T12:00:00.000Z',
    timezone: 'UTC',
    compareProvider: false,
  });
  assert.equal(snap2035.planets.length, 9);

  // 8. Check no fake 0°/29°59' clamping bug (Sun at 2026-12-25 sidereal should be ~9° Sagittarius)
  const sun = snap1.planets.find((p) => p.name === 'Sun')!;
  assert.equal(sun.signName, 'Sagittarius', `Expected Sun in Sagittarius on 2026-12-25, got ${sun.signName}`);
  assert.ok(
    sun.degreeInSign > 5 && sun.degreeInSign < 15,
    `Expected sidereal Sun ~9° Sagittarius on 2026-12-25, got ${sun.degreeInSign}`
  );

  // 9. Bounds rejection check
  await assert.rejects(
    () =>
      buildTransitSnapshot({
        atUtc: '1899-12-31T00:00:00.000Z',
        timezone: 'UTC',
        compareProvider: false,
      }),
    /between 1900 and 2100/i
  );

  console.log('✓ Transit Tracker verification passed all assertions.');
  console.log(
    '  2026-12-25T12:00Z snapshot sample:',
    snap1.planets.map((p) => `${p.name} ${p.signName} ${p.dms}${p.isRetrograde ? ' (R)' : ''}`).join(' | ')
  );
}

main().catch((err) => {
  console.error('✗ Transit Tracker verification FAILED:', err);
  process.exit(1);
});
