import { describe, expect, it } from 'vitest';
import { CLASS_ROSTER, getClassById, getStanceById } from '../../data/classes';
import { STAT_TERMS, getStatTerm } from '../../data/i18n/vi_vng';
import { getVersionDataset } from '../../data/versions';
import type { InnerArtItem } from '../../types/innerArt';
import { compareInnerArts, evaluateInnerArt, type ScoringContext } from '../scoring';

function makeArt(overrides: Partial<InnerArtItem> = {}): InnerArtItem {
  return {
    uid: 'test_1',
    artId: 'lin_feng_jue_ren',
    elements: { metal: 4, wood: 1, water: 0, fire: 0, earth: 0 },
    substats: [
      { key: 'mainStat', value: 29 },
      { key: 'attack', value: 179 },
      { key: 'crit', value: 91 },
      { key: 'breakDefense', value: 262 },
    ],
    hasLingyun: false,
    versionId: 'v2_1_2',
    createdAt: 1,
    ...overrides,
  };
}

function makeCtx(
  versionId: string,
  classId: string,
  stanceId?: string,
  mode: 'pve' | 'pvp' = 'pve',
  benchmarks = { currentHit: null as number | null, currentBreakDefense: null as number | null }
): ScoringContext {
  const version = getVersionDataset(versionId);
  const classDef = getClassById(classId);
  const stance = stanceId ? getStanceById(classDef, stanceId) : classDef.stances[0];
  return { version, classDef, stance, mode, benchmarks };
}

describe('Multi-Version Scoring Engine (v2.1.2 vs v2.2.1 vs v3.1.1 vs v4.1.1+)', () => {
  it('scales identical raw stats accurately down when moving from v2.1.2 to v2.2.1 and v3.1.1', () => {
    const pieceV212Max = makeArt(); // 100% max rolls for v2.1.2

    const ev212 = evaluateInnerArt(pieceV212Max, makeCtx('v2_1_2', 'suimeng'));
    const ev221 = evaluateInnerArt(pieceV212Max, makeCtx('v2_2_1', 'suimeng'));
    const ev311 = evaluateInnerArt(pieceV212Max, makeCtx('v3_1_1', 'suimeng'));

    // In v2.1.2, attack 179 = 100% Max -> Tier S
    expect(ev212.breakdown[1].rollPercent).toBe(100);
    expect(ev212.tier).toBe('S');

    // Same raw stats in v2.2.1 (attack max 269) -> ~66.5% Max
    expect(ev221.breakdown[1].rollPercent).toBeCloseTo((179 / 269) * 100, 0);
    expect(ev221.equivalentLines).toBeLessThan(ev212.equivalentLines);

    // Same raw stats in v3.1.1 (attack max 420) -> ~42.6% Max
    expect(ev311.breakdown[1].rollPercent).toBeCloseTo((179 / 420) * 100, 0);
    expect(ev311.equivalentLines).toBeLessThan(ev221.equivalentLines);
    expect(ev311.score).toBeLessThan(ev221.score);
  });

  it('activates Long Ngâm Trọng Kiếm Phá Không · Uy Đình bonus starting from v2.2.1+', () => {
    const piece212 = makeArt({
      artId: 'dian_ming_lu',
      substats: [
        { key: 'mainStat', value: 29 },
        { key: 'attack', value: 179 },
        { key: 'elementAttack', value: 106 },
        { key: 'crit', value: 91 },
      ],
    });

    const piece221 = makeArt({
      artId: 'dian_ming_lu',
      versionId: 'v2_2_1',
      substats: [
        { key: 'mainStat', value: 44 },
        { key: 'attack', value: 269 },
        { key: 'elementAttack', value: 159 },
        { key: 'crit', value: 137 },
      ],
    });

    const ev212 = evaluateInnerArt(piece212, makeCtx('v2_1_2', 'longyin', 'longyin_zhongjian'));
    const ev221 = evaluateInnerArt(piece221, makeCtx('v2_2_1', 'longyin', 'longyin_zhongjian'));
    const ev221Jinglei = evaluateInnerArt(piece221, makeCtx('v2_2_1', 'longyin', 'longyin_jinglei'));

    expect(ev212.weitingApplied).toBe(false);
    expect(ev221.weitingApplied).toBe(true);
    expect(ev221Jinglei.weitingApplied).toBe(false);

    // Both pieces are 100% rolls for their own version, yet v2.2.1 Trọng Kiếm gets Uy Đình boost
    expect(ev221.substatLinesOnly).toBeGreaterThan(ev212.substatLinesOnly);
    expect(ev221.warnings.some((w) => w.type === 'weiting_active')).toBe(true);
  });

  it('handles Season 4 (v4.1.1+) stat squish accurately', () => {
    const s4Piece = makeArt({
      artId: 'zhuo_xing',
      versionId: 'v4_1_1',
      elements: { metal: 1, wood: 0, water: 0, fire: 4, earth: 0 },
      substats: [
        { key: 'attack', value: 33 },
        { key: 'mainStat', value: 10 },
        { key: 'bossRestraint', value: 1.2 },
        { key: 'crit', value: 66 },
      ],
      hasLingyun: true,
    });

    const ev = evaluateInnerArt(s4Piece, makeCtx('v4_1_1', 'shenxiang'));
    expect(ev.breakdown[0].rollPercent).toBe(100);
    expect(ev.breakdown[1].rollPercent).toBe(100);
    expect(ev.breakdown[2].rollPercent).toBe(100);
    expect(ev.breakdown[3].rollPercent).toBe(100);
    expect(ev.tier).toBe('S');
    expect(ev.score).toBeGreaterThanOrEqual(85);
  });
});

