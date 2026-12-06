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
  | 'active_md_lord'
  | 'active_ad_lord'
  | 'active_pd_lord'
  | 'strongest_shadbala'
  | 'weakest_shadbala';

export const ALL_DYNAMIC_ENTITY_ROLES: readonly DynamicEntityRole[] = [
  'ascendant_lord',
  'house_lord_1',
  'house_lord_2',
  'house_lord_3',
  'house_lord_4',
  'house_lord_5',
  'house_lord_6',
  'house_lord_7',
  'house_lord_8',
  'house_lord_9',
  'house_lord_10',
  'house_lord_11',
  'house_lord_12',
  'active_md_lord',
  'active_ad_lord',
  'active_pd_lord',
  'strongest_shadbala',
  'weakest_shadbala',
] as const;

export const DYNAMIC_ROLE_LABELS: Readonly<Record<DynamicEntityRole, string>> = {
  ascendant_lord: 'Lagnesh (Ascendant Lord)',
  house_lord_1: '1st House Lord',
  house_lord_2: '2nd House Lord (Wealth)',
  house_lord_3: '3rd House Lord (Effort)',
  house_lord_4: '4th House Lord (Home)',
  house_lord_5: '5th House Lord (Creativity)',
  house_lord_6: '6th House Lord (Service)',
  house_lord_7: '7th House Lord (Partnership)',
  house_lord_8: '8th House Lord (Depth)',
  house_lord_9: '9th House Lord (Dharma)',
  house_lord_10: '10th House Lord (Career)',
  house_lord_11: '11th House Lord (Gains)',
  house_lord_12: '12th House Lord (Release)',
  active_md_lord: 'Active MD Lord',
  active_ad_lord: 'Active AD Lord',
  active_pd_lord: 'Active PD Lord',
  strongest_shadbala: 'Strongest Shadbala',
  weakest_shadbala: 'Weakest Shadbala',
};

export interface ResolvedEntity {
  entityRef: string;
  label: string;
  detail?: string;
}

type AnyRecord = Record<string, any>;

function extractPlanetName(raw: unknown): string | null {
  if (typeof raw === 'string') {
    const clean = raw.replace(/^planet:/i, '').trim();
    return clean || null;
  }
  if (raw && typeof raw === 'object') {
    const rec = raw as AnyRecord;
    const candidate = rec.planet || rec.name || rec.label || rec.lordPlanet || rec.lord;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.replace(/^planet:/i, '').trim();
    }
  }
  return null;
}

function getHouseCandidateLists(
  summary: AnyRecord | null,
  getCachedSlice: (sliceKey: any) => any
): AnyRecord[][] {
  const housesSlice = getCachedSlice('houses')?.data;
  const candidates = [
    housesSlice?.houses,
    housesSlice?.houseMatrix,
    housesSlice?.allHouses,
    summary?.overview?.houseExtremes?.savByHouse,
    summary?.overview?.houses,
  ];
  return candidates.filter((list): list is AnyRecord[] => Array.isArray(list) && list.length > 0);
}

function getClassicalPlanetRows(
  summary: AnyRecord | null,
  getCachedSlice: (sliceKey: any) => any
): AnyRecord[] {
  const planetsSlice = getCachedSlice('planets')?.data;
  const candidates = [
    summary?.overview?.shadbalaRankings,
    planetsSlice?.classical,
    planetsSlice?.classicalPlanets,
    planetsSlice?.planets,
    summary?.overview?.classicalPlanets,
  ];
  for (const list of candidates) {
    if (Array.isArray(list) && list.length > 0) {
      return list as AnyRecord[];
    }
  }
  return [];
}

