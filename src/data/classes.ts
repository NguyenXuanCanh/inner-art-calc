import type { ClassDefinition, StanceDefinition, SubstatKey } from '../types/innerArt';

/**
 * Trọng số dòng phụ chuẩn hóa (1.00 = 1 dòng chuẩn T1 Công Kích tối đa).
 * Thiết kế theo công thức thực tế của dellbeat/NshmCalculator & meta PVE/PVP Nghịch Thủy Hàn.
 */

const BASE_DPS_PVE_WEIGHTS: Partial<Record<SubstatKey, number>> = {
  mainStat: 1.08,
  attack: 1.0,
  minMaxAttack: 0.72,
  bossRestraint: 0.78,
  crit: 0.84,
  hit: 0.82,
  breakDefense: 0.80,
  agility: 0.78,
  elementAttack: 0.76,
  schoolElement: 0.62,
  vitality: 0.14,
  endurance: 0.10,
  breakShield: 0.05,
  airShield: 0.04,
  defense: 0.04,
  maxHp: 0.03,
  schoolRestraint: 0.05,
  schoolDefense: 0.03,
};

const BASE_DPS_PVP_WEIGHTS: Partial<Record<SubstatKey, number>> = {
  mainStat: 1.05,
  attack: 0.98,
  schoolRestraint: 0.94,
  breakShield: 0.96,
  crit: 0.88,
  hit: 0.84,
  breakDefense: 0.82,
  agility: 0.82,
  minMaxAttack: 0.68,
  elementAttack: 0.74,
  schoolElement: 0.58,
  airShield: 0.42,
  defense: 0.36,
  schoolDefense: 0.40,
  maxHp: 0.34,
  vitality: 0.36,
  endurance: 0.36,
  bossRestraint: 0.04,
};

const BASE_TANK_PVE_WEIGHTS: Partial<Record<SubstatKey, number>> = {
  endurance: 1.04,
  vitality: 0.96,
  defense: 1.0,
  maxHp: 0.90,
  airShield: 0.88,
  mainStat: 0.68,
  attack: 0.64,
  hit: 0.58,
  bossRestraint: 0.52,
  breakDefense: 0.50,
  crit: 0.46,
  agility: 0.45,
  minMaxAttack: 0.40,
  elementAttack: 0.35,
  schoolElement: 0.25,
  schoolDefense: 0.30,
  breakShield: 0.10,
  schoolRestraint: 0.05,
};

const BASE_TANK_PVP_WEIGHTS: Partial<Record<SubstatKey, number>> = {
  airShield: 1.06,
  defense: 1.04,
  schoolDefense: 1.02,
  endurance: 1.0,
  vitality: 0.96,
  maxHp: 0.92,
  schoolRestraint: 0.52,
  attack: 0.48,
  mainStat: 0.50,
  breakShield: 0.48,
  hit: 0.44,
  crit: 0.40,
  agility: 0.42,
  breakDefense: 0.36,
  minMaxAttack: 0.32,
  elementAttack: 0.30,
  schoolElement: 0.20,
  bossRestraint: 0.02,
};

const BASE_HEALER_PVE_WEIGHTS: Partial<Record<SubstatKey, number>> = {
  mainStat: 1.12,
  attack: 1.02,
  minMaxAttack: 0.78,
  crit: 0.88,
  agility: 0.74,
  elementAttack: 0.68,
  schoolElement: 0.52,
  hit: 0.64,
  breakDefense: 0.62,
  bossRestraint: 0.60,
  vitality: 0.48,
  endurance: 0.44,
  defense: 0.42,
  maxHp: 0.44,
  airShield: 0.40,
  schoolDefense: 0.12,
  breakShield: 0.05,
  schoolRestraint: 0.04,
};

const BASE_HEALER_PVP_WEIGHTS: Partial<Record<SubstatKey, number>> = {
  mainStat: 1.08,
  attack: 0.96,
  airShield: 0.98,
  defense: 0.96,
  schoolDefense: 0.96,
  endurance: 0.94,
  vitality: 0.92,
  maxHp: 0.90,
  crit: 0.78,
  minMaxAttack: 0.66,
  agility: 0.64,
  elementAttack: 0.48,
  schoolElement: 0.35,
  hit: 0.35,
  breakDefense: 0.32,
  breakShield: 0.18,
  schoolRestraint: 0.12,
  bossRestraint: 0.02,
};