describe('Class, Stance & Mode Differentiation', () => {
  it('contains all 11 classes unlocking at their exact milestone versions', () => {
    expect(CLASS_ROSTER).toHaveLength(11);
    expect(getVersionDataset('v1_3_3').unlockedClasses).not.toContain('xuanji');
    expect(getVersionDataset('v2_1_2').unlockedClasses).toContain('xuanji');
    expect(getVersionDataset('v2_1_2').unlockedClasses).not.toContain('chaoguang');
    expect(getVersionDataset('v2_2_4').unlockedClasses).toContain('chaoguang');
    expect(getVersionDataset('v3_1_1').unlockedClasses).toContain('canglan');
    expect(getVersionDataset('v3_2_4').unlockedClasses).toContain('hongyin');
  });

  it('scores defensive tank substats dramatically higher for Thiết Y Ngự than Toái Mộng DPS', () => {
    const tankPiece = makeArt({
      artId: 'bu_dong_ming_wang',
      elements: { metal: 0, wood: 0, water: 1, fire: 0, earth: 4 },
      substats: [
        { key: 'endurance', value: 28 },
        { key: 'vitality', value: 27 },
        { key: 'defense', value: 260 },
        { key: 'airShield', value: 190 },
      ],
    });

    const evTank = evaluateInnerArt(tankPiece, makeCtx('v2_1_2', 'tieyi', 'tieyi_yu', 'pve'));
    const evDps = evaluateInnerArt(tankPiece, makeCtx('v2_1_2', 'suimeng', 'suimeng_dps', 'pve'));

    expect(evTank.score).toBeGreaterThan(evDps.score + 40);
    expect(evTank.tier).toMatch(/^[SA]$/);
    expect(evDps.tier).toBe('C');
  });

  it('values Element Attack higher for Thần Tương than Toái Mộng, and PVP defensive stats higher for Tố Vấn PVP', () => {
    const elemPiece = makeArt({
      artId: 'cui_feng_di',
      substats: [
        { key: 'elementAttack', value: 106 },
        { key: 'schoolElement', value: 88 },
        { key: 'attack', value: 160 },
        { key: 'crit', value: 82 },
      ],
    });

    const evShenxiang = evaluateInnerArt(elemPiece, makeCtx('v2_1_2', 'shenxiang'));
    const evSuimeng = evaluateInnerArt(elemPiece, makeCtx('v2_1_2', 'suimeng'));
    expect(evShenxiang.equivalentLines).toBeGreaterThan(evSuimeng.equivalentLines);

    const healerPvpPiece = makeArt({
      artId: 'yu_qian_shan',
      elements: { metal: 0, wood: 0, water: 1, fire: 0, earth: 4 },
      substats: [
        { key: 'airShield', value: 195 },
        { key: 'defense', value: 265 },
        { key: 'schoolDefense', value: 145 },
        { key: 'endurance', value: 28 },
      ],
    });

    const evHealerPvp = evaluateInnerArt(healerPvpPiece, makeCtx('v2_1_2', 'suwen', 'suwen_suxin', 'pvp'));
    const evHealerPve = evaluateInnerArt(healerPvpPiece, makeCtx('v2_1_2', 'suwen', 'suwen_suxin', 'pve'));
    expect(evHealerPvp.score).toBeGreaterThan(evHealerPve.score + 20);
  });
});

