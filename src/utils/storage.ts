import { SAMPLE_INVENTORY_V212 } from '../data/sampleInventory';
import type { CharacterBenchmarks, GameMode, InnerArtItem } from '../types/innerArt';

const STORAGE_KEYS = {
  inventory: 'nshm_inner_art_inventory_v1',
  context: 'nshm_inner_art_context_v1',
  theme: 'nshm_inner_art_theme_v1',
};

export interface PersistedContext {
  versionId: string;
  classId: string;
  stanceId: string;
  mode: GameMode;
  showUpcomingClasses: boolean;
  benchmarks: CharacterBenchmarks;
}

export function loadInventory(): InnerArtItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.inventory);
    if (!raw) return SAMPLE_INVENTORY_V212;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return SAMPLE_INVENTORY_V212;
  } catch {
    return SAMPLE_INVENTORY_V212;
  }
}

export function saveInventory(items: InnerArtItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(items));
  } catch {
    // Ignore quota errors in private browsing
  }
}

export function loadContext(fallback: PersistedContext): PersistedContext {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.context);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function saveContext(ctx: PersistedContext): void {
  try {
    localStorage.setItem(STORAGE_KEYS.context, JSON.stringify(ctx));
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

export function exportInventoryJson(items: InnerArtItem[]): string {
  return JSON.stringify(
    {
      schema: 'nshm-inner-art-calc-v1',
      exportedAt: new Date().toISOString(),
      count: items.length,
      items,
    },
    null,
    2
  );
}

export function parseImportedInventoryJson(raw: string): InnerArtItem[] {
  const parsed = JSON.parse(raw);
  const arr = Array.isArray(parsed) ? parsed : parsed?.items;
  if (!Array.isArray(arr)) {
    throw new Error('File JSON không đúng định dạng kho Nội Công.');
  }
  for (const item of arr) {
    if (
      !item ||
      typeof item.artId !== 'string' ||
      !item.elements ||
      !Array.isArray(item.substats) ||
      item.substats.length !== 4
    ) {
      throw new Error('Một hoặc nhiều viên Nội Công bị thiếu trường dữ liệu bắt buộc.');
    }
  }
  return arr.map((item, idx) => ({
    uid: typeof item.uid === 'string' && item.uid ? item.uid : `imp_${Date.now()}_${idx}`,
    artId: item.artId,
    elements: {
      metal: Number(item.elements.metal) || 0,
      wood: Number(item.elements.wood) || 0,
      water: Number(item.elements.water) || 0,
      fire: Number(item.elements.fire) || 0,
      earth: Number(item.elements.earth) || 0,
    },
    substats: item.substats.slice(0, 4).map((s: { key: string; value: number }) => ({
      key: s.key,
      value: Number(s.value) || 0,
    })) as InnerArtItem['substats'],
    hasLingyun: Boolean(item.hasLingyun),
    versionId: typeof item.versionId === 'string' ? item.versionId : 'v2_1_2',
    note: typeof item.note === 'string' ? item.note : '',
    createdAt: Number(item.createdAt) || Date.now(),
  }));
}
