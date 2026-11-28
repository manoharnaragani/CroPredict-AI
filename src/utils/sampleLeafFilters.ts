export interface SampleLeafItem {
  id: string;
  name: string;
  crop: string;
  symptomTag: string;
  description: string;
  fileName: string;
  dataUrl: string;
  isTestNonLeaf?: boolean;
  isRenamedTest?: boolean;
}

export const SAMPLE_LEAF_CROP_FILTERS = ['All', 'Rice (Paddy)', 'Cotton', 'Tomato'] as const;
export type SampleLeafCropFilter = (typeof SAMPLE_LEAF_CROP_FILTERS)[number];

export function filterSampleLeavesByCrop<T extends Pick<SampleLeafItem, 'crop'>>(
  samples: readonly T[],
  cropFilter: string
): T[] {
  if (!cropFilter || cropFilter === 'All') {
    return [...samples];
  }
  const normalized = cropFilter.trim().toLowerCase();
  return samples.filter(sample => sample.crop.toLowerCase() === normalized);
}
