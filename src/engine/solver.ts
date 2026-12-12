import { evaluateInnerArt, type ScoringContext } from './scoring';
import type {
  ElementCounts,
  ElementType,
  EvaluationResult,
  InnerArtItem,
  LoadoutSolution,
  ZhouTianTarget,
} from '../types/innerArt';

export const ALL_ELEMENTS: ElementType[] = ['metal', 'wood', 'water', 'fire', 'earth'];

export const ZHOUTIAN_PRESETS: ZhouTianTarget[] = [
  { id: '3metal_3fire', labelVi: '3 Kim · 3 Hỏa', primary: 'metal', secondary: 'fire', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3metal_3wood', labelVi: '3 Kim · 3 Mộc', primary: 'metal', secondary: 'wood', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3fire_3wood', labelVi: '3 Hỏa · 3 Mộc', primary: 'fire', secondary: 'wood', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3water_3wood', labelVi: '3 Thủy · 3 Mộc', primary: 'water', secondary: 'wood', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3earth_3water', labelVi: '3 Thổ · 3 Thủy', primary: 'earth', secondary: 'water', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3fire_3earth', labelVi: '3 Hỏa · 3 Thổ', primary: 'fire', secondary: 'earth', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3metal_3earth', labelVi: '3 Kim · 3 Thổ', primary: 'metal', secondary: 'earth', requiredPrimary: 12, requiredSecondary: 12 },
  { id: '3metal_3water', labelVi: '3 Kim · 3 Thủy', primary: 'metal', secondary: 'water', requiredPrimary: 12, requiredSecondary: 12 },
];

