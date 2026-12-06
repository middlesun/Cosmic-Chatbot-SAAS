export interface AnalyticalDiscoveryCard {
  id: string;
  title: string;
  category: 'capacity' | 'governance' | 'constraint' | 'timing' | 'divisional';
  summary: string;
  metric?: string;
  polarity: 'support' | 'constraint' | 'mixed';
  targetViewId?: string;
  entityRef?: string;
}

export function computeAnalyticalDiscoveries(
  summary: any,
  getCachedSlice: (sliceKey: string) => any
): AnalyticalDiscoveryCard[] {
  const cards: AnalyticalDiscoveryCard[] = [];
  if (!summary) return cards;

  const overview = summary?.overview || summary;
  const planetsSlice = getCachedSlice('planets');
  const rankingsFromOverview = Array.isArray(overview?.shadbalaRankings)
    ? overview.shadbalaRankings
    : [];
  const classicalFromSlice = Array.isArray(planetsSlice?.data?.classicalPlanets)
    ? planetsSlice.data.classicalPlanets
    : Array.isArray(planetsSlice?.data?.classical)
    ? planetsSlice.data.classical
    : [];

  const capacityRows: Array<{
    planet: string;
    entityRef: string;
    ratio: number;
    sign?: string;
    house?: number | string | null;
  }> = [];

  if (rankingsFromOverview.length > 0) {
    for (const r of rankingsFromOverview) {
      const ratio =
        typeof r.bphsUncappedRatio === 'number'
          ? r.bphsUncappedRatio
          : typeof r.bphsRatio === 'number'
          ? r.bphsRatio
          : null;
      const planet = String(r.planet || r.label || r.name || '');
      if (planet && ratio != null) {
        capacityRows.push({
          planet,
          entityRef: String(r.entityRef || `planet:${planet}`),
          ratio,
          sign: r.sign ? String(r.sign) : undefined,
          house: r.house ?? null,
        });
      }
    }
  } else if (classicalFromSlice.length > 0) {
    for (const r of classicalFromSlice) {
      const sb = r.shadbala || {};
      const pos = r.positions || {};
      const ratio =
        typeof sb.bphsUncappedRatio === 'number'
          ? sb.bphsUncappedRatio
          : typeof r.shadbalaRatio === 'number'
          ? r.shadbalaRatio
          : null;
      const planet = String(r.planet || r.label || r.name || '');
      if (planet && ratio != null) {
        capacityRows.push({
          planet,
          entityRef: String(r.entityRef || `planet:${planet}`),
          ratio,
          sign: pos.sign ? String(pos.sign) : undefined,
          house: pos.activeFrameHouse ?? pos.d1House ?? null,
        });
      }
    }
  }

  if (capacityRows.length > 0) {
    const sorted = [...capacityRows].sort((a, b) => b.ratio - a.ratio);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];

    if (highest) {
      cards.push({
        id: 'top-capacity',
        title: `Primary Engine: ${highest.planet}`,
        category: 'capacity',
        summary: `${highest.planet} leads operational capacity at ${highest.ratio.toFixed(2)}× BPHS minimum${highest.sign ? ` in ${highest.sign}` : ''}${highest.house != null ? ` (H${highest.house})` : ''}.`,
        metric: `${highest.ratio.toFixed(2)}× BPHS`,
        polarity: 'support',
        targetViewId: 'planetary-comparison-matrix',
        entityRef: highest.entityRef,
      });
    }

    if (lowest && lowest.entityRef !== highest?.entityRef) {
      cards.push({
        id: 'low-capacity',
        title: `Constraint Watch: ${lowest.planet}`,
        category: 'constraint',
        summary: `${lowest.planet} carries the lightest Shadbala ratio (${lowest.ratio.toFixed(2)}× BPHS min), calling for constructive backing.`,
        metric: `${lowest.ratio.toFixed(2)}× BPHS`,
        polarity: lowest.ratio < 1 ? 'constraint' : 'mixed',
        targetViewId: 'planetary-comparison-matrix',
        entityRef: lowest.entityRef,
      });
    }
  }

  const ascSlice = getCachedSlice('ascendant')?.data;
  const ascAnchor = overview?.anchors?.ascendant;
  const lagneshName =
    ascAnchor?.lagnesh ||
    ascSlice?.lagnesh?.planet ||
    overview?.lagnesh?.label ||
    overview?.lagnesh?.name;
  if (lagneshName) {
    const signLabel = ascAnchor?.sign ? `${String(ascAnchor.sign)} Lagna` : 'Chart Ruler';
    cards.push({
      id: 'lagnesh-anchor',
      title: `Lagnesh Anchor: ${String(lagneshName)}`,
      category: 'governance',
      summary: `Rising sign ruler ${String(lagneshName)} channels ${signLabel} vitality and baseline structural direction.`,
      metric: signLabel,
      polarity: 'support',
      targetViewId: 'ascendant-profile',
      entityRef: `planet:${String(lagneshName)}`,
    });
  }

  const temporalSlice = getCachedSlice('temporal')?.data;
  const activeStack = overview?.activeDashaStack;
  const activeIntervals = Array.isArray(overview?.activeIntervals)
    ? overview.activeIntervals
    : [];
  const mdLord =
    activeStack?.mahadasha ||
    activeIntervals[0]?.lord ||
    temporalSlice?.activeMahadasha?.lord;
  const adLord =
    activeStack?.antardasha ||
    activeIntervals[1]?.lord;

  if (mdLord) {
    cards.push({
      id: 'active-dasha',
      title: `Active Period: ${String(mdLord)}${adLord ? ` · ${String(adLord)}` : ''}`,
      category: 'timing',
      summary: `${String(mdLord)} Mahadasha${adLord ? ` with ${String(adLord)} Antardasha` : ''} frames the current timing arc and natal promise activation.`,
      metric: 'Vimshottari Active',
      polarity: 'mixed',
      targetViewId: 'current-period-overview',
      entityRef: `planet:${String(mdLord)}`,
    });
  }

  return cards.slice(0, 4);
}