function mergeWeights(
  base: Partial<Record<SubstatKey, number>>,
  overrides: Partial<Record<SubstatKey, number>>
): Partial<Record<SubstatKey, number>> {
  return { ...base, ...overrides };
}

export const CLASS_ROSTER: ClassDefinition[] = [
  {
    id: 'suimeng',
    nameVi: 'Toái Mộng',
    nameZh: '碎梦',
    damageType: 'physical',
    elementFlavorVi: 'Ngoại Công · Cận Chiến / Bộc Phát',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'suimeng_dps',
        nameVi: 'Ảnh Sát (DPS)',
        nameZh: '碎梦输出',
        role: 'dps',
        descriptionVi: 'Ưu tiên Sức Mạnh, Thân Pháp, Hội Tâm và Công Kích để tối đa hóa sát thương bộc phát.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['metal', 'fire'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            agility: 0.92,
            crit: 0.92,
            attack: 1.02,
            breakDefense: 0.84,
            elementAttack: 0.72,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            agility: 0.92,
            crit: 0.94,
            breakShield: 1.02,
            schoolRestraint: 0.98,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'po_fu', 'ri_yue', 'duan_jin_ge', 'guan_tian_qiong', 'jun_sheng', 'po_xiao_cui_xing', 'cai_feng'],
          pvp: ['po_fu', 'ri_yue', 'duan_jin_ge', 'xiao_gan_ge', 'lin_feng_jue_ren', 'fu_yang_tai_xu'],
        },
      },
    ],
  },
  {
    id: 'tieyi',
    nameVi: 'Thiết Y',
    nameZh: '铁衣',
    damageType: 'physical',
    elementFlavorVi: 'Ngoại Công · Ngự (Tanker) / Phá (Đấu Sĩ)',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'tieyi_yu',
        nameVi: 'Tư Thế Ngự (Tanker)',
        nameZh: '御铁衣',
        role: 'tank',
        descriptionVi: 'Chống chịu tuyến đầu: ưu tiên Nại Lực, Căn Cốt, Phòng Ngự, Khí Huyết và Khiên Khí.',
        preferredZhouTian: { pve: ['earth', 'water'], pvp: ['earth', 'water'] },
        weights: {
          pve: mergeWeights(BASE_TANK_PVE_WEIGHTS, {
            endurance: 1.08,
            defense: 1.04,
            vitality: 1.0,
            airShield: 0.92,
          }),
          pvp: mergeWeights(BASE_TANK_PVP_WEIGHTS, {
            airShield: 1.10,
            defense: 1.08,
            schoolDefense: 1.06,
            endurance: 1.04,
          }),
        },
        preferredArts: {
          pve: ['bu_dong_ming_wang', 'yu_qian_shan', 'chen_yuan', 'han_hai_men', 'lie_zhong_ya', 'gu_lei'],
          pvp: ['bu_dong_ming_wang', 'yu_qian_shan', 'chen_yuan', 'zhi_shui_jue', 'lie_zhong_ya', 'gu_lei'],
        },
      },
      {
        id: 'tieyi_po',
        nameVi: 'Tư Thế Phá (DPS)',
        nameZh: '破铁衣',
        role: 'dps',
        descriptionVi: 'Đấu sĩ sát thương cao: ưu tiên Sức Mạnh, Công Kích, Phá Phòng và Khắc Chế Thủ Lĩnh.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'earth'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            breakDefense: 0.92,
            attack: 1.02,
            endurance: 0.32,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            breakDefense: 0.90,
            endurance: 0.48,
            airShield: 0.52,
          }),
        },
        preferredArts: {
          pve: ['po_fu', 'ri_yue', 'lin_feng_jue_ren', 'kun_wu_duan_yu', 'qin_dan_huo', 'zhan_yan_jue'],
          pvp: ['po_fu', 'ri_yue', 'xiao_gan_ge', 'bu_dong_ming_wang', 'han_hai_men'],
        },
      },
    ],
  },
  {
    id: 'xuehe',
    nameVi: 'Huyết Hà',
    nameZh: '血河',
    damageType: 'physical',
    elementFlavorVi: 'Ngoại Công · Đấu Sĩ Tầm Trung / Duy Trì',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'xuehe_dps',
        nameVi: 'Thiết Kỵ (DPS)',
        nameZh: '血河输出',
        role: 'dps',
        descriptionVi: 'Ưu tiên Sức Mạnh, Công Kích, Thân Pháp; Căn Cốt chuyển hóa một phần Công Kích (nội tại Huyết Hà).',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'earth'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.12,
            attack: 1.02,
            agility: 0.84,
            breakDefense: 0.86,
            vitality: 0.42, // Huyết Hà đặc chất chuyển Căn Cốt -> Công Kích
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            mainStat: 1.08,
            vitality: 0.56,
            breakShield: 0.98,
            airShield: 0.50,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'po_fu', 'ri_yue', 'fen_hui', 'qin_dan_huo', 'zhan_yan_jue'],
          pvp: ['ri_yue', 'po_fu', 'xiao_gan_ge', 'bu_dong_ming_wang', 'han_hai_men', 'fu_yang_tai_xu'],
        },
      },
    ],
  },
  {
    id: 'shenxiang',
    nameVi: 'Thần Tương',
    nameZh: '神相',
    damageType: 'internal',
    elementFlavorVi: 'Nội Công · DPS Tầm Xa Nguyên Tố Hỏa / Băng / Phong',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'shenxiang_dps',
        nameVi: 'Cầm Kiếm (Nguyên Tố DPS)',
        nameZh: '神相输出',
        role: 'dps',
        descriptionVi: 'Tận dụng Tấn Công Toàn Nguyên Tố, Công Nguyên Tố, Khí Hải, Thân Pháp và Hội Tâm.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            attack: 1.00,
            elementAttack: 0.96,
            schoolElement: 0.82,
            agility: 0.88,
            crit: 0.88,
            breakDefense: 0.74,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            elementAttack: 0.92,
            schoolElement: 0.76,
            schoolRestraint: 0.98,
            agility: 0.86,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'cui_feng_di', 'ri_yue', 'mie_zhen', 'zhuo_feng_jing_yu', 'zhuo_xing'],
          pvp: ['ri_yue', 'mie_zhen', 'cui_feng_di', 'fu_yang_tai_xu', 'xiao_gan_ge', 'zhuo_feng_jing_yu'],
        },
      },
    ],
  },
  {
    id: 'suwen',
    nameVi: 'Tố Vấn',
    nameZh: '素问',
    damageType: 'internal',
    elementFlavorVi: 'Nội Công · Tố Tâm (Healer) / Thiên Vấn (DPS)',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'suwen_suxin',
        nameVi: 'Tố Tâm (Healer / Buff)',
        nameZh: '素心治疗',
        role: 'healer',
        descriptionVi: 'Trị liệu & hỗ trợ: ưu tiên Khí Hải, Công Kích, Hội Tâm (PVE); thêm Khiên Khí, Phòng Ngự, Kháng Lưu Phái (PVP).',
        preferredZhouTian: { pve: ['water', 'wood'], pvp: ['water', 'earth'] },
        weights: {
          pve: BASE_HEALER_PVE_WEIGHTS,
          pvp: BASE_HEALER_PVP_WEIGHTS,
        },
        preferredArts: {
          pve: ['yu_chun_lin', 'ling_xi', 'mu_yun_xi', 'fu_yang_tai_xu', 'tong_wei', 'wang_jing_chuan', 'chen_lang', 'zhu_ming', 'wu_yun_yao'],
          pvp: ['fu_yang_tai_xu', 'yu_qian_shan', 'bu_dong_ming_wang', 'zhi_shui_jue', 'yu_chun_lin', 'lie_zhong_ya', 'gu_lei'],
        },
      },
      {
        id: 'suwen_tianwen',
        nameVi: 'Thiên Vấn (DPS Tầm Xa)',
        nameZh: '天问输出',
        role: 'dps',
        descriptionVi: 'Tư thế sát thương tầm xa: ưu tiên Khí Hải, Công Kích, Hội Tâm, Chính Xác và Tấn Công Toàn Nguyên Tố.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            attack: 1.02,
            crit: 0.88,
            hit: 0.86,
            elementAttack: 0.84,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            mainStat: 1.06,
            elementAttack: 0.82,
            crit: 0.90,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'chong_xu', 'po_fu', 'ri_yue', 'qin_dan_huo'],
          pvp: ['ri_yue', 'po_fu', 'fu_yang_tai_xu', 'xiao_gan_ge'],
        },
      },
    ],
  },
  {
    id: 'jiuling',
    nameVi: 'Cửu Linh',
    nameZh: '九灵',
    damageType: 'internal',
    elementFlavorVi: 'Nội Công · Triệu Hồi Sư / DPS Tầm Xa',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'jiuling_dps',
        nameVi: 'Dược Nhân (DPS)',
        nameZh: '九灵输出',
        role: 'dps',
        descriptionVi: 'Ưu tiên Khí Hải, Công Kích, Thân Pháp, Hội Tâm; Nại Lực chuyển hóa thêm Công Kích (đặc chất Cửu Linh).',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            attack: 1.02,
            agility: 0.86,
            elementAttack: 0.84,
            endurance: 0.40, // Cửu Linh đặc chất chuyển Nại Lực -> Công Kích
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            endurance: 0.56,
            schoolRestraint: 0.98,
            breakShield: 0.98,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'po_fu', 'ri_yue', 'mie_zhen', 'dian_ming_lu', 'qin_dan_huo'],
          pvp: ['ri_yue', 'po_fu', 'mie_zhen', 'fu_yang_tai_xu', 'xiao_gan_ge'],
        },
      },
    ],
  },
  {
    id: 'longyin',
    nameVi: 'Long Ngâm',
    nameZh: '龙吟',
    damageType: 'internal',
    elementFlavorVi: 'Nội Công · Kinh Lôi (Cận Chiến) / Trọng Kiếm - Kiếm Ý (Đánh Xa)',
    minVersion: 'v1_3_3',
    stances: [
      {
        id: 'longyin_jinglei',
        nameVi: 'Nhánh Kinh Lôi (Cận Chiến)',
        nameZh: '惊雷流',
        role: 'dps',
        descriptionVi: 'Áp sát linh hoạt, tốc độ cao: ưu tiên Khí Hải, Công Kích, Phá Phòng, Hội Tâm và Tấn Công Toàn Nguyên Tố.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['metal', 'fire'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            attack: 1.02,
            breakDefense: 0.90,
            crit: 0.88,
            elementAttack: 0.84,
            vitality: 0.34, // Long Ngâm đặc chất chuyển Căn Cốt nhẹ
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            breakDefense: 0.88,
            breakShield: 1.02,
            crit: 0.92,
            vitality: 0.46,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'po_fu', 'ri_yue', 'dian_ming_lu', 'po_chong_yun', 'zhan_yan_jue'],
          pvp: ['po_fu', 'ri_yue', 'xiao_gan_ge', 'fu_yang_tai_xu', 'lin_feng_jue_ren'],
        },
      },
      {
        id: 'longyin_zhongjian',
        nameVi: 'Nhánh Trọng Kiếm / Kiếm Ý (Đánh Xa)',
        nameZh: '重剑/剑意流',
        role: 'dps',
        hasWeitingSynergy: true,
        descriptionVi: 'Lối đánh tầm xa dồn Kiếm Ý. Từ bản v2.2.1 trở lên tự động kích hoạt hệ số node Phá Không · Uy Đình (破空·威霆).',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['metal', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.12,
            attack: 1.04,
            elementAttack: 0.92,
            schoolElement: 0.78,
            crit: 0.90,
            breakDefense: 0.88,
            vitality: 0.34,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            mainStat: 1.08,
            elementAttack: 0.88,
            schoolRestraint: 0.98,
            crit: 0.92,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'dian_ming_lu', 'mie_zhen', 'qin_dan_huo', 'guan_tian_qiong', 'zhuo_feng_jing_yu'],
          pvp: ['ri_yue', 'mie_zhen', 'po_fu', 'xiao_gan_ge', 'qin_dan_huo'],
        },
      },
    ],
  },
  {
    id: 'xuanji',
    nameVi: 'Huyền Cơ',
    nameZh: '玄机',
    damageType: 'physical',
    elementFlavorVi: 'Ngoại Công · DPS Tầm Xa Cơ Động / Cơ Quan (Mở từ v2.1.1)',
    minVersion: 'v2_1_2',
    stances: [
      {
        id: 'xuanji_dps',
        nameVi: 'Thiên Cơ (DPS Tầm Xa)',
        nameZh: '玄机输出',
        role: 'dps',
        descriptionVi: 'Cơ động cao, triệu hồi cơ quan: ưu tiên Thân Pháp (chuyển Công Nguyên Tố + Hội Tâm + Chính Xác), Sức Mạnh và Công Kích.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['metal', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            agility: 0.96, // Huyền Cơ đại đặc chất chuyển Thân Pháp -> Nguyên Tố + Hội Tâm + Chính Xác
            attack: 1.02,
            crit: 0.92,
            elementAttack: 0.88,
            schoolElement: 0.72,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            agility: 0.96,
            crit: 0.94,
            schoolRestraint: 1.00,
            breakShield: 0.98,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'po_fu', 'ri_yue', 'duan_jin_ge', 'mie_zhen', 'guan_tian_qiong', 'jun_sheng'],
          pvp: ['po_fu', 'ri_yue', 'fu_yang_tai_xu', 'xiao_gan_ge', 'lin_feng_jue_ren'],
        },
      },
    ],
  },
  {
    id: 'chaoguang',
    nameVi: 'Triều Quang',
    nameZh: '潮光',
    damageType: 'internal',
    elementFlavorVi: 'Nội Công Thủy · Liên Y (Đánh Xa) / Thủy Ý (Cận Chiến) (Mở từ v2.2.4)',
    minVersion: 'v2_2_4',
    stances: [
      {
        id: 'chaoguang_lianyi',
        nameVi: 'Tư Thế Liên Y (Đánh Xa)',
        nameZh: '涟漪远程',
        role: 'dps',
        descriptionVi: 'Nội công Thủy tầm xa: ưu tiên Khí Hải, Tấn Công Toàn Nguyên Tố, Công Kích và Hội Tâm.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            elementAttack: 0.94,
            schoolElement: 0.80,
            crit: 0.88,
            agility: 0.86,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            elementAttack: 0.90,
            schoolRestraint: 0.98,
            crit: 0.90,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'cui_feng_di', 'qin_dan_huo', 'guan_tian_qiong', 'zhuo_feng_jing_yu'],
          pvp: ['ri_yue', 'po_fu', 'fu_yang_tai_xu', 'cui_feng_di', 'xiao_gan_ge'],
        },
      },
      {
        id: 'chaoguang_shuiyi',
        nameVi: 'Tư Thế Thủy Ý (Cận Chiến)',
        nameZh: '水意近战',
        role: 'dps',
        descriptionVi: 'Nội công Thủy cận chiến bộc phát: ưu tiên Khí Hải, Công Kích, Phá Phòng và Hội Tâm.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['metal', 'water'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            attack: 1.02,
            breakDefense: 0.90,
            crit: 0.90,
            elementAttack: 0.86,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            breakDefense: 0.88,
            breakShield: 1.00,
            airShield: 0.48,
          }),
        },
        preferredArts: {
          pve: ['lin_feng_jue_ren', 'kun_wu_duan_yu', 'po_fu', 'qin_dan_huo', 'zhan_yan_jue'],
          pvp: ['po_fu', 'ri_yue', 'xiao_gan_ge', 'wang_jing_chuan', 'fu_yang_tai_xu'],
        },
      },
    ],
  },
  {
    id: 'canglan',
    nameVi: 'Thương Lan',
    nameZh: '沧澜',
    damageType: 'physical',
    elementFlavorVi: 'Ngoại Công Thủy · Cuồng Lan (DPS) / Trấn Hải (Tanker) (Mở từ v3.1.1)',
    minVersion: 'v3_1_1',
    stances: [
      {
        id: 'canglan_kuanglan',
        nameVi: 'Tư Thế Cuồng Lan (DPS)',
        nameZh: '狂澜输出',
        role: 'dps',
        descriptionVi: 'Đấu sĩ Ngoại công Thủy sát thương cao: ưu tiên Sức Mạnh, Công Kích, Phá Phòng và Hội Tâm.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['metal', 'fire'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.12,
            attack: 1.02,
            breakDefense: 0.92,
            crit: 0.90,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            breakDefense: 0.90,
            breakShield: 1.00,
            schoolRestraint: 0.98,
          }),
        },
        preferredArts: {
          pve: ['po_xiao_cui_xing', 'po_ji', 'rong_jia', 'zhui_xu_jin', 'lin_feng_jue_ren', 'kun_wu_duan_yu'],
          pvp: ['zhui_xu_jin', 'po_fu', 'ri_yue', 'bu_dong_ming_wang', 'po_ji'],
        },
      },
      {
        id: 'canglan_zhenhai',
        nameVi: 'Tư Thế Trấn Hải (Tanker)',
        nameZh: '镇海承伤',
        role: 'tank',
        descriptionVi: 'Tanker Mùa 3: ưu tiên Phòng Ngự, Nại Lực, Căn Cốt, Khí Huyết và Khiên Khí.',
        preferredZhouTian: { pve: ['earth', 'water'], pvp: ['earth', 'water'] },
        weights: {
          pve: mergeWeights(BASE_TANK_PVE_WEIGHTS, {
            endurance: 1.06,
            defense: 1.04,
            vitality: 1.00,
          }),
          pvp: mergeWeights(BASE_TANK_PVP_WEIGHTS, {
            airShield: 1.08,
            defense: 1.06,
            schoolDefense: 1.06,
          }),
        },
        preferredArts: {
          pve: ['bu_dong_ming_wang', 'yu_qian_shan', 'lie_zhong_ya', 'chen_yuan', 'gu_lei'],
          pvp: ['bu_dong_ming_wang', 'yu_qian_shan', 'lie_zhong_ya', 'zhi_shui_jue', 'gu_lei'],
        },
      },
    ],
  },
  {
    id: 'hongyin',
    nameVi: 'Hồng Âm',
    nameZh: '鸿音',
    damageType: 'internal',
    elementFlavorVi: 'Nội Công Thổ · Kinh Hồng (DPS) / Diệu Âm (Healer) (Mở từ v3.2.4)',
    minVersion: 'v3_2_4',
    stances: [
      {
        id: 'hongyin_jinghong',
        nameVi: 'Tư Thế Kinh Hồng (DPS Tầm Xa)',
        nameZh: '惊鸿输出',
        role: 'dps',
        descriptionVi: 'Nội công Thổ tầm xa: ưu tiên Khí Hải, Công Kích, Tấn Công Toàn Nguyên Tố và Hội Tâm.',
        preferredZhouTian: { pve: ['metal', 'fire'], pvp: ['fire', 'wood'] },
        weights: {
          pve: mergeWeights(BASE_DPS_PVE_WEIGHTS, {
            mainStat: 1.10,
            elementAttack: 0.92,
            crit: 0.90,
            agility: 0.86,
          }),
          pvp: mergeWeights(BASE_DPS_PVP_WEIGHTS, {
            elementAttack: 0.88,
            schoolRestraint: 0.98,
            crit: 0.92,
          }),
        },
        preferredArts: {
          pve: ['po_xiao_cui_xing', 'po_ji', 'rong_jia', 'lin_feng_jue_ren', 'kun_wu_duan_yu', 'zhuo_xing'],
          pvp: ['ri_yue', 'zhui_xu_jin', 'fu_yang_tai_xu', 'po_ji'],
        },
      },
      {
        id: 'hongyin_miaoyin',
        nameVi: 'Tư Thế Diệu Âm (Healer / Hỗ Trợ)',
        nameZh: '妙音辅助',
        role: 'healer',
        descriptionVi: 'Hỗ trợ & trị liệu toàn đội: ưu tiên Khí Hải, Công Kích, Hội Tâm (PVE) và Khiên Khí, Phòng Ngự (PVP).',
        preferredZhouTian: { pve: ['water', 'wood'], pvp: ['water', 'earth'] },
        weights: {
          pve: BASE_HEALER_PVE_WEIGHTS,
          pvp: BASE_HEALER_PVP_WEIGHTS,
        },
        preferredArts: {
          pve: ['chen_lang', 'yu_chun_lin', 'ling_xi', 'wang_jing_chuan', 'fu_yang_tai_xu', 'zhu_ming', 'wu_yun_yao'],
          pvp: ['chen_lang', 'fu_yang_tai_xu', 'yu_qian_shan', 'bu_dong_ming_wang', 'gu_lei'],
        },
      },
    ],
  },
];

export function getClassById(classId: string): ClassDefinition {
  return CLASS_ROSTER.find((c) => c.id === classId) ?? CLASS_ROSTER[6]; // Default Long Ngâm or first
}

export function getStanceById(classDef: ClassDefinition, stanceId: string): StanceDefinition {
  return classDef.stances.find((s) => s.id === stanceId) ?? classDef.stances[0];
}
