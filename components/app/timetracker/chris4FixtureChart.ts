// Sanitized client-safe preview fixture re-export.
// Private Chris 4 birth metadata must remain strictly in offline scripts/fixtures/.
import type { ChartJsonLike } from "../../../lib/vimshottariHelpers";
import { SAMPLE_PREVIEW_CHART_JSON } from "../../../lib/previewSampleChart";

export interface Chris4ChartFixture extends ChartJsonLike {
  meta: {
    name: string;
    birthDate: string;
    birthTime: string;
    ayanamsha: string;
    astrologyProviderLabel?: string;
    location: {
      latitude: number;
      longitude: number;
      locationLabel: string;
      timezoneOffset: number;
    };
  };
  ashtakavarga: { sarva: number[]; bhinna: Record<string, number[]> };
  yogas: Array<{ name: string; planets: string[]; summary: string; category: string }>;
}

export const CHRIS4_FIXTURE_CHART: Chris4ChartFixture =
  SAMPLE_PREVIEW_CHART_JSON as unknown as Chris4ChartFixture;
