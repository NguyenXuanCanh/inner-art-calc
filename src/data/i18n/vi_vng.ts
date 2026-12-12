/**
 * Từ điển chuẩn hóa thuật ngữ tiếng Việt — Server VNG (Nghịch Thủy Hàn / 逆水寒手游)
 *
 * Bạn có thể chỉnh sửa trực tiếp bất kỳ tên thuộc tính, tên Nội Công, hay tên Môn Phái nào
 * tại file này mà không cần đụng vào logic tính toán hay dữ liệu JSON phiên bản.
 */

export interface TermEntry {
  /** Tên tiếng Việt hiển thị chính thức (Server VNG) */
  vi: string;
  /** Tên tiếng Trung gốc để hiển thị trong tooltip đối chiếu */
  zh: string;
  /** Tên viết tắt cho bảng hẹp / mobile (tùy chọn) */
  shortVi?: string;
}

/**
 * 1. Bảng ánh xạ dòng thuộc tính Nội Công & Nhân Vật (Bắt buộc theo chuẩn VNG)
 */
export const STAT_TERMS: Record<string, TermEntry> = {
  // Chỉ số tấn công chính
  attack: { vi: 'Công Kích', zh: '攻击', shortVi: 'Công Kích' },
  maxAttack: { vi: 'Công Kích Tối Đa', zh: '最大攻击', shortVi: 'Công Tối Đa' },
  minAttack: { vi: 'Công Kích Tối Thiểu', zh: '最小攻击', shortVi: 'Công Tối Thiểu' },
  minMaxAttack: { vi: 'Công Kích Tối Đa / Tối Thiểu', zh: '大小攻', shortVi: 'Đại/Tiểu Công' },
  breakDefense: { vi: 'Phá Phòng', zh: '破防', shortVi: 'Phá Phòng' },
  breakShield: { vi: 'Phá Khiên', zh: '破盾', shortVi: 'Phá Khiên' },
  crit: { vi: 'Hội Tâm', zh: '会心', shortVi: 'Hội Tâm' },
  critDamage: { vi: 'ST Hội Tâm', zh: '会心伤害', shortVi: 'ST Hội Tâm' },
  hit: { vi: 'Chính Xác', zh: '命中', shortVi: 'Chính Xác' },
  bossRestraint: { vi: 'Khắc Chế Thủ Lĩnh', zh: '首领克制', shortVi: 'KC Thủ Lĩnh' },
  schoolRestraint: { vi: 'Khắc Chế Lưu Phái', zh: '流派克制', shortVi: 'KC Lưu Phái' },
  elementAttack: { vi: 'Tấn Công Toàn Nguyên Tố', zh: '全元素攻击', shortVi: 'Toàn Nguyên Tố' },
  schoolElement: { vi: 'Công Nguyên Tố', zh: '元素攻击', shortVi: 'Công Nguyên Tố' },

  // Ngũ duy cơ bản (LƯU Ý: VNG dùng "Sức Mạnh", không dùng "Lực Đạo")
  strength: { vi: 'Sức Mạnh', zh: '力量', shortVi: 'Sức Mạnh' },
  qiHai: { vi: 'Khí Hải', zh: '气海', shortVi: 'Khí Hải' },
  mainStat: { vi: 'Sức Mạnh / Khí Hải', zh: '力量/气海', shortVi: 'SM / Khí Hải' },
  agility: { vi: 'Thân Pháp', zh: '身法', shortVi: 'Thân Pháp' },
  vitality: { vi: 'Căn Cốt', zh: '根骨', shortVi: 'Căn Cốt' },
  endurance: { vi: 'Nại Lực', zh: '耐力', shortVi: 'Nại Lực' },

  // Chỉ số phòng thủ & sinh tồn
  maxHp: { vi: 'Khí Huyết', zh: '气血', shortVi: 'Khí Huyết' },
  defense: { vi: 'Phòng Ngự', zh: '防御', shortVi: 'Phòng Ngự' },
  block: { vi: 'Đỡ Đòn', zh: '格挡', shortVi: 'Đỡ Đòn' },
  airShield: { vi: 'Khiên Khí', zh: '气盾', shortVi: 'Khiên Khí' },
  schoolDefense: { vi: 'Kháng Lưu Phái', zh: '流派抵御', shortVi: 'Kháng Lưu Phái' },
  healIntensity: { vi: 'Cường Độ Trị Liệu', zh: '治疗强度', shortVi: 'Trị Liệu' },

  // Dòng 5 đặc biệt
  lingyun: { vi: 'Linh Vận', zh: '灵韵', shortVi: 'Linh Vận' },
};