describe('Dynamic Character Benchmarks (Hit Overcap & Low Break Defense) & Linh Vận', () => {
  it('flags Chính Xác overcap and discounts hit substat when character Hit >= Boss cap', () => {
    const hitPiece = makeArt({
      substats: [
        { key: 'attack', value: 170 },
        { key: 'hit', value: 77 },
        { key: 'crit', value: 85 },
        { key: 'mainStat', value: 27 },
      ],
    });

    const normalEv = evaluateInnerArt(hitPiece, makeCtx('v2_1_2', 'xuanji', undefined, 'pve', { currentHit: 2400, currentBreakDefense: null }));
    const cappedEv = evaluateInnerArt(hitPiece, makeCtx('v2_1_2', 'xuanji', undefined, 'pve', { currentHit: 2900, currentBreakDefense: null }));

    expect(normalEv.warnings.some((w) => w.type === 'hit_overcap')).toBe(false);
    expect(cappedEv.warnings.some((w) => w.type === 'hit_overcap')).toBe(true);
    expect(cappedEv.breakdown[1].status).toBe('overcap');
    expect(cappedEv.breakdown[1].equivalentLines).toBeLessThan(normalEv.breakdown[1].equivalentLines * 0.25);
  });

  it('warns on low Phá Phòng and boosts Phá Phòng substat value', () => {
    const brkPiece = makeArt({
      substats: [
        { key: 'attack', value: 165 },
        { key: 'breakDefense', value: 255 },
        { key: 'crit', value: 80 },
        { key: 'mainStat', value: 26 },
      ],
    });

    const lowBrkEv = evaluateInnerArt(brkPiece, makeCtx('v2_1_2', 'xuehe', undefined, 'pve', { currentHit: null, currentBreakDefense: 3200 }));
    const okBrkEv = evaluateInnerArt(brkPiece, makeCtx('v2_1_2', 'xuehe', undefined, 'pve', { currentHit: null, currentBreakDefense: 5200 }));

    expect(lowBrkEv.warnings.some((w) => w.type === 'break_def_low')).toBe(true);
    expect(okBrkEv.warnings.some((w) => w.type === 'break_def_low')).toBe(false);
    expect(lowBrkEv.breakdown[1].effectiveWeight).toBeGreaterThan(okBrkEv.breakdown[1].effectiveWeight);
  });

  it('increases equivalent lines and picks the Linh Vận piece in 1-vs-1 comparison', () => {
    const base = makeArt({ hasLingyun: false });
    const withLingyun = makeArt({ uid: 'test_2', hasLingyun: true });
    const cmp = compareInnerArts(withLingyun, base, makeCtx('v2_1_2', 'longyin', 'longyin_jinglei'));

    expect(cmp.winner).toBe('A');
    expect(cmp.linesDelta).toBeGreaterThan(1.0);
    expect(cmp.gainPercentDelta).toBeGreaterThan(1.5);
  });
});

describe('VNG Vietnamese Terminology Dictionary Compliance (Section 6)', () => {
  it('strictly enforces official VNG Vietnamese terms including Sức Mạnh instead of Lực Đạo', () => {
    expect(STAT_TERMS.strength.vi).toBe('Sức Mạnh');
    expect(STAT_TERMS.qiHai.vi).toBe('Khí Hải');
    expect(getStatTerm('mainStat', 'physical').vi).toBe('Sức Mạnh');
    expect(getStatTerm('mainStat', 'internal').vi).toBe('Khí Hải');
    expect(STAT_TERMS.attack.vi).toBe('Công Kích');
    expect(STAT_TERMS.maxAttack.vi).toBe('Công Kích Tối Đa');
    expect(STAT_TERMS.breakDefense.vi).toBe('Phá Phòng');
    expect(STAT_TERMS.breakShield.vi).toBe('Phá Khiên');
    expect(STAT_TERMS.crit.vi).toBe('Hội Tâm');
    expect(STAT_TERMS.critDamage.vi).toBe('ST Hội Tâm');
    expect(STAT_TERMS.hit.vi).toBe('Chính Xác');
    expect(STAT_TERMS.bossRestraint.vi).toBe('Khắc Chế Thủ Lĩnh');
    expect(STAT_TERMS.schoolRestraint.vi).toBe('Khắc Chế Lưu Phái');
    expect(STAT_TERMS.elementAttack.vi).toBe('Tấn Công Toàn Nguyên Tố');
    expect(STAT_TERMS.schoolElement.vi).toBe('Công Nguyên Tố');
    expect(STAT_TERMS.agility.vi).toBe('Thân Pháp');
    expect(STAT_TERMS.vitality.vi).toBe('Căn Cốt');
    expect(STAT_TERMS.endurance.vi).toBe('Nại Lực');
    expect(STAT_TERMS.maxHp.vi).toBe('Khí Huyết');
    expect(STAT_TERMS.defense.vi).toBe('Phòng Ngự');
    expect(STAT_TERMS.block.vi).toBe('Đỡ Đòn');
    expect(STAT_TERMS.airShield.vi).toBe('Khiên Khí');
    expect(STAT_TERMS.lingyun.vi).toBe('Linh Vận');
  });
});
