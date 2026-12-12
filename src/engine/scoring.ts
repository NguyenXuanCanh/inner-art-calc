import { getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import type {
  CapWarning,
  CharacterBenchmarks,
  ClassDefinition,
  EvaluationResult,
  GameMode,
  InnerArtDefinition,
  InnerArtItem,
  StanceDefinition,
  SubstatBreakdown,
  SubstatKey,
  TierGrade,
  VersionDataset,
} from '../types/innerArt';

export interface ScoringContext {
  version: VersionDataset;
  classDef: ClassDefinition;
  stance: StanceDefinition;
  mode: GameMode;
  benchmarks: CharacterBenchmarks;
}

/**
 * 1 standard full T1 line gain (%) per season era (aligned with dellbeat/NshmCalculator).
 * Used to convert trait & Lingyun % gains into equivalent standard lines consistently.
 */
function getStandardLineGainPercent(version: VersionDataset): number {
  if (version.features.statSquish) {
    // Season 4 config_KiUpdate.json: max Công Kích (33) = 1.49%
    return version.kiUpdateMaxRates?.['攻击'] ?? 1.49;
  }
  if (version.season === 1) return 1.35;
  if (version.season === 3) return 1.15;
  // Season 2 (2.1.x - 2.3.x): 1 full T1 Công Kích line ~ 1.25% DPS gain
  return 1.25;
}

/**
 * Compute version-specific subtle stat scaling adjustments based on Boss combat constants
 * (e.g. v2.1.2 has lower breakDefense ROI vs v2.2.1+ after -10% defense floor rate).
 */
function getVersionStatModifier(
  key: SubstatKey,
  version: VersionDataset,
  mode: GameMode
): number {
  if (mode !== 'pve') return 1.0;

  // In v4.1.1+ (stat squish), use the exact relative rates from config_KiUpdate.json
  if (version.features.statSquish && version.kiUpdateMaxRates) {
    const baseAtkRate = version.kiUpdateMaxRates['攻击'] || 1.49;
    const kiMap: Partial<Record<SubstatKey, string>> = {
      attack: '攻击',
      mainStat: '力量/气海',
      bossRestraint: '首领克制',
      breakDefense: '破防',
      crit: '会心',
      agility: '身法',
      minMaxAttack: '最大攻击',
      endurance: '耐力',
      vitality: '根骨',
    };
    const zhKey = kiMap[key];
    if (zhKey && version.kiUpdateMaxRates[zhKey] !== undefined) {
      // Blend 50% class weight with 50% official 4.1.1 KiUpdate relative rate
      const rel = version.kiUpdateMaxRates[zhKey] / baseAtkRate;
      return 0.5 + 0.5 * rel;
    }
  }

  // Season 2.1.x: Boss AntiRestraint is very high (13900-16900), so Attack & BossRestraint
  // slightly outperform BreakDefense compared to 2.2.1+
  if (version.id === 'v2_1_2' || version.id === 'v2_1_4') {
    if (key === 'attack' || key === 'mainStat') return 1.05;
    if (key === 'bossRestraint') return 1.04;
    if (key === 'breakDefense') return 0.92;
  }

  // Season 2.2.1+: -10% defense penetration floor makes BreakDefense & ElementAttack scale better
  if (version.formula.defenseFloorRate > 0) {
    if (key === 'breakDefense') return 1.06;
    if (key === 'elementAttack' || key === 'schoolElement') return 1.04;
  }

  // Season 3 (3.1.1+): Higher boss defense & crit resistance boosts Crit and BreakDefense
  if (version.season === 3) {
    if (key === 'crit') return 1.06;
    if (key === 'breakDefense') return 1.08;
  }

  return 1.0;
}

export function findInnerArtDef(version: VersionDataset, artId: string): InnerArtDefinition | undefined {
  return version.innerArts.find((a) => a.id === artId);
}

/**
 * Evaluate a single Inner Art piece under the selected Version, Class/Stance, Mode, and Character Benchmarks.
 */
export function evaluateInnerArt(
  item: InnerArtItem,
  ctx: ScoringContext
): EvaluationResult {
  const { version, classDef, stance, mode, benchmarks } = ctx;
  const weights = stance.weights[mode];
  const artDef = findInnerArtDef(version, item.artId);
  const warnings: CapWarning[] = [];
  const lineGainPct = getStandardLineGainPercent(version);

  const weitingApplied = Boolean(
    stance.hasWeitingSynergy && version.features.longyinWeiting
  );

  if (weitingApplied) {
    warnings.push({
      type: 'weiting_active',
      severity: 'info',
      messageVi:
        'Đã tự động cộng hệ số node Phá Không · Uy Đình (破空·威霆) cho Long Ngâm Trọng Kiếm từ phiên bản v2.2.1.',
    });
  }

  if (!artDef) {
    warnings.push({
      type: 'version_mismatch',
      severity: 'warning',
      messageVi: `Nội Công "${getInnerArtTerm(item.artId).vi}" chưa ra mắt hoặc đã luân chuyển khỏi bể Nội Công ở bản ${version.version}. Điểm đặc tính được tạm tính theo mức cơ bản.`,
    });
  }

  const hitCap = version.recommendedBenchmarks.hitCap;
  const breakDefTarget = version.recommendedBenchmarks.breakDefenseTarget;
  const currentHit = benchmarks.currentHit;
  const currentBreakDef = benchmarks.currentBreakDefense;

  let hitOvercapWarned = false;
  let breakDefLowWarned = false;

  if (
    mode === 'pve' &&
    stance.role === 'dps' &&
    currentBreakDef !== null &&
    currentBreakDef > 0 &&
    currentBreakDef < breakDefTarget * 0.85
  ) {
    breakDefLowWarned = true;
    warnings.push({
      type: 'break_def_low',
      severity: 'warning',
      messageVi: `Phá Phòng hiện tại (${currentBreakDef.toLocaleString('vi-VN')}) đang thấp hơn mốc khuyến nghị của Boss bản ${version.version} (~${breakDefTarget.toLocaleString('vi-VN')}). Ưu tiên giữ dòng Phá Phòng & ${classDef.damageType === 'physical' ? 'Sức Mạnh' : 'Khí Hải'}.`,
    });
  }

  const breakdown: SubstatBreakdown[] = item.substats.map((sub) => {
    const range = version.statRanges[sub.key] ?? { min: 1, max: 100, unit: 'flat' as const };
    const maxVal = range.max > 0 ? range.max : 1;
    const clampedVal = Math.max(0, sub.value);
    const rollPercent = (clampedVal / maxVal) * 100;
    // Allow slight overflow cap at 110% if user inputs legacy/upgraded value
    const normalizedRoll = Math.min(clampedVal / maxVal, 1.1);

    const baseWeight = weights[sub.key] ?? 0.1;
    let effectiveWeight = baseWeight * getVersionStatModifier(sub.key, version, mode);
    let noteVi: string | undefined;
    let overcapped = false;

    // Long Ngâm Trọng Kiếm · Phá Không · Uy Đình boost (v2.2.1+)
    if (weitingApplied) {
      if (
        sub.key === 'attack' ||
        sub.key === 'mainStat' ||
        sub.key === 'elementAttack' ||
        sub.key === 'crit'
      ) {
        effectiveWeight *= 1.12;
      } else if (sub.key === 'breakDefense') {
        effectiveWeight *= 1.08;
      }
    }

    // Dynamic PVE Hit Cap handling
    if (mode === 'pve' && currentHit !== null && currentHit > 0) {
      if (sub.key === 'hit') {
        if (currentHit >= hitCap) {
          effectiveWeight = 0.08;
          overcapped = true;
          noteVi = `Thừa cap Chính Xác (${currentHit}/${hitCap})`;
          if (!hitOvercapWarned) {
            hitOvercapWarned = true;
            warnings.push({
              type: 'hit_overcap',
              severity: 'warning',
              messageVi: `Chính Xác nhân vật (${currentHit.toLocaleString('vi-VN')}) đã chạm/vượt ngưỡng 100% Boss bản ${version.version} (${hitCap.toLocaleString('vi-VN')}). Dòng Chính Xác trên Nội Công gần như không tăng sát thương.`,
            });
          }
        } else if (currentHit + clampedVal > hitCap) {
          const usefulRatio = Math.max(0, (hitCap - currentHit) / Math.max(1, clampedVal));
          effectiveWeight = effectiveWeight * usefulRatio + 0.08 * (1 - usefulRatio);
          overcapped = true;
          noteVi = `Chỉ tận dụng ${Math.round(usefulRatio * 100)}% trước khi chạm cap ${hitCap}`;
          if (!hitOvercapWarned) {
            hitOvercapWarned = true;
            warnings.push({
              type: 'hit_overcap',
              severity: 'warning',
              messageVi: `Cộng thêm +${clampedVal} Chính Xác sẽ vượt mốc 100% Boss (${hitCap.toLocaleString('vi-VN')}), chỉ còn ${Math.round(usefulRatio * 100)}% hiệu lực.`,
            });
          }
        }
      } else if (sub.key === 'agility' && currentHit >= hitCap) {
        // Thân Pháp gives Crit + Hit; when Hit is capped, discount the Hit portion (~22%)
        effectiveWeight *= 0.78;
        noteVi = 'Phần Chính Xác từ Thân Pháp bị thừa cap';
      }
    }

    // Dynamic PVE Low Break Defense boost
    if (breakDefLowWarned && sub.key === 'breakDefense') {
      effectiveWeight *= 1.14;
      noteVi = 'Ưu tiên cao vì nhân vật đang thiếu Phá Phòng';
    }

    const equivalentLines = normalizedRoll * effectiveWeight;

    let status: SubstatBreakdown['status'];
    if (overcapped) {
      status = 'overcap';
    } else if (effectiveWeight >= 0.9 && rollPercent >= 78) {
      status = 'optimal';
    } else if (effectiveWeight >= 0.65 && rollPercent >= 65) {
      status = 'good';
    } else if (effectiveWeight >= 0.35) {
      status = 'marginal';
    } else {
      status = 'wasted';
    }

    return {
      key: sub.key,
      value: clampedVal,
      maxValue: maxVal,
      rollPercent: Math.round(rollPercent * 10) / 10,
      baseWeight: Math.round(baseWeight * 100) / 100,
      effectiveWeight: Math.round(effectiveWeight * 100) / 100,
      equivalentLines: Math.round(equivalentLines * 100) / 100,
      status,
      noteVi,
    };
  });

  const substatLinesOnly = breakdown.reduce((sum, b) => sum + b.equivalentLines, 0);

  // Inner Art Trait & Role Synergy Bonus
  let traitGainPct = artDef ? artDef.baseTraitGain : 3.6;
  let roleFitMultiplier = 1.0;

  if (artDef) {
    const preferredList = stance.preferredArts[mode];
    if (preferredList.includes(artDef.id)) {
      roleFitMultiplier = 1.12;
    } else if (artDef.role === 'universal' || artDef.role === stance.role) {
      roleFitMultiplier = 1.0;
    } else if (
      (stance.role === 'dps' && (artDef.role === 'healer' || artDef.role === 'tank')) ||
      (stance.role === 'healer' && artDef.role === 'dps' && mode === 'pve')
    ) {
      roleFitMultiplier = 0.45;
    } else {
      roleFitMultiplier = 0.72;
    }
  }

  // Extra synergy for Long Ngâm Trọng Kiếm · Phá Không · Uy Đình on key ranged inner arts
  if (
    weitingApplied &&
    artDef &&
    ['dian_ming_lu', 'qin_dan_huo', 'mie_zhen', 'kun_wu_duan_yu', 'lin_feng_jue_ren', 'zhuo_feng_jing_yu'].includes(
      artDef.id
    )
  ) {
    traitGainPct *= 1.08;
  }

  const effectiveTraitGainPct = traitGainPct * roleFitMultiplier;
  // Normalize trait contribution around a 4.5% baseline -> adds ~0.6..1.8 equivalent lines
  const traitLines = Math.max(0, (effectiveTraitGainPct / lineGainPct) * 0.35);

  // Dòng 5 Linh Vận
  const rawLingyunGainPct = item.hasLingyun ? (artDef ? artDef.lingyunGain : 1.2) * roleFitMultiplier : 0;
  const lingyunLines = rawLingyunGainPct / lineGainPct;

  const equivalentLines = substatLinesOnly + lingyunLines;
  const totalEstimatedGainPercent =
    substatLinesOnly * lineGainPct + effectiveTraitGainPct + rawLingyunGainPct;

  // Score 0-100:
  // A 4-line max substat piece with strong class weights (~3.8-4.2 lines) + preferred trait + Lingyun (~1.2 lines) approaches 95-100.
  // Baseline mapping:
  //   substatLinesOnly (0..4.3) contributes up to 74 pts
  //   trait synergy (0..2.2) contributes up to 14 pts
  //   lingyunLines (0..1.8) contributes up to 12 pts
  const substatScore = Math.min(76, (substatLinesOnly / 3.85) * 74);
  const traitScore = Math.min(14, (traitLines / 1.75) * 14);
  const lingyunScore = Math.min(14, lingyunLines * 9.5);
  const score = Math.min(100, Math.max(0, Math.round((substatScore + traitScore + lingyunScore) * 10) / 10));

  let tier: TierGrade;
  if (score >= 82 || equivalentLines >= 3.85) {
    tier = 'S';
  } else if (score >= 66 || equivalentLines >= 2.95) {
    tier = 'A';
  } else if (score >= 48 || equivalentLines >= 2.05) {
    tier = 'B';
  } else {
    tier = 'C';
  }

  // Generate crisp Vietnamese rationale
  const topLines = [...breakdown]
    .sort((a, b) => b.equivalentLines - a.equivalentLines)
    .filter((b) => b.equivalentLines >= 0.55)
    .slice(0, 2)
    .map((b) => getStatTerm(b.key, classDef.damageType).vi);

  const wastedCount = breakdown.filter((b) => b.status === 'wasted' || b.status === 'overcap').length;
  const artNameVi = getInnerArtTerm(item.artId, artDef?.nameVi, artDef?.nameZh).vi;

  let summaryVi: string;
  if (tier === 'S') {
    summaryVi = `${artNameVi} cực phẩm cho ${classDef.nameVi} (${stance.nameVi}): nổi bật ở ${topLines.join(' & ') || 'chỉ số chuẩn'}${item.hasLingyun ? ' kèm Linh Vận' : ''}. Xứng đáng giữ dùng lâu dài.`;
  } else if (tier === 'A') {
    summaryVi = `${artNameVi} chất lượng tốt (${equivalentLines.toFixed(2)} dòng chuẩn), mạnh ở ${topLines.join(' & ') || 'dòng tấn công'}${wastedCount > 0 ? `, chỉ hơi tiếc ${wastedCount} dòng phụ lệch` : ''}. Rất đáng lắp đội hình chính.`;
  } else if (tier === 'B') {
    summaryVi = `${artNameVi} mức dùng tạm (${equivalentLines.toFixed(2)} dòng chuẩn)${wastedCount > 0 ? ` do có ${wastedCount} dòng phụ chưa tối ưu` : ''}. Phù hợp để ghép đủ Chu Thiên 3-3 trước khi đổi phôi đẹp hơn.`;
  } else {
    summaryVi = `${artNameVi} chỉ số còn yếu (${equivalentLines.toFixed(2)} dòng chuẩn) so với mốc bản ${version.version}. Nên dùng làm nguyên liệu cường hóa trừ khi cần gấp điểm nguyên tố.`;
  }

  return {
    equivalentLines: Math.round(equivalentLines * 100) / 100,
    substatLinesOnly: Math.round(substatLinesOnly * 100) / 100,
    traitLines: Math.round(traitLines * 100) / 100,
    lingyunLines: Math.round(lingyunLines * 100) / 100,
    score,
    tier,
    estimatedGainPercent: Math.round(totalEstimatedGainPercent * 100) / 100,
    breakdown,
    warnings,
    summaryVi,
    weitingApplied,
  };
}

export interface ComparisonResult {
  evalA: EvaluationResult;
  evalB: EvaluationResult;
  winner: 'A' | 'B' | 'tie';
  scoreDelta: number;
  linesDelta: number;
  gainPercentDelta: number;
  verdictVi: string;
}

export function compareInnerArts(
  itemA: InnerArtItem,
  itemB: InnerArtItem,
  ctx: ScoringContext
): ComparisonResult {
  const evalA = evaluateInnerArt(itemA, ctx);
  const evalB = evaluateInnerArt(itemB, ctx);
  const gainPercentDelta = Math.round((evalA.estimatedGainPercent - evalB.estimatedGainPercent) * 100) / 100;
  const scoreDelta = Math.round((evalA.score - evalB.score) * 10) / 10;
  const linesDelta = Math.round((evalA.equivalentLines - evalB.equivalentLines) * 100) / 100;

  let winner: 'A' | 'B' | 'tie' = 'tie';
  if (Math.abs(gainPercentDelta) >= 0.05) {
    winner = gainPercentDelta > 0 ? 'A' : 'B';
  } else if (Math.abs(scoreDelta) >= 0.5) {
    winner = scoreDelta > 0 ? 'A' : 'B';
  }

  const nameA = getInnerArtTerm(itemA.artId).vi;
  const nameB = getInnerArtTerm(itemB.artId).vi;

  let verdictVi: string;
  if (winner === 'tie') {
    verdictVi = `Hai viên ${nameA} và ${nameB} cho hiệu quả gần tương đương nhau — hãy chọn viên hỗ trợ kích Chu Thiên tốt hơn.`;
  } else if (winner === 'A') {
    verdictVi = `Viên A (${nameA}) vượt trội hơn +${Math.abs(gainPercentDelta).toFixed(2)}% hiệu quả thực tế (${Math.abs(linesDelta).toFixed(2)} dòng chuẩn) so với Viên B (${nameB}).`;
  } else {
    verdictVi = `Viên B (${nameB}) vượt trội hơn +${Math.abs(gainPercentDelta).toFixed(2)}% hiệu quả thực tế (${Math.abs(linesDelta).toFixed(2)} dòng chuẩn) so với Viên A (${nameA}).`;
  }

  return {
    evalA,
    evalB,
    winner,
    scoreDelta,
    linesDelta,
    gainPercentDelta,
    verdictVi,
  };
}