/**
 * 2. Bảng ánh xạ 5 Nguyên tố Chu Thiên
 */
export const ELEMENT_TERMS: Record<'metal' | 'wood' | 'water' | 'fire' | 'earth', TermEntry> = {
  metal: { vi: 'Kim', zh: '金' },
  wood: { vi: 'Mộc', zh: '木' },
  water: { vi: 'Thủy', zh: '水' },
  fire: { vi: 'Hỏa', zh: '火' },
  earth: { vi: 'Thổ', zh: '土' },
};

/**
 * 3. Bảng ánh xạ 11 Môn Phái & Tư Thế
 */
export const CLASS_TERMS: Record<string, TermEntry> = {
  suimeng: { vi: 'Toái Mộng', zh: '碎梦' },
  tieyi: { vi: 'Thiết Y', zh: '铁衣' },
  xuehe: { vi: 'Huyết Hà', zh: '血河' },
  shenxiang: { vi: 'Thần Tương', zh: '神相' },
  suwen: { vi: 'Tố Vấn', zh: '素问' },
  jiuling: { vi: 'Cửu Linh', zh: '九灵' },
  longyin: { vi: 'Long Ngâm', zh: '龙吟' },
  xuanji: { vi: 'Huyền Cơ', zh: '玄机' },
  chaoguang: { vi: 'Triều Quang', zh: '潮光' },
  canglan: { vi: 'Thương Lan', zh: '沧澜' },
  hongyin: { vi: 'Hồng Âm', zh: '鸿音' },
};

/**
 * 4. Từ điển toàn bộ tên Nội Công (Chỉnh sửa nhanh tại đây nếu tên trong game VNG khác)
 * Key = ID nội công trong src/data/versions/*.json
 */
