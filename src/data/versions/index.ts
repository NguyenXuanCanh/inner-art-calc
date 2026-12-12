import v1_3_3 from './v1_3_3.json';
import v2_1_2 from './v2_1_2.json';
import v2_1_4 from './v2_1_4.json';
import v2_2_1 from './v2_2_1.json';
import v2_2_4 from './v2_2_4.json';
import v2_3_2 from './v2_3_2.json';
import v3_1_1 from './v3_1_1.json';
import v3_2_4 from './v3_2_4.json';
import v4_1_1 from './v4_1_1.json';
import type { VersionDataset } from '../../types/innerArt';

export const VERSION_DATASETS: VersionDataset[] = [
  v1_3_3 as unknown as VersionDataset,
  v2_1_2 as unknown as VersionDataset,
  v2_1_4 as unknown as VersionDataset,
  v2_2_1 as unknown as VersionDataset,
  v2_2_4 as unknown as VersionDataset,
  v2_3_2 as unknown as VersionDataset,
  v3_1_1 as unknown as VersionDataset,
  v3_2_4 as unknown as VersionDataset,
  v4_1_1 as unknown as VersionDataset,
];

export const DEFAULT_VERSION_ID = 'v2_1_2';

export function getVersionDataset(versionId: string): VersionDataset {
  return (
    VERSION_DATASETS.find((v) => v.id === versionId) ??
    VERSION_DATASETS.find((v) => v.id === DEFAULT_VERSION_ID) ??
    VERSION_DATASETS[0]
  );
}

export const VERSION_ORDER = VERSION_DATASETS.map((v) => v.id);

export function isVersionAtLeast(currentId: string, minId: string): boolean {
  const curIdx = VERSION_ORDER.indexOf(currentId);
  const minIdx = VERSION_ORDER.indexOf(minId);
  if (curIdx === -1 || minIdx === -1) return true;
  return curIdx >= minIdx;
}