function extractShadbalaRatio(row: AnyRecord): number | null {
  const vals = [row.bphsRatio, row.bphsUncappedRatio, row.shadbalaRatio, row.shadbala_ratio, row.ratio];
  for (const v of vals) {
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return null;
}

export function resolveDynamicEntity(
  role: DynamicEntityRole,
  summary: any,
  getCachedSlice: (sliceKey: any) => any
): ResolvedEntity | null {
  if (!summary) {
    return {
      entityRef: 'planet:Lagnesh',
      label: 'Resolving…',
      detail: DYNAMIC_ROLE_LABELS[role] || role,
    };
  }

  // 1. Ascendant Lord (Lagnesh)
  if (role === 'ascendant_lord' || role === 'house_lord_1') {
    const ascSlice = getCachedSlice('ascendant')?.data;
    const lagneshName =
      extractPlanetName(ascSlice?.lagneshPlanet) ||
      extractPlanetName(ascSlice?.lagnesh) ||
      extractPlanetName(summary?.overview?.anchors?.ascendant?.lagnesh) ||
      extractPlanetName(summary?.overview?.ascendant?.lagnesh);

    if (lagneshName) {
      return {
        entityRef: `planet:${lagneshName}`,
        label: lagneshName,
        detail: role === 'ascendant_lord' ? 'Lagnesh' : '1st Lord',
      };
    }
  }

  // 2. House Lord 1..12
  if (role.startsWith('house_lord_')) {
    const houseNum = Number(role.replace('house_lord_', ''));
    const candidateLists = getHouseCandidateLists(summary, getCachedSlice);
    for (const houseList of candidateLists) {
      const match = houseList.find(
        (item) => Number(item.houseNumber ?? item.house ?? item.number) === houseNum
      );
      if (!match) continue;
      const lordName =
        extractPlanetName(match.lordPlanet) ||
        extractPlanetName(match.lord) ||
        extractPlanetName(match.bhaveshaSubject) ||
        extractPlanetName(match.bhavesha) ||
        extractPlanetName(match.ruler);

      if (lordName) {
        const rawSign = match.sign ?? match.activeFrameSign ?? match.wholeSignName;
        const sign = typeof rawSign === 'string' && rawSign.trim() ? ` · ${rawSign.trim()}` : '';
        return {
          entityRef: `planet:${lordName}`,
          label: lordName,
          detail: `H${houseNum} Lord${sign}`,
        };
      }
    }
  }

  // 3. Active Dasha Lords (Mahadasha / Antardasha / Pratyantardasha)
  if (role === 'active_md_lord' || role === 'active_ad_lord' || role === 'active_pd_lord') {
    const temporalData = getCachedSlice('temporal')?.data;
    const stack =
      temporalData?.activeDashaStack ||
      temporalData?.activeStack ||
      summary?.overview?.activeDashaStack ||
      {};
    const intervals: AnyRecord[] = Array.isArray(temporalData?.activeIntervals)
      ? temporalData.activeIntervals
      : Array.isArray(summary?.overview?.activeIntervals)
      ? summary.overview.activeIntervals
      : [];

    const levelKey =
      role === 'active_md_lord'
        ? 'mahadasha'
        : role === 'active_ad_lord'
        ? 'antardasha'
        : 'pratyantardasha';
    const shortTag =
      role === 'active_md_lord'
        ? 'Active MD Lord'
        : role === 'active_ad_lord'
        ? 'Active AD Lord'
        : 'Active PD Lord';

    const intervalMatch = intervals.find(
      (iv) => String(iv.level || '').toLowerCase() === levelKey
    );
    const lordName =
      extractPlanetName(stack?.[levelKey]) || extractPlanetName(intervalMatch?.lord);

    if (lordName) {
      return {
        entityRef: `planet:${lordName}`,
        label: lordName,
        detail: shortTag,
      };
    }
  }

  // 4. Strongest / Weakest Shadbala classical planet
  if (role === 'strongest_shadbala' || role === 'weakest_shadbala') {
    const classical = getClassicalPlanetRows(summary, getCachedSlice)
      .map((row) => ({
        row,
        name: extractPlanetName(row.planet || row.name || row.label),
        ratio: extractShadbalaRatio(row),
      }))
      .filter((entry): entry is { row: AnyRecord; name: string; ratio: number } =>
        Boolean(entry.name) && entry.ratio !== null
      );

    if (classical.length > 0) {
      classical.sort((a, b) =>
        role === 'strongest_shadbala' ? b.ratio - a.ratio : a.ratio - b.ratio
      );
      const pick = classical[0];
      return {
        entityRef:
          typeof pick.row.entityRef === 'string' && pick.row.entityRef
            ? pick.row.entityRef
            : `planet:${pick.name}`,
        label: pick.name,
        detail:
          role === 'strongest_shadbala'
            ? `Top Shadbala (${pick.ratio.toFixed(2)}×)`
            : `Lowest Shadbala (${pick.ratio.toFixed(2)}×)`,
      };
    }
  }

  return null;
}

export function formatDynamicRoleShort(role: DynamicEntityRole): string {
  return DYNAMIC_ROLE_LABELS[role] || role;
}

export function getSlicesNeededForDynamicRole(
  role: DynamicEntityRole | string | null | undefined
): Array<'ascendant' | 'planets' | 'houses' | 'temporal'> {
  if (!role) return [];
  if (role === 'ascendant_lord' || role === 'house_lord_1') {
    return ['ascendant', 'planets'];
  }
  if (role.startsWith('house_lord_')) {
    return ['houses'];
  }
  if (role === 'active_md_lord' || role === 'active_ad_lord' || role === 'active_pd_lord') {
    return ['temporal'];
  }
  if (role === 'strongest_shadbala' || role === 'weakest_shadbala') {
    return ['planets'];
  }
  return [];
}