export const INNER_ART_TERMS: Record<string, TermEntry> = {
  // --- Mùa 1 & Xuyên Mùa ---
  po_fu: { vi: 'Phá Phủ', zh: '破釜' },
  ri_yue: { vi: 'Nhật Nguyệt Lưỡng Nghi', zh: '日月两仪' },
  po_chong_yun: { vi: 'Phá Trọng Vân', zh: '破重云' },
  duan_jin_ge: { vi: 'Đoạn Kim Qua', zh: '断金戈' },
  dian_ming_lu: { vi: 'Điểm Minh Lô', zh: '点明炉' },
  chong_xu: { vi: 'Xung Hư', zh: '冲虚' },
  mie_zhen: { vi: 'Diệt Trận', zh: '灭阵' },
  cui_feng: { vi: 'Tỏa Phong', zh: '摧锋' },
  ming_gan_ge: { vi: 'Minh Can Qua', zh: '鸣干戈' },
  lie_xing_zhu_yue: { vi: 'Liệt Tinh Trúc Nguyệt', zh: '裂星逐月' },
  jue_dian_fei_guang: { vi: 'Tuyệt Điện Phi Quang', zh: '绝电飞光' },
  fu_yang_tai_xu: { vi: 'Phủ Ngưỡng Thái Hư', zh: '俯仰太虚' },
  mu_yun_xi: { vi: 'Mộc Vân Khê', zh: '沐春风' },
  bai_chuan: { vi: 'Bách Xuyên', zh: '百川' },
  yu_chun_lin: { vi: 'Dục Xuân Lâm', zh: '浴春霖' },
  ling_xi: { vi: 'Linh Tê', zh: '灵犀' },
  bu_dong_ming_wang: { vi: 'Bất Động Minh Vương', zh: '不动明王' },
  yu_qian_shan: { vi: 'Ngự Thiên Sơn', zh: '御千山' },
  chen_yuan: { vi: 'Trầm Uyên', zh: '沉渊' },
  zhi_shui_jue: { vi: 'Chỉ Thủy Quyết', zh: '止水诀' },

  // --- Mùa 2 (2.1.1 – 2.1.4) ---
  lin_feng_jue_ren: { vi: 'Lẫm Phong Tuyệt Nhẫn', zh: '凛风绝刃' },
  kun_wu_duan_yu: { vi: 'Côn Ngô Đoạn Ngọc', zh: '昆吾断玉' },
  liao_ye: { vi: 'Liêu Dã', zh: '燎野' },
  cui_feng_di: { vi: 'Thối Phong Đích', zh: '淬锋镝' },
  fen_hui: { vi: 'Phần Uế', zh: '焚秽' },
  ming_you: { vi: 'Minh Hựu', zh: '明佑' },
  tong_wei: { vi: 'Thông Vi', zh: '通微' },
  han_jin_que: { vi: 'Hám Kim Khuyết', zh: '撼金阙' },
  xiao_gan_ge: { vi: 'Tiêu Can Qua', zh: '销干戈' },
  xu_chun_qiu: { vi: 'Tự Xuân Thu', zh: '序春秋' },

  // --- Mùa 2 (2.2.1 – 2.2.4) ---
  qin_dan_huo: { vi: 'Cầm Đan Hỏa', zh: '擒丹火' },
  guan_tian_qiong: { vi: 'Quán Thiên Khung', zh: '贯天穹' },
  han_hai_men: { vi: 'Hám Hải Môn', zh: '撼海门' },
  lan_kuang_feng: { vi: 'Lãm Cuồng Phong', zh: '揽狂风' },
  wang_jing_chuan: { vi: 'Vọng Kinh Xuyên', zh: '望惊川' },

  // --- Mùa 2 (2.3.1 – 2.3.4) ---
  jun_sheng: { vi: 'Quân Thanh', zh: '钧声' },
  zhan_yan_jue: { vi: 'Trảm Diễm Quyết', zh: '斩焰诀' },
  zhuo_feng_jing_yu: { vi: 'Chước Phong Tịnh Vực', zh: '灼锋净域' },
  lie_zhong_ya: { vi: 'Liệt Trọng Nhai', zh: '裂重崖' },

  // --- Mùa 3 (3.1.1 – 3.2.4) ---
  po_xiao_cui_xing: { vi: 'Phá Tiêu Tồi Tinh', zh: '破霄摧星' },
  po_ji: { vi: 'Phá Kích', zh: '破戟' },
  rong_jia: { vi: 'Dung Giáp', zh: '熔甲' },
  zhui_xu_jin: { vi: 'Trụy Hư Tẫn', zh: '坠虚烬' },
  chen_lang: { vi: 'Trầm Lãng', zh: '沉浪' },

  // --- Mùa 4 (4.1.1+ trích xuất trực tiếp từ NshmCalculator) ---
  cai_feng: { vi: 'Tài Phong', zh: '裁锋' },
  zhuo_xing: { vi: 'Chước Tinh', zh: '灼星' },
  ling_qiong: { vi: 'Linh Khung', zh: '灵穹' },
  zhu_ming: { vi: 'Châu Minh', zh: '珠明' },
  duan_han_mang: { vi: 'Đoán Hàn Mang', zh: '锻寒芒' },
  wu_yun_yao: { vi: 'Ngũ Uẩn Dao', zh: '五蕴谣' },
  gu_lei: { vi: 'Cố Lũy', zh: '固垒' },
  chu_kuang_ge: { vi: 'Sở Cuồng Ca', zh: '楚狂歌' },
  zhong_miao: { vi: 'Chúng Diệu', zh: '众妙' },
  cheng_ying: { vi: 'Thừa Ảnh', zh: '承影' },
  jin_yuan: { vi: 'Tẫn Nguyên', zh: '烬原' },
};

/**
 * Helper tra cứu tên Nội Công ưu tiên từ điển vi_vng.ts (fallback về dữ liệu JSON nếu chưa khai báo).
 */
export function getInnerArtTerm(id: string, fallbackVi?: string, fallbackZh?: string): TermEntry {
  return (
    INNER_ART_TERMS[id] ?? {
      vi: fallbackVi ?? id,
      zh: fallbackZh ?? id,
    }
  );
}

/**
 * Helper tra cứu tên chỉ số ưu tiên từ điển vi_vng.ts (tự đổi "Sức Mạnh" / "Khí Hải" theo loại sát thương của môn phái).
 */
export function getStatTerm(statKey: string, damageType?: 'physical' | 'internal'): TermEntry {
  if (statKey === 'mainStat') {
    if (damageType === 'physical') return STAT_TERMS.strength;
    if (damageType === 'internal') return STAT_TERMS.qiHai;
  }
  return STAT_TERMS[statKey] ?? { vi: statKey, zh: statKey };
}
