import type { ShowcaseMenuItem } from './showcase/showcaseTypes';
import {
  OVERVIEW_SHOWCASE_ITEM,
  PROFESSIONAL_USE_SHOWCASE_ITEM,
} from './showcase/overviewAndProData';
import { CHART_INTELLIGENCE_PART1_ITEMS } from './showcase/chartIntelligencePart1Data';
import { CHART_INTELLIGENCE_PART2_ITEMS } from './showcase/chartIntelligencePart2Data';
import { PERSONAL_GUIDANCE_ITEMS } from './showcase/personalGuidanceData';

export * from './showcase/showcaseTypes';
export {
  OVERVIEW_SHOWCASE_ITEM,
  PROFESSIONAL_USE_SHOWCASE_ITEM,
} from './showcase/overviewAndProData';
export { CHART_INTELLIGENCE_PART1_ITEMS } from './showcase/chartIntelligencePart1Data';
export { CHART_INTELLIGENCE_PART2_ITEMS } from './showcase/chartIntelligencePart2Data';
export { PERSONAL_GUIDANCE_ITEMS } from './showcase/personalGuidanceData';

export const PLATFORM_SHOWCASE_ITEMS: ShowcaseMenuItem[] = [
  OVERVIEW_SHOWCASE_ITEM,
  ...CHART_INTELLIGENCE_PART1_ITEMS,
  ...CHART_INTELLIGENCE_PART2_ITEMS,
  ...PERSONAL_GUIDANCE_ITEMS,
  PROFESSIONAL_USE_SHOWCASE_ITEM,
];