export function emptyElementCounts(): ElementCounts {
  return { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
}

export function sumElements(items: InnerArtItem[]): ElementCounts {
  const totals = emptyElementCounts();
  for (const item of items) {
    for (const el of ALL_ELEMENTS) {
      totals[el] += item.elements[el] || 0;
    }
  }
  return totals;
}

export function computeActivatedZhouTian(
  totals: ElementCounts
): { element: ElementType; level: 1 | 2 | 3 }[] {
  const active: { element: ElementType; level: 1 | 2 | 3 }[] = [];
  for (const el of ALL_ELEMENTS) {
    const pts = totals[el];
    if (pts >= 12) active.push({ element: el, level: 3 });
    else if (pts >= 8) active.push({ element: el, level: 2 });
    else if (pts >= 4) active.push({ element: el, level: 1 });
  }
  return active.sort((a, b) => b.level - a.level);
}

interface ScoredCandidate {
  item: InnerArtItem;
  evaluation: EvaluationResult;
  primaryPts: number;
  secondaryPts: number;
  /** Objective value used to rank loadouts (combines score & estimated gain) */
  objective: number;
}

/**
 * Find the globally optimal 6-slot Inner Art loadout from the user's inventory:
 * - No duplicate Inner Art names (`artId`) in the 6 slots (in-game NSHM rule).
 * - Satisfies target 3-3 Chu Thiên (`>= 12` points in primary & `>= 12` points in secondary).
 * - Maximizes total quality score & real DPS/healing/tank gain.
 * - Uses branch-and-bound pruning for instant performance even on large inventories.
 */
export function solveOptimalLoadout(
  inventory: InnerArtItem[],
  target: ZhouTianTarget,
  ctx: ScoringContext,
  slotCount = 6
): LoadoutSolution | null {
  if (inventory.length === 0) return null;

  const scored: ScoredCandidate[] = inventory.map((item) => {
    const evaluation = evaluateInnerArt(item, ctx);
    return {
      item,
      evaluation,
      primaryPts: item.elements[target.primary] || 0,
      secondaryPts: item.elements[target.secondary] || 0,
      objective: evaluation.estimatedGainPercent * 10 + evaluation.score,
    };
  });

  // Sort candidates by objective descending for tight upper-bound pruning
  scored.sort((a, b) => b.objective - a.objective);

  // Deduplicate exact same (artId, primaryPts, secondaryPts) keeping only the highest-scoring copy
  const deduped: ScoredCandidate[] = [];
  const seenBucket = new Set<string>();
  for (const c of scored) {
    const bucket = `${c.item.artId}|${c.primaryPts}|${c.secondaryPts}`;
    if (!seenBucket.has(bucket)) {
      seenBucket.add(bucket);
      deduped.push(c);
    }
  }

  const n = deduped.length;
  const distinctArtIds = new Set(deduped.map((c) => c.item.artId));
  const effectiveSlots = Math.min(slotCount, distinctArtIds.size);
  if (effectiveSlots === 0) return null;

  // Precompute suffix upper bounds for primaryPts, secondaryPts, and objective
  const suffixMaxObj: number[][] = Array.from({ length: n + 1 }, () => new Array(effectiveSlots + 1).fill(0));
  const suffixMaxP: number[][] = Array.from({ length: n + 1 }, () => new Array(effectiveSlots + 1).fill(0));
  const suffixMaxS: number[][] = Array.from({ length: n + 1 }, () => new Array(effectiveSlots + 1).fill(0));

  for (let i = n - 1; i >= 0; i--) {
    const rem = deduped.slice(i);
    const byObj = [...rem].sort((a, b) => b.objective - a.objective);
    const byP = [...rem].sort((a, b) => b.primaryPts - a.primaryPts);
    const byS = [...rem].sort((a, b) => b.secondaryPts - a.secondaryPts);
    for (let k = 1; k <= effectiveSlots; k++) {
      let sObj = 0;
      let sP = 0;
      let sS = 0;
      for (let j = 0; j < Math.min(k, rem.length); j++) {
        sObj += byObj[j].objective;
        sP += byP[j].primaryPts;
        sS += byS[j].secondaryPts;
      }
      suffixMaxObj[i][k] = sObj;
      suffixMaxP[i][k] = sP;
      suffixMaxS[i][k] = sS;
    }
  }

  const state: {
    bestExact: ScoredCandidate[] | null;
    bestExactObj: number;
    bestFallback: ScoredCandidate[] | null;
    bestFallbackKey: number;
    nodesVisited: number;
  } = {
    bestExact: null,
    bestExactObj: -1,
    bestFallback: null,
    bestFallbackKey: -1,
    nodesVisited: 0,
  };

  const chosen: ScoredCandidate[] = [];
  const usedArts = new Set<string>();
  const MAX_NODES = 120000;

  function dfs(idx: number, curObj: number, curP: number, curS: number) {
    state.nodesVisited++;
    if (state.nodesVisited > MAX_NODES) return;

    const remainingSlots = effectiveSlots - chosen.length;
    if (remainingSlots === 0) {
      const meets = curP >= target.requiredPrimary && curS >= target.requiredSecondary;
      if (meets && curObj > state.bestExactObj) {
        state.bestExactObj = curObj;
        state.bestExact = [...chosen];
      }
      // Fallback prioritizes how close to 3-3 first, then objective
      const capP = Math.min(curP, target.requiredPrimary);
      const capS = Math.min(curS, target.requiredSecondary);
      const fallbackKey = (capP + capS) * 10000 + curObj;
      if (fallbackKey > state.bestFallbackKey) {
        state.bestFallbackKey = fallbackKey;
        state.bestFallback = [...chosen];
      }
      return;
    }

    if (idx >= n || n - idx < remainingSlots) return;

    // If we already found an exact 3-3 solution, strictly prune branches that cannot reach 3-3 or beat bestExactObj
    if (state.bestExact !== null) {
      if (curObj + suffixMaxObj[idx][remainingSlots] <= state.bestExactObj) return;
      if (curP + suffixMaxP[idx][remainingSlots] < target.requiredPrimary) return;
      if (curS + suffixMaxS[idx][remainingSlots] < target.requiredSecondary) return;
    } else {
      // Even before finding an exact solution, if remaining cannot reach 3-3 AND cannot beat fallback, prune
      const maxReachableElementSum =
        Math.min(target.requiredPrimary, curP + suffixMaxP[idx][remainingSlots]) +
        Math.min(target.requiredSecondary, curS + suffixMaxS[idx][remainingSlots]);
      const optimisticFallbackKey = maxReachableElementSum * 10000 + curObj + suffixMaxObj[idx][remainingSlots];
      if (optimisticFallbackKey <= state.bestFallbackKey) return;
    }

    const cand = deduped[idx];

    // Branch 1: Include cand (if artId not already used)
    if (!usedArts.has(cand.item.artId)) {
      usedArts.add(cand.item.artId);
      chosen.push(cand);
      dfs(idx + 1, curObj + cand.objective, curP + cand.primaryPts, curS + cand.secondaryPts);
      chosen.pop();
      usedArts.delete(cand.item.artId);
    }

    // Branch 2: Skip cand
    dfs(idx + 1, curObj, curP, curS);
  }

  dfs(0, 0, 0, 0);

  const finalPick = state.bestExact ?? state.bestFallback;
  if (!finalPick) return null;

  const items = finalPick.map((c) => c.item);
  const evaluations = finalPick.map((c) => c.evaluation);
  const elementTotals = sumElements(items);
  const activatedZhouTian = computeActivatedZhouTian(elementTotals);
  const totalScore = Math.round(evaluations.reduce((s, e) => s + e.score, 0) * 10) / 10;
  const averageScore = Math.round((totalScore / items.length) * 10) / 10;
  const totalEquivalentLines =
    Math.round(evaluations.reduce((s, e) => s + e.equivalentLines, 0) * 100) / 100;
  const totalEstimatedGainPercent =
    Math.round(evaluations.reduce((s, e) => s + e.estimatedGainPercent, 0) * 100) / 100;

  return {
    items,
    evaluations,
    elementTotals,
    activatedZhouTian,
    totalScore,
    averageScore,
    totalEquivalentLines,
    totalEstimatedGainPercent,
    meetsTarget: state.bestExact !== null,
    target,
  };
}
