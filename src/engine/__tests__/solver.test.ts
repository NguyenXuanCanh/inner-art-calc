import { describe, expect, it } from 'vitest';
import { getClassById } from '../../data/classes';
import { SAMPLE_INVENTORY_V212 } from '../../data/sampleInventory';
import { getVersionDataset } from '../../data/versions';
import type { InnerArtItem } from '../../types/innerArt';
import type { ScoringContext } from '../scoring';
import { ZHOUTIAN_PRESETS, solveOptimalLoadout } from '../solver';

function makeCtx(): ScoringContext {
  const version = getVersionDataset('v2_1_2');
  const classDef = getClassById('longyin');
  return {
    version,
    classDef,
    stance: classDef.stances[1], // Trọng Kiếm
    mode: 'pve',
    benchmarks: { currentHit: null, currentBreakDefense: null },
  };
}

describe('Auto-Loadout 6-Slot Chu Thiên Solver', () => {
  it('finds an exact 3 Kim · 3 Hỏa loadout of 6 unique Inner Arts from the starter inventory', () => {
    const target = ZHOUTIAN_PRESETS.find((p) => p.id === '3metal_3fire')!;
    const solution = solveOptimalLoadout(SAMPLE_INVENTORY_V212, target, makeCtx(), 6);

    expect(solution).not.toBeNull();
    expect(solution!.meetsTarget).toBe(true);
    expect(solution!.items).toHaveLength(6);
    expect(solution!.elementTotals.metal).toBeGreaterThanOrEqual(12);
    expect(solution!.elementTotals.fire).toBeGreaterThanOrEqual(12);

    // Ensure all 6 chosen inner arts have distinct artIds (in-game constraint)
    const uniqueIds = new Set(solution!.items.map((i) => i.artId));
    expect(uniqueIds.size).toBe(6);
  });

  it('selects the stronger copy when duplicate artIds exist in inventory', () => {
    const weakCopy: InnerArtItem = {
      ...SAMPLE_INVENTORY_V212[2], // po_fu
      uid: 'weak_po_fu',
      substats: [
        { key: 'defense', value: 100 },
        { key: 'maxHp', value: 1200 },
        { key: 'airShield', value: 80 },
        { key: 'vitality', value: 12 },
      ],
      hasLingyun: false,
    };
    const strongCopy: InnerArtItem = {
      ...SAMPLE_INVENTORY_V212[2],
      uid: 'god_po_fu',
      substats: [
        { key: 'mainStat', value: 29 },
        { key: 'attack', value: 179 },
        { key: 'crit', value: 91 },
        { key: 'breakDefense', value: 262 },
      ],
      hasLingyun: true,
    };

    const inventory = [...SAMPLE_INVENTORY_V212, weakCopy, strongCopy];
    const target = ZHOUTIAN_PRESETS.find((p) => p.id === '3metal_3fire')!;
    const solution = solveOptimalLoadout(inventory, target, makeCtx(), 6);

    expect(solution).not.toBeNull();
    expect(solution!.meetsTarget).toBe(true);
    const pickedPoFu = solution!.items.find((i) => i.artId === 'po_fu');
    expect(pickedPoFu?.uid).toBe('god_po_fu');
  });

  it('gracefully returns best-effort partial loadout when 3-3 cannot be satisfied', () => {
    const target = ZHOUTIAN_PRESETS.find((p) => p.id === '3earth_3water')!;
    const solution = solveOptimalLoadout(SAMPLE_INVENTORY_V212, target, makeCtx(), 6);

    expect(solution).not.toBeNull();
    expect(solution!.meetsTarget).toBe(false);
    expect(solution!.items).toHaveLength(6);
  });
});
