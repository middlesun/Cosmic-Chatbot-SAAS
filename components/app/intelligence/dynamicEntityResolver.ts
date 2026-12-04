export type DynamicEntityRole =
  | 'ascendant_lord'
  | 'house_lord_1'
  | 'house_lord_2'
  | 'house_lord_3'
  | 'house_lord_4'
  | 'house_lord_5'
  | 'house_lord_6'
  | 'house_lord_7'
  | 'house_lord_8'
  | 'house_lord_9'
  | 'house_lord_10'
  | 'house_lord_11'
  | 'house_lord_12'
  | 'strongest_shadbala'
  | 'weakest_shadbala';

export interface ResolvedEntity {
  entityRef: string;
  label: string;
  detail?: string;
}

export function resolveDynamicEntity(
  role: DynamicEntityRole,
  summary: any,
  getCachedSlice: (sliceKey: string) => any
): ResolvedEntity | null {
  if (!summary) return null;

  if (role === 'ascendant_lord') {
    const asc = getCachedSlice('ascendant') || summary?.overview?.ascendant;
    const lagnesh = asc?.lagnesh;
    if (lagnesh) {
      const name = lagnesh.name || lagnesh.label || 'Mercury';
      return { entityRef: `planet:${name}`, label: name, detail: 'Lagnesh (Ascendant Lord)' };
    }
  }

  if (role.startsWith('house_lord_')) {
    const houseNum = role.replace('house_lord_', '');
    const housesSlice = getCachedSlice('houses');
    const houseList = housesSlice?.data?.houses || summary?.overview?.houses || [];
    const h = houseList.find((item: any) => String(item.houseNumber || item.house) === houseNum);
    if (h && h.lord) {
      const lordName = h.lord.name || h.lord.label || h.lord;
      return { entityRef: `planet:${lordName}`, label: lordName, detail: `House ${houseNum} Lord` };
    }
  }

  if (role === 'strongest_shadbala') {
    const planetsSlice = getCachedSlice('planets');
    const classical = planetsSlice?.data?.classical || summary?.overview?.classicalPlanets || [];
    if (Array.isArray(classical) && classical.length > 0) {
      const sorted = [...classical].sort(
        (a: any, b: any) =>
          (b.shadbalaRatio || b.shadbala_ratio || 0) -
          (a.shadbalaRatio || a.shadbala_ratio || 0)
      );
      const top = sorted[0];
      if (top) {
        const name = top.name || top.label;
        return {
          entityRef: top.entityRef || `planet:${name}`,
          label: name,
          detail: `Strongest Shadbala (${Number(top.shadbalaRatio || 1).toFixed(2)}×)`,
        };
      }
    }
  }

  if (role === 'weakest_shadbala') {
    const planetsSlice = getCachedSlice('planets');
    const classical = planetsSlice?.data?.classical || summary?.overview?.classicalPlanets || [];
    if (Array.isArray(classical) && classical.length > 0) {
      const sorted = [...classical].sort(
        (a: any, b: any) =>
          (a.shadbalaRatio || a.shadbala_ratio || 0) -
          (b.shadbalaRatio || b.shadbala_ratio || 0)
      );
      const bottom = sorted[0];
      if (bottom) {
        const name = bottom.name || bottom.label;
        return {
          entityRef: bottom.entityRef || `planet:${name}`,
          label: name,
          detail: `Lowest Shadbala (${Number(bottom.shadbalaRatio || 1).toFixed(2)}×)`,
        };
      }
    }
  }

  return { entityRef: 'planet:Mercury', label: 'Mercury', detail: 'Default Reference' };
}
