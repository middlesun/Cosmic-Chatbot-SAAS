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

  const planetsSlice = getCachedSlice('planets');
  const classical =
    planetsSlice?.data?.classical ||
    summary?.overview?.classicalPlanets ||
    summary?.classicalPlanets ||
    [];

  if (Array.isArray(classical) && classical.length > 0) {
    const sorted = [...classical].sort(
      (a: any, b: any) =>
        (b.shadbalaRatio || b.shadbala_ratio || b.score || 0) -
        (a.shadbalaRatio || a.shadbala_ratio || a.score || 0)
    );
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];

    if (highest) {
      const ratio = highest.shadbalaRatio || highest.shadbala_ratio || highest.score || 1;
      cards.push({
        id: 'top-capacity',
        title: `Primary Engine: ${highest.label || highest.name}`,
        category: 'capacity',
        summary: `${highest.label || highest.name} stands as the highest capacity Graha in the chart (${Number(ratio).toFixed(2)}× BPHS minimum).`,
        metric: `${Number(ratio).toFixed(2)}× BPHS`,
        polarity: 'support',
        targetViewId: 'planetary-comparison-matrix',
        entityRef: highest.entityRef || highest.name,
      });
    }

    if (lowest && lowest.entityRef !== highest?.entityRef) {
      const ratio = lowest.shadbalaRatio || lowest.shadbala_ratio || lowest.score || 1;
      cards.push({
        id: 'low-capacity',
        title: `Constraint Watch: ${lowest.label || lowest.name}`,
        category: 'constraint',
        summary: `${lowest.label || lowest.name} carries the lightest operational Shadbala ratio (${Number(ratio).toFixed(2)}× BPHS min), requiring protective backing.`,
        metric: `${Number(ratio).toFixed(2)}× BPHS`,
        polarity: 'constraint',
        targetViewId: 'planetary-comparison-matrix',
        entityRef: lowest.entityRef || lowest.name,
      });
    }
  }

  const ascSlice = getCachedSlice('ascendant') || summary?.overview?.ascendant;
  const lagnesh = ascSlice?.lagnesh || summary?.overview?.lagnesh;
  if (lagnesh) {
    cards.push({
      id: 'lagnesh-anchor',
      title: 'Ascendant & Lagnesh Anchor',
      category: 'governance',
      summary: `Rising sign lord ${lagnesh.label || lagnesh.name || 'Lagnesh'} provides core structural direction and chart vitality.`,
      metric: lagnesh.placement || lagnesh.sign || 'Placed in chart',
      polarity: 'support',
      targetViewId: 'ascendant-profile',
      entityRef: lagnesh.entityRef || lagnesh.name,
    });
  }

  const temporalSlice = getCachedSlice('temporal');
  const activeDasha =
    temporalSlice?.data?.activeMahadasha || summary?.overview?.activeDasha || summary?.activeDasha;
  if (activeDasha) {
    cards.push({
      id: 'active-dasha',
      title: `Active Mahadasha: ${activeDasha.lord || activeDasha.label || 'Period Lord'}`,
      category: 'timing',
      summary: 'Current period lord governs unfolding life chapters with natal deliverability backing.',
      metric: activeDasha.periodRange || activeDasha.range || 'Active Period',
      polarity: 'mixed',
      targetViewId: 'current-period-overview',
    });
  }

  return cards.slice(0, 4);
}
