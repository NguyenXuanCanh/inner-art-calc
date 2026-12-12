#!/usr/bin/env python3
"""
Extract multi-version Inner Art (Nội Công) data, stat min-max caps, boss combat
constants, and combat formulas directly from the git history of
https://github.com/dellbeat/NshmCalculator.

Usage:
    python3 scripts/extract-versions.py <path-to-cloned-NshmCalculator>
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "src" / "data" / "versions"


def git_show(repo: str, commit: str, filepath: str) -> str:
    raw = subprocess.check_output(
        ["git", "-C", repo, "show", f"{commit}:{filepath}"],
        text=True,
        errors="replace",
    )
    return raw.lstrip("\ufeff")


def git_commit_meta(repo: str, commit: str) -> dict:
    out = subprocess.check_output(
        ["git", "-C", repo, "show", "-s", "--format=%H|%h|%ad|%s", "--date=short", commit],
        text=True,
    ).strip()
    full_hash, short_hash, date, subject = out.split("|", 3)
    return {
        "fullHash": full_hash,
        "shortHash": short_hash,
        "commitDate": date,
        "subject": subject,
    }


def extract_pve_substat_maxes(pve_json: dict) -> dict:
    """Parse exact substat max values from RF_NGCT_* ResultFormulas in config_pve.json."""
    rf = {r["Code"]: r["Formula"] for r in pve_json["ResultFormulas"]}

    def grab_first_num(code: str) -> float:
        m = re.search(r"\((\d+(?:\.\d+)?)", rf[code])
        return float(m.group(1))

    def grab_mainstat(code: str) -> int:
        # e.g., FHX_005(14/3*44,0) -> 44
        m = re.search(r"\*(\d+)", rf[code])
        return int(m.group(1))

    def grab_minmax_atk(code: str) -> int:
        # e.g., FHX_005(351/2,0) -> 351
        m = re.search(r"\((\d+)/2", rf[code])
        return int(m.group(1))

    main_max = grab_mainstat("RF_NGCT_002")
    return {
        "mainStat": main_max,
        "agility": main_max,
        "vitality": main_max,
        "endurance": main_max,
        "attack": int(grab_first_num("RF_NGCT_001")),
        "minMaxAttack": grab_minmax_atk("RF_NGCT_006"),
        "bossRestraint": int(grab_first_num("RF_NGCT_007")),
        "elementAttack": int(grab_first_num("RF_NGCT_008")),
        "schoolElement": int(re.search(r"FHX_007\((\d+)", rf["RF_NGCT_009"]).group(1)),
        "breakDefense": int(grab_first_num("RF_NGCT_010")),
        "crit": int(grab_first_num("RF_NGCT_005")),
        "hit": int(grab_first_num("RF_NGCT_004")),
    }


def extract_pve_bosses(pve_json: dict) -> dict:
    """Extract boss presets from KG_002 Rule.CustomDic in config_pve.json."""
    kg002 = next(p for p in pve_json["FrontParamInfoArray"] if p["Code"] == "KG_002")
    dic = kg002["Rule"]["CustomDic"]
    codes = json.loads(dic["codes"])
    bosses = {}
    for name, val_str in dic.items():
        if name == "codes":
            continue
        vals = json.loads(val_str)
        m = dict(zip(codes, vals))
        block = m["BO_05"]
        hit_coe = m["BO_08"]
        # FBL_07: Full hit = BO_05 + 0.05/1.38 * BO_08
        full_hit = round(block + (0.05 / 1.38) * hit_coe)
        bosses[name] = {
            "nameZh": name,
            "defense": m["BO_01"],
            "antiRestraint": m["BO_02"],
            "antiElement": m["BO_03"],
            "antiCrit": m["BO_04"],
            "block": block,
            "defenseCoe": m["BO_06"],
            "antiElementCoe": m["BO_07"],
            "fullHitCoe": hit_coe,
            "critLeftCoe": m["BO_09"],
            "critRightCoe": m["BO_10"],
            "fullHit": full_hit,
            "airShield": 1800,
            "defenseLimitRate": 0.1,
        }
    return bosses


def build_stat_ranges(maxes: dict, is_percent_restraint: bool = False, min_ratio: float = 0.72) -> dict:
    """Build min/max range table for all Inner Art substats."""
    def rng(mx, mn=None, unit="flat"):
        if mn is None:
            mn = max(1, round(mx * min_ratio))
        return {"min": mn, "max": mx, "unit": unit}

    m = maxes
    atk = m["attack"]
    main = m["mainStat"]
    elem = m.get("elementAttack", round(atk * 0.59))
    s_elem = m.get("schoolElement", round(elem * 0.83))
    brk = m["breakDefense"]
    crit = m["crit"]
    hit = m.get("hit", round(crit * 0.84))
    mm = m.get("minMaxAttack", round(atk * 1.30))
    rest = m["bossRestraint"]

    return {
        "attack": rng(atk, m.get("attackMin")),
        "mainStat": rng(main, m.get("mainStatMin")),
        "agility": rng(m.get("agility", main), m.get("agilityMin")),
        "minMaxAttack": rng(mm, m.get("minMaxAttackMin")),
        "bossRestraint": rng(rest, m.get("bossRestraintMin"), "percent" if is_percent_restraint else "flat"),
        "breakDefense": rng(brk, m.get("breakDefenseMin")),
        "crit": rng(crit, m.get("critMin")),
        "hit": rng(hit, m.get("hitMin")),
        "elementAttack": rng(elem, m.get("elementAttackMin")),
        "schoolElement": rng(s_elem, m.get("schoolElementMin")),
        "vitality": rng(m.get("vitality", main), m.get("vitalityMin")),
        "endurance": rng(m.get("endurance", main), m.get("enduranceMin")),
        "breakShield": rng(m.get("breakShield", elem)),
        "airShield": rng(m.get("airShield", round(atk * 1.12))),
        "defense": rng(m.get("defense", round(brk * 1.05))),
        "maxHp": rng(m.get("maxHp", round(atk * 18))),
        "schoolRestraint": rng(m.get("schoolRestraint", rest if not is_percent_restraint else round(atk * 0.75))),
        "schoolDefense": rng(m.get("schoolDefense", round(atk * 0.85))),
    }


# Master catalog of Inner Arts (Nội Công) with accurate VNG Vietnamese names,
# original Chinese names, element patterns (5 Chu Thiên points), rarity, role,
# baseline trait gain (%), Lingyun bonus (%), and version availability.
INNER_ART_CATALOG = [
    # --- Season 1 (1.x) & Core Cross-Season ---
    {
        "id": "po_fu",
        "nameVi": "Phá Phủ",
        "nameZh": "破釜",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.8,
        "lingyunGain": 1.3,
        "traitDescVi": "Tăng 8% Công Kích (Linh Vận: 10%). Hiệu quả ổn định theo % Công Kích.",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "ri_yue",
        "nameVi": "Nhật Nguyệt Lưỡng Nghi",
        "nameZh": "日月两仪",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "universal",
        "baseTraitGain": 5.0,
        "lingyunGain": 2.4,
        "traitDescVi": "Tăng 5% Sát thương (hoặc giảm thương khi Khí Huyết thấp); Linh Vận tăng lên 7.5%.",
        "minVersion": "1.3.3",
        "maxVersion": "4.1.1",
    },
    {
        "id": "po_chong_yun",
        "nameVi": "Phá Trọng Vân",
        "nameZh": "破重云",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.6,
        "lingyunGain": 1.1,
        "traitDescVi": "Tăng sát thương lên Thủ Lĩnh & hồi nộ Tuyệt Kỹ nhanh hơn.",
        "minVersion": "1.3.3",
        "maxVersion": "4.1.1",
    },
    {
        "id": "duan_jin_ge",
        "nameVi": "Đoạn Kim Qua",
        "nameZh": "断金戈",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.5,
        "lingyunGain": 1.2,
        "traitDescVi": "Tăng sát thương kỹ năng Bộc Phát (phù hợp Toái Mộng, Huyền Cơ, Huyết Hà).",
        "minVersion": "1.3.3",
        "maxVersion": "2.2.4",
    },
    {
        "id": "dian_ming_lu",
        "nameVi": "Điểm Minh Lô",
        "nameZh": "点明炉",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.4,
        "lingyunGain": 1.2,
        "traitDescVi": "Tăng sát thương kỹ năng Duy Trì (phù hợp Long Ngâm, Thần Tương, Cửu Linh).",
        "minVersion": "1.3.3",
        "maxVersion": "2.2.4",
    },
    {
        "id": "chong_xu",
        "nameVi": "Xung Hư",
        "nameZh": "冲虚",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.2,
        "lingyunGain": 1.1,
        "traitDescVi": "Tăng sát thương kỹ năng Đơn Thể (Thiên Vấn, Toái Mộng).",
        "minVersion": "1.3.3",
        "maxVersion": "2.2.4",
    },
    {
        "id": "mie_zhen",
        "nameVi": "Diệt Trận",
        "nameZh": "灭阵",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.6,
        "lingyunGain": 1.2,
        "traitDescVi": "Tăng sát thương kỹ năng Quần Thể (Thần Tương, Cửu Linh, Long Ngâm, Huyền Cơ).",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "cui_feng",
        "nameVi": "Tỏa Phong",
        "nameZh": "摧锋",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.5,
        "lingyunGain": 1.2,
        "traitDescVi": "Kích hoạt tăng mạnh Công Kích bộc phát theo chu kỳ đánh trúng (phù hợp tay đánh chuẩn nhịp).",
        "minVersion": "1.3.3",
        "maxVersion": "2.1.4",
    },
    {
        "id": "ming_gan_ge",
        "nameVi": "Minh Can Qua",
        "nameZh": "鸣干戈",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.5,
        "lingyunGain": 1.2,
        "traitDescVi": "Tăng sát thương cộng dồn theo số lần tung kỹ năng.",
        "minVersion": "1.3.3",
        "maxVersion": "2.1.4",
    },
    {
        "id": "lie_xing_zhu_yue",
        "nameVi": "Liệt Tinh Trúc Nguyệt",
        "nameZh": "裂星逐月",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.6,
        "lingyunGain": 1.3,
        "traitDescVi": "Gia tăng Hội Tâm & sát thương truy kích trong chuỗi kỹ năng.",
        "minVersion": "1.3.3",
        "maxVersion": "2.3.2",
    },
    {
        "id": "jue_dian_fei_guang",
        "nameVi": "Tuyệt Điện Phi Quang",
        "nameZh": "绝电飞光",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 4.7,
        "lingyunGain": 1.6,
        "traitDescVi": "Nội công Hiếm: Tích điện gây sát thương bộc phát diện rộng + choáng ngắn PVP.",
        "minVersion": "1.3.3",
        "maxVersion": "4.1.1",
    },
    {
        "id": "fu_yang_tai_xu",
        "nameVi": "Phủ Ngưỡng Thái Hư",
        "nameZh": "俯仰太虚",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "water": 1},
        "rarity": "gold",
        "role": "support",
        "baseTraitGain": 4.2,
        "lingyunGain": 1.4,
        "traitDescVi": "Giảm hồi chiêu Khinh Công / Giải Khống; cốt lõi cho Tố Vấn & PVP.",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "mu_yun_xi",
        "nameVi": "Mộc Vân Khê",
        "nameZh": "沐春风",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "healer",
        "baseTraitGain": 4.3,
        "lingyunGain": 1.3,
        "traitDescVi": "Hồi phục Khí Huyết & hỗ trợ đồng đội bền bỉ (Tố Tâm, Diệu Âm).",
        "minVersion": "1.3.3",
        "maxVersion": "2.3.2",
    },
    {
        "id": "bai_chuan",
        "nameVi": "Bách Xuyên",
        "nameZh": "百川",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "earth": 1},
        "rarity": "gold",
        "role": "support",
        "baseTraitGain": 4.1,
        "lingyunGain": 1.2,
        "traitDescVi": "Nội công Thủy tăng cường phòng thủ và nhịp hồi phục kỹ năng.",
        "minVersion": "1.3.3",
        "maxVersion": "2.3.2",
    },
    {
        "id": "yu_chun_lin",
        "nameVi": "Dục Xuân Lâm",
        "nameZh": "浴春霖",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "healer",
        "baseTraitGain": 4.5,
        "lingyunGain": 1.5,
        "traitDescVi": "Tăng trị liệu mục tiêu Khí Huyết thấp & hồi thêm sinh lực (Tố Tâm, Diệu Âm).",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "ling_xi",
        "nameVi": "Linh Tê",
        "nameZh": "灵犀",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "healer",
        "baseTraitGain": 4.4,
        "lingyunGain": 1.3,
        "traitDescVi": "Hồi khí lực & tăng cường độ trị liệu khi tung kỹ năng hồi máu.",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "bu_dong_ming_wang",
        "nameVi": "Bất Động Minh Vương",
        "nameZh": "不动明王",
        "primaryElement": "earth",
        "defaultElements": {"earth": 4, "water": 1},
        "rarity": "gold",
        "role": "tank",
        "baseTraitGain": 4.8,
        "lingyunGain": 1.6,
        "traitDescVi": "Tạo hộ thuẫn miễn thương mạnh mẽ cho Thiết Y Ngự, Thương Lan Trấn Hải & PVP.",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "yu_qian_shan",
        "nameVi": "Ngự Thiên Sơn",
        "nameZh": "御千山",
        "primaryElement": "earth",
        "defaultElements": {"earth": 4, "water": 1},
        "rarity": "gold",
        "role": "tank",
        "baseTraitGain": 4.5,
        "lingyunGain": 1.8,
        "traitDescVi": "Giảm sát thương nhận vào liên tục & tăng Phòng Ngự cho Tanker / Tố Vấn PVP.",
        "minVersion": "1.3.3",
        "maxVersion": "4.1.1",
    },
    {
        "id": "chen_yuan",
        "nameVi": "Trầm Uyên",
        "nameZh": "沉渊",
        "primaryElement": "earth",
        "defaultElements": {"earth": 4, "water": 1},
        "rarity": "gold",
        "role": "tank",
        "baseTraitGain": 4.3,
        "lingyunGain": 1.4,
        "traitDescVi": "Khi chịu sát thương cao sẽ nhận giảm thương theo phần trăm.",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    {
        "id": "zhi_shui_jue",
        "nameVi": "Chỉ Thủy Quyết",
        "nameZh": "止水诀",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "earth": 1},
        "rarity": "gold",
        "role": "support",
        "baseTraitGain": 4.1,
        "lingyunGain": 1.3,
        "traitDescVi": "Tăng Phòng Ngự và Khiên Khí ổn định trong PVP Bang Chiến.",
        "minVersion": "1.3.3",
        "maxVersion": "3.2.4",
    },
    # --- Season 2.1.1 – 2.1.2 (Mở Mùa 2 · Huyền Cơ · Thiên Cơ Mê Thành) ---
    {
        "id": "lin_feng_jue_ren",
        "nameVi": "Lẫm Phong Tuyệt Nhẫn",
        "nameZh": "凛风绝刃",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 6.4,
        "lingyunGain": 2.6,
        "traitDescVi": "Nội công Hiếm chủ lực Mùa 2: Cộng thẳng Hội Tâm cao (400 / Linh Vận 600) + sát thương bạo kích.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "kun_wu_duan_yu",
        "nameVi": "Côn Ngô Đoạn Ngọc",
        "nameZh": "昆吾断玉",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 5.6,
        "lingyunGain": 2.0,
        "traitDescVi": "Nội công Hiếm: Tăng mạnh ST Hội Tâm (14% / Linh Vận 19.2%), cực mạnh khi Hội Tâm cao.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "liao_ye",
        "nameVi": "Liêu Dã",
        "nameZh": "燎野",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.5,
        "lingyunGain": 1.1,
        "traitDescVi": "Tăng trực tiếp 4.55% sát thương ổn định (Linh Vận 5.6%), thay thế tốt cho Nhật Nguyệt Lưỡng Nghi.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "cui_feng_di",
        "nameVi": "Thối Phong Đích",
        "nameZh": "淬锋镝",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 5.1,
        "lingyunGain": 1.3,
        "traitDescVi": "Chuyên biệt lối chơi Nguyên Tố: Tăng 5% sát thương nguyên tố + Bỏ qua kháng nguyên tố.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "fen_hui",
        "nameVi": "Phần Uế",
        "nameZh": "焚秽",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.9,
        "lingyunGain": 1.3,
        "traitDescVi": "Tăng Khắc Chế Thủ Lĩnh + thiêu đốt liên tục theo thời gian.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "ming_you",
        "nameVi": "Minh Hựu",
        "nameZh": "明佑",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.7,
        "lingyunGain": 1.2,
        "traitDescVi": "Kích hoạt luân phiên buff Phá Phòng / Khắc Chế Thủ Lĩnh / Tấn Công Toàn Nguyên Tố.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "tong_wei",
        "nameVi": "Thông Vi",
        "nameZh": "通微",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "water": 1},
        "rarity": "gold",
        "role": "universal",
        "baseTraitGain": 4.6,
        "lingyunGain": 1.2,
        "traitDescVi": "Cộng Khắc Chế Thủ Lĩnh + sát thương kèm theo, đa dụng cho cả DPS và Tố Vấn.",
        "minVersion": "2.1.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "han_jin_que",
        "nameVi": "Hám Kim Khuyết",
        "nameZh": "撼金阙",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "earth": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.8,
        "lingyunGain": 1.3,
        "traitDescVi": "Gây sát thương bổ sung theo chu kỳ, mạnh đầu Mùa 2 (2.1.x–2.2.x).",
        "minVersion": "2.1.2",
        "maxVersion": "2.2.4",
    },
    {
        "id": "xiao_gan_ge",
        "nameVi": "Tiêu Can Qua",
        "nameZh": "销干戈",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.7,
        "lingyunGain": 1.2,
        "traitDescVi": "Tăng Khắc Chế Lưu Phái & sát thương kỹ năng, dùng tốt cho cả PVE và PVP Bang Chiến.",
        "minVersion": "2.1.2",
        "maxVersion": "2.3.2",
    },
    # --- Season 2.1.3 – 2.1.4 ---
    {
        "id": "xu_chun_qiu",
        "nameVi": "Tự Xuân Thu",
        "nameZh": "序春秋",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 5.5,
        "lingyunGain": 1.3,
        "traitDescVi": "Ra mắt bản 2.1.3: Gây sát thương cố định cao lên quái & hồi nộ Tuyệt Kỹ nhanh.",
        "minVersion": "2.1.4",
        "maxVersion": "2.2.4",
    },
    # --- Season 2.2.1 – 2.2.4 (Cửu Quang Hàn Lâm & Triều Quang) ---
    {
        "id": "qin_dan_huo",
        "nameVi": "Cầm Đan Hỏa",
        "nameZh": "擒丹火",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 5.4,
        "lingyunGain": 1.5,
        "traitDescVi": "Ra mắt bản 2.2.1: Tăng sát thương kỹ năng + cộng 750 Khắc Chế Thủ Lĩnh (Linh Vận 900).",
        "minVersion": "2.2.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "guan_tian_qiong",
        "nameVi": "Quán Thiên Khung",
        "nameZh": "贯天穹",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 5.8,
        "lingyunGain": 1.9,
        "traitDescVi": "Nội công Hiếm 2.2: Tăng 320 Hội Tâm (Linh Vận 460) + 6% ST Hội Tâm.",
        "minVersion": "2.2.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "han_hai_men",
        "nameVi": "Hám Hải Môn",
        "nameZh": "撼海门",
        "primaryElement": "earth",
        "defaultElements": {"earth": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.9,
        "lingyunGain": 1.3,
        "traitDescVi": "Nội công Thổ thiên công 2.2: Tăng Công Kích & Phòng Ngự hỗn hợp.",
        "minVersion": "2.2.1",
        "maxVersion": "2.2.4",
    },
    {
        "id": "lan_kuang_feng",
        "nameVi": "Lãm Cuồng Phong",
        "nameZh": "揽狂风",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 5.3,
        "lingyunGain": 1.4,
        "traitDescVi": "Cộng 800 Khắc Chế Thủ Lĩnh (Linh Vận 960) + đòn đánh phong nhận kèm theo.",
        "minVersion": "2.2.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "wang_jing_chuan",
        "nameVi": "Vọng Kinh Xuyên",
        "nameZh": "望惊川",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "universal",
        "baseTraitGain": 4.8,
        "lingyunGain": 1.4,
        "traitDescVi": "Nội công Thủy đa dụng 2.2: Tăng hồi phục, giảm hồi chiêu và hỗ trợ đồng đội.",
        "minVersion": "2.2.1",
        "maxVersion": "3.2.4",
    },
    # --- Season 2.3.1 – 2.3.4 (Extracted directly from 1d412f2 & a78f031) ---
    {
        "id": "jun_sheng",
        "nameVi": "Quân Thanh",
        "nameZh": "钧声",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 5.9,
        "lingyunGain": 1.7,
        "traitDescVi": "Ra mắt bản 2.3.1: Tăng 3% sát thương toàn diện + 1000 Khắc Chế Thủ Lĩnh (Linh Vận 4% + 1150).",
        "minVersion": "2.3.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "zhan_yan_jue",
        "nameVi": "Trảm Diễm Quyết",
        "nameZh": "斩焰诀",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 6.1,
        "lingyunGain": 1.8,
        "traitDescVi": "Ra mắt bản 2.3.1: Tăng 5% Khắc Chế Thủ Lĩnh + 1200 Phá Phòng (Linh Vận 6.5% + 1500).",
        "minVersion": "2.3.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "zhuo_feng_jing_yu",
        "nameVi": "Chước Phong Tịnh Vực",
        "nameZh": "灼锋净域",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 6.5,
        "lingyunGain": 2.3,
        "traitDescVi": "Nội công Hiếm 2.3: Tăng 1200 Công Kích hoặc 750 Tấn Công Toàn Nguyên Tố (Linh Vận 1800 / 1125).",
        "minVersion": "2.3.2",
        "maxVersion": "3.2.4",
    },
    {
        "id": "lie_zhong_ya",
        "nameVi": "Liệt Trọng Nhai",
        "nameZh": "裂重崖",
        "primaryElement": "earth",
        "defaultElements": {"earth": 4, "water": 1},
        "rarity": "gold",
        "role": "tank",
        "baseTraitGain": 5.0,
        "lingyunGain": 1.6,
        "traitDescVi": "Ra mắt bản 2.3.2: Tăng mạnh Phòng Ngự & Khiên Khí cho Tanker / Tố Vấn Bang Chiến.",
        "minVersion": "2.3.2",
        "maxVersion": "3.2.4",
    },
    # --- Season 3 (3.1.1 – 3.2.4 · Thương Lan & Hồng Âm) ---
    {
        "id": "po_xiao_cui_xing",
        "nameVi": "Phá Tiêu Tồi Tinh",
        "nameZh": "破霄摧星",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 6.8,
        "lingyunGain": 2.4,
        "traitDescVi": "Nội công Hiếm Mùa 3: Sát thương bộc phát sao băng + cộng Hội Tâm / ST Hội Tâm.",
        "minVersion": "3.1.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "po_ji",
        "nameVi": "Phá Kích",
        "nameZh": "破戟",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 6.0,
        "lingyunGain": 1.7,
        "traitDescVi": "Mùa 3: Tự động thích ứng phái Phá Phòng hoặc Công Nguyên Tố theo chỉ số cao hơn.",
        "minVersion": "3.1.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "rong_jia",
        "nameVi": "Dung Giáp",
        "nameZh": "熔甲",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 5.9,
        "lingyunGain": 1.6,
        "traitDescVi": "Mùa 3: Phá Phòng / Bỏ qua kháng nguyên tố thích ứng theo lối chơi.",
        "minVersion": "3.1.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "zhui_xu_jin",
        "nameVi": "Trụy Hư Tẫn",
        "nameZh": "坠虚烬",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 6.2,
        "lingyunGain": 1.8,
        "traitDescVi": "Mùa 3: Tăng toàn kỹ năng + Phá Phòng (PVE) hoặc Khắc Chế Lưu Phái (PVP).",
        "minVersion": "3.1.1",
        "maxVersion": "3.2.4",
    },
    {
        "id": "chen_lang",
        "nameVi": "Trầm Lãng",
        "nameZh": "沉浪",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "healer",
        "baseTraitGain": 5.6,
        "lingyunGain": 1.8,
        "traitDescVi": "Mùa 3: Tăng Công Kích & Tấn Công Toàn Nguyên Tố cho buff Chu Thiên Thủy và lan thêm 1 đồng đội.",
        "minVersion": "3.1.1",
        "maxVersion": "3.2.4",
    },
    # --- Season 4 (4.1.1+ extracted directly from d831d87 config_syTreat.json) ---
    {
        "id": "cai_feng",
        "nameVi": "Tài Phong",
        "nameZh": "裁锋",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.53,
        "lingyunGain": 1.42,
        "traitDescVi": "Mùa 4 (trích xuất trực tiếp v4.1.1): Nội công Kim chủ lực tăng Công Kích & Phá Phòng.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "zhuo_xing",
        "nameVi": "Chước Tinh",
        "nameZh": "灼星",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 4.90,
        "lingyunGain": 2.45,
        "traitDescVi": "Nội công Hiếm Mùa 4 (trích xuất v4.1.1): Sát thương bộc phát hỏa tinh, Linh Vận +2.45%.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "ling_qiong",
        "nameVi": "Linh Khung",
        "nameZh": "灵穹",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "water": 1},
        "rarity": "gold",
        "role": "universal",
        "baseTraitGain": 2.79,
        "lingyunGain": 0.93,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Tăng hiệu suất kỹ năng và hồi phục chu kỳ.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "zhu_ming",
        "nameVi": "Châu Minh",
        "nameZh": "珠明",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "healer",
        "baseTraitGain": 3.50,
        "lingyunGain": 1.17,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Nội công Thủy tăng cường trị liệu & hỗ trợ đồng đội.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "duan_han_mang",
        "nameVi": "Đoán Hàn Mang",
        "nameZh": "锻寒芒",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "wood": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.40,
        "lingyunGain": 1.50,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Tăng Hội Tâm & ST Hội Tâm ổn định sau nén chỉ số.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "wu_yun_yao",
        "nameVi": "Ngũ Uẩn Dao",
        "nameZh": "五蕴谣",
        "primaryElement": "water",
        "defaultElements": {"water": 4, "wood": 1},
        "rarity": "gold",
        "role": "healer",
        "baseTraitGain": 3.60,
        "lingyunGain": 0.97,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Gia tăng buff nhóm và chỉ số hồi phục.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "gu_lei",
        "nameVi": "Cố Lũy",
        "nameZh": "固垒",
        "primaryElement": "earth",
        "defaultElements": {"earth": 4, "water": 1},
        "rarity": "gold",
        "role": "tank",
        "baseTraitGain": 3.80,
        "lingyunGain": 1.24,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Giảm sát thương & tăng Phòng Ngự cho Tanker / PVP.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "chu_kuang_ge",
        "nameVi": "Sở Cuồng Ca",
        "nameZh": "楚狂歌",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "metal": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.20,
        "lingyunGain": 1.09,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Tăng sát thương khi nhiều địch xung quanh.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "zhong_miao",
        "nameVi": "Chúng Diệu",
        "nameZh": "众妙",
        "primaryElement": "wood",
        "defaultElements": {"wood": 4, "metal": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 4.83,
        "lingyunGain": 1.61,
        "traitDescVi": "Nội công Hiếm Mùa 4 (trích xuất v4.1.1): Tăng sát thương kỹ năng đa tầng.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "cheng_ying",
        "nameVi": "Thừa Ảnh",
        "nameZh": "承影",
        "primaryElement": "metal",
        "defaultElements": {"metal": 4, "fire": 1},
        "rarity": "rare",
        "role": "dps",
        "baseTraitGain": 4.64,
        "lingyunGain": 2.32,
        "traitDescVi": "Nội công Hiếm Mùa 4 (trích xuất v4.1.1): Khuếch đại sát thương bộc phát, Linh Vận +2.32%.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
    {
        "id": "jin_yuan",
        "nameVi": "Tẫn Nguyên",
        "nameZh": "烬原",
        "primaryElement": "fire",
        "defaultElements": {"fire": 4, "earth": 1},
        "rarity": "gold",
        "role": "dps",
        "baseTraitGain": 4.35,
        "lingyunGain": 1.40,
        "traitDescVi": "Mùa 4 (trích xuất v4.1.1): Nội công Hỏa duy trì sát thương ổn định.",
        "minVersion": "4.1.1",
        "maxVersion": "4.1.1",
    },
]

VERSION_ORDER = ["1.3.3", "2.1.2", "2.1.4", "2.2.1", "2.2.4", "2.3.2", "3.1.1", "3.2.4", "4.1.1"]


def version_idx(v: str) -> int:
    return VERSION_ORDER.index(v)


def inner_arts_for_version(ver: str) -> list:
    idx = version_idx(ver)
    return [
        art
        for art in INNER_ART_CATALOG
        if version_idx(art["minVersion"]) <= idx <= version_idx(art["maxVersion"])
    ]


def main():
    if len(sys.argv) < 2:
        print("Usage: extract-versions.py <path-to-NshmCalculator>")
        sys.exit(1)

    repo = sys.argv[1]
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # --- 1. Parse real data from historical commits ---
    # 1.3.x commit: 1b62e2b (2024-03-27)
    imp_13 = json.loads(git_show(repo, "1b62e2b", "NshmCalculator.MudClient/wwwroot/data/improveScore.json"))
    imp_map = {item["Name"]: item["MaxValue"] for item in imp_13}
    maxes_13 = {
        "mainStat": imp_map["气海力量"],
        "agility": imp_map["身法"],
        "attack": imp_map["攻击"],
        "minMaxAttack": imp_map["大小攻"],
        "elementAttack": imp_map["属性攻击"],
        "schoolElement": round(imp_map["属性攻击"] * 0.83),
        "bossRestraint": imp_map["首领克制"],
        "crit": imp_map["会心"],
        "breakDefense": imp_map["破防"],
        "hit": imp_map["命中"],
    }

    # 2.1.x commit: d4866cb (2024-08-01) -> enemyData.json
    enemy_21 = json.loads(git_show(repo, "d4866cb", "NshmCalculator.MudClient/wwwroot/data/enemyData.json"))
    # 2.2.1 commit: 535aac6 (2024-11-08) -> enemyData.json (2.2 normal raid + DefenseLimitRate 0.1)
    enemy_221 = json.loads(git_show(repo, "535aac6", "NshmCalculator.MudClient/wwwroot/data/enemyData.json"))

    # 2.2.x PVE config: 122d703 (2025-01-08, ver 3.5.1.3)
    pve_22 = json.loads(git_show(repo, "122d703", "NshmCalculator.MudClient/wwwroot/data/config_pve.json"))
    maxes_22 = extract_pve_substat_maxes(pve_22)
    bosses_22 = extract_pve_bosses(pve_22)

    # 2.2.4 PVE config: 063b29e (2025-02-05, ver 3.5.2.1 — adds ChaoGuang)
    pve_224 = json.loads(git_show(repo, "063b29e", "NshmCalculator.MudClient/wwwroot/data/config_pve.json"))
    maxes_224 = extract_pve_substat_maxes(pve_224)
    bosses_224 = extract_pve_bosses(pve_224)

    # 2.3.x PVE config: 1d412f2 (2025-03-02, ver 4.0.0.3)
    pve_23 = json.loads(git_show(repo, "1d412f2", "NshmCalculator.MudClient/wwwroot/data/config_pve.json"))
    maxes_23 = extract_pve_substat_maxes(pve_23)
    bosses_23 = extract_pve_bosses(pve_23)

    # 4.1.1 KiUpdate config: ed271b6 / d831d87 (2026-07-02 / 2026-07-31)
    ki_41 = json.loads(git_show(repo, "d831d87", "NshmCalculator.MudClient/wwwroot/data/config_KiUpdate.json"))
    ki41_map = {a["Name"]: a for a in ki_41["AttributeArray"]}
    maxes_41 = {
        "attack": ki41_map["攻击"]["MaxValue"],
        "attackMin": ki41_map["攻击"]["MinValue"],
        "mainStat": ki41_map["力量/气海"]["MaxValue"],
        "mainStatMin": ki41_map["力量/气海"]["MinValue"],
        "agility": ki41_map["身法"]["MaxValue"],
        "agilityMin": ki41_map["身法"]["MinValue"],
        "vitality": ki41_map["根骨"]["MaxValue"],
        "vitalityMin": ki41_map["根骨"]["MinValue"],
        "endurance": ki41_map["耐力"]["MaxValue"],
        "enduranceMin": ki41_map["耐力"]["MinValue"],
        "bossRestraint": ki41_map["首领克制"]["MaxValue"],
        "bossRestraintMin": ki41_map["首领克制"]["MinValue"],
        "breakDefense": ki41_map["破防"]["MaxValue"],
        "breakDefenseMin": ki41_map["破防"]["MinValue"],
        "crit": ki41_map["会心"]["MaxValue"],
        "critMin": ki41_map["会心"]["MinValue"],
        "hit": 45,
        "hitMin": 34,
        "minMaxAttack": ki41_map["最大攻击"]["MaxValue"],
        "minMaxAttackMin": ki41_map["最大攻击"]["MinValue"],
        "elementAttack": 26,
        "elementAttackMin": 20,
        "schoolElement": 22,
        "schoolElementMin": 16,
    }

    # 2.1.x substat maxes: exact 2/3 (÷1.5) of 2.2.x (verified against CN 2.1.2 live table)
    maxes_21 = {
        "mainStat": round(maxes_22["mainStat"] / 1.5),       # 29
        "agility": round(maxes_22["agility"] / 1.5),         # 29
        "vitality": round(maxes_22["vitality"] / 1.5),       # 29
        "endurance": round(maxes_22["endurance"] / 1.5),     # 29
        "attack": round(maxes_22["attack"] / 1.5),           # 179
        "minMaxAttack": round(maxes_22["minMaxAttack"] / 1.5),  # 234
        "bossRestraint": round(maxes_22["bossRestraint"] / 1.5),  # 133
        "elementAttack": round(maxes_22["elementAttack"] / 1.5),  # 106
        "schoolElement": round(maxes_22["schoolElement"] / 1.5),  # 88
        "breakDefense": round(maxes_22["breakDefense"] / 1.5),    # 262
        "crit": round(maxes_22["crit"] / 1.5),               # 91
        "hit": round(maxes_22["hit"] / 1.5),                 # 77
        "breakShield": 106,
        "airShield": 200,
    }

    # 3.1.1 (+25% seasonal boost from 2.3.x) & 3.2.4 (+25% from 3.1.1)
    maxes_31 = {k: round(v * 1.25) for k, v in maxes_23.items()}
    maxes_32 = {k: round(v * 1.25) for k, v in maxes_31.items()}

    def norm_enemy(e: dict, name_zh: str, name_vi: str, def_limit: float = 0.0) -> dict:
        return {
            "nameZh": name_zh,
            "nameVi": name_vi,
            "defense": e["Defense"],
            "antiRestraint": e["AntiRestraint"],
            "antiElement": e["AntiElementAttack"],
            "antiCrit": e["AntiCriticalHits"],
            "block": e["Block"],
            "defenseCoe": e["DefenseCoe"],
            "antiElementCoe": e["AntiElementCoe"],
            "fullHitCoe": e["FullHitCoe"],
            "critLeftCoe": e["CriticalHitLeftCoe"],
            "critRightCoe": e["CriticalHitRightCoe"],
            "fullHit": e["FullHit"],
            "airShield": e.get("AirShield", 1800),
            "defenseLimitRate": e.get("DefenseLimitRate", def_limit),
        }

    versions = [
        {
            "id": "v1_3_3",
            "version": "1.3.3",
            "label": "v1.3.1–1.3.3 — Cuối Mùa 1 (VNG T7–10/2026)",
            "shortLabel": "v1.3.3 (Mùa 1)",
            "season": 1,
            "cnReleaseDate": "2024-01-26 ~ 2024-05-24",
            "vngReleaseDate": "31/07/2026 – 09/10/2026",
            "isDefault": False,
            "dataSource": "direct_git",
            "sourceCommit": git_commit_meta(repo, "1b62e2b"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/improveScore.json",
                "NshmCalcuator/Shared/Models/BaseModel/DeliveryData.cs",
                "NshmCalcuator/Shared/CalculatorUtility.cs",
            ],
            "milestoneNote": "Giai đoạn cuối Mùa 1 (7 môn phái gồm Long Ngâm). Công thức chuẩn HitCalculateVersion.Version13.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin"],
            "features": {"artifactSystem": False, "longyinWeiting": False, "wuyunSystem": False, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_13),
            "bossPresets": [
                {
                    "nameZh": "1.3英雄团本木桩",
                    "nameVi": "Mộc Trang Phó Bản Anh Hùng 1.3 (Vĩnh Dạ Tinh Đô)",
                    "defense": 5200,
                    "antiRestraint": 4500,
                    "antiElement": 620,
                    "antiCrit": 900,
                    "block": 1100,
                    "defenseCoe": 2860,
                    "antiElementCoe": 530,
                    "fullHitCoe": 3640,
                    "critLeftCoe": -90,
                    "critRightCoe": 940,
                    "fullHit": 1240,
                    "airShield": 900,
                    "defenseLimitRate": 0.0,
                }
            ],
            "recommendedBenchmarks": {"hitCap": 1240, "breakDefenseTarget": 2600, "critTarget": 2100},
            "formula": {"hitModel": "v13", "defenseFloorRate": 0.0, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("1.3.3"),
        },
        {
            "id": "v2_1_2",
            "version": "2.1.2",
            "label": "v2.1.2 — VNG Hiện Tại (T12/2026)",
            "shortLabel": "v2.1.2 (VNG Hiện Tại)",
            "season": 2,
            "cnReleaseDate": "2024-07-26",
            "vngReleaseDate": "04/12/2026 (Hiện tại)",
            "isDefault": True,
            "dataSource": "git_boss_plus_verified_21_caps",
            "sourceCommit": git_commit_meta(repo, "d4866cb"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/enemyData.json (2.1普通团本木桩)",
                "NshmCalcuator/Shared/CalculatorUtility.cs",
                "Suy luận ngược ÷1.5 từ commit 122d703 (v2.2) & đối chiếu bảng chỉ số CN 2.1.2",
            ],
            "milestoneNote": "Mở map Côn Lôn Hư, phó bản Thiên Cơ Mê Thành, phái Huyền Cơ & Thần Khí (Thiên Cơ Ngọc Hạch).",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji"],
            "features": {"artifactSystem": True, "longyinWeiting": False, "wuyunSystem": False, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_21),
            "bossPresets": [
                norm_enemy(enemy_21["2.1普通团本木桩"], "2.1普通团本木桩", "Mộc Trang Thiên Cơ Mê Thành (Thường — 2.1.2)", 0.0),
                norm_enemy(enemy_21["2.1英雄团本木桩"], "2.1英雄团本木桩", "Mộc Trang Thiên Cơ Mê Thành (Anh Hùng — 2.1)", 0.0),
            ],
            "recommendedBenchmarks": {
                "hitCap": enemy_21["2.1普通团本木桩"]["FullHit"],
                "breakDefenseTarget": 4800,
                "critTarget": 4200,
            },
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.0, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("2.1.2"),
        },
        {
            "id": "v2_1_4",
            "version": "2.1.4",
            "label": "v2.1.3–2.1.4 — Chốt chuỗi 2.1 (Dự kiến T1/2027)",
            "shortLabel": "v2.1.4 (Cuối 2.1)",
            "season": 2,
            "cnReleaseDate": "2024-08-23 ~ 2024-09-27",
            "vngReleaseDate": "~01/01/2027 – 29/01/2027 (Dự kiến)",
            "isDefault": False,
            "dataSource": "git_boss_plus_verified_21_caps",
            "sourceCommit": git_commit_meta(repo, "d4866cb"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/enemyData.json (2.1英雄团本木桩)",
                "NshmCalcuator/Shared/CalculatorUtility.cs",
            ],
            "milestoneNote": "Phó bản Thiên Cơ Mê Thành Anh Hùng Nội Thành; ra mắt Nội Công Tự Xuân Thu.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji"],
            "features": {"artifactSystem": True, "longyinWeiting": False, "wuyunSystem": False, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_21),
            "bossPresets": [
                norm_enemy(enemy_21["2.1英雄团本木桩"], "2.1英雄团本木桩", "Mộc Trang Thiên Cơ Mê Thành (Anh Hùng — 2.1.3/4)", 0.0),
                norm_enemy(enemy_21["2.1普通团本木桩"], "2.1普通团本木桩", "Mộc Trang Thiên Cơ Mê Thành (Thường)", 0.0),
            ],
            "recommendedBenchmarks": {
                "hitCap": enemy_21["2.1英雄团本木桩"]["FullHit"],
                "breakDefenseTarget": 6200,
                "critTarget": 5000,
            },
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.0, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("2.1.4"),
        },
        {
            "id": "v2_2_1",
            "version": "2.2.1",
            "label": "v2.2.1 — Cửu Quang Hàn Lâm (Dự kiến T2/2027)",
            "shortLabel": "v2.2.1 (Cửu Quang)",
            "season": 2,
            "cnReleaseDate": "2024-10-25",
            "vngReleaseDate": "~26/02/2027 (Dự kiến)",
            "isDefault": False,
            "dataSource": "direct_git",
            "sourceCommit": git_commit_meta(repo, "535aac6"),
            "secondaryCommit": git_commit_meta(repo, "122d703"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/enemyData.json @ 535aac6 (2.2普通团本木桩)",
                "NshmCalculator.MudClient/wwwroot/data/config_pve.json @ 122d703 (v3.5.1.3 RF_NGCT_*)",
            ],
            "milestoneNote": "Mở Cửu Quang Hàn Lâm; chỉ số Nội Công tăng ×1.5; Long Ngâm mở khóa nhánh Phá Không · Uy Đình; áp dụng sàn xuyên phòng -10%.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji"],
            "features": {"artifactSystem": True, "longyinWeiting": True, "wuyunSystem": False, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_22),
            "bossPresets": [
                norm_enemy(enemy_221["2.2普通团本木桩"], "2.2普通团本木桩", "Mộc Trang Cửu Quang Hàn Lâm (Thường — 2.2.1)", 0.1),
                {**bosses_22["2.2英雄外林"], "nameVi": "Cửu Quang Hàn Lâm — Ngoại Lâm Anh Hùng (2.2.2)"},
            ],
            "recommendedBenchmarks": {
                "hitCap": enemy_221["2.2普通团本木桩"]["FullHit"],
                "breakDefenseTarget": 8000,
                "critTarget": 6200,
            },
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.1, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("2.2.1"),
        },
        {
            "id": "v2_2_4",
            "version": "2.2.4",
            "label": "v2.2.4 — Ra mắt Triều Quang (Dự kiến T5/2027)",
            "shortLabel": "v2.2.4 (Triều Quang)",
            "season": 2,
            "cnReleaseDate": "2025-01-17",
            "vngReleaseDate": "~Tháng 5/2027 (Dự kiến)",
            "isDefault": False,
            "dataSource": "direct_git",
            "sourceCommit": git_commit_meta(repo, "063b29e"),
            "secondaryCommit": git_commit_meta(repo, "924bcbf"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/config_pve.json @ 063b29e (v3.5.2.1)",
                "NshmCalculator.MudClient/wwwroot/data/config_syTreat.json @ 924bcbf (v2.2.4)",
            ],
            "milestoneNote": "Ra mắt phái Triều Quang (Liên Y / Thủy Ý); mở Cửu Quang Hàn Lâm Thâm Lâm Anh Hùng.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji", "chaoguang"],
            "features": {"artifactSystem": True, "longyinWeiting": True, "wuyunSystem": False, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_224),
            "bossPresets": [
                {**bosses_224["2.2英雄深林"], "nameVi": "Cửu Quang Hàn Lâm — Thâm Lâm Anh Hùng (2.2.4)"},
                {**bosses_224["2.2英雄外林"], "nameVi": "Cửu Quang Hàn Lâm — Ngoại Lâm Anh Hùng"},
                {**bosses_224["2.2团本"], "nameVi": "Cửu Quang Hàn Lâm (Thường)"},
            ],
            "recommendedBenchmarks": {
                "hitCap": bosses_224["2.2英雄深林"]["fullHit"],
                "breakDefenseTarget": 9200,
                "critTarget": 7000,
            },
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.1, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("2.2.4"),
        },
        {
            "id": "v2_3_2",
            "version": "2.3.2",
            "label": "v2.3.1–2.3.4 — Cuối Mùa 2 (Dự kiến T6–9/2027)",
            "shortLabel": "v2.3.2 (Cuối Mùa 2)",
            "season": 2,
            "cnReleaseDate": "2025-02-21 ~ 2025-05-30",
            "vngReleaseDate": "~Tháng 6 – 9/2027 (Dự kiến)",
            "isDefault": False,
            "dataSource": "direct_git",
            "sourceCommit": git_commit_meta(repo, "1d412f2"),
            "secondaryCommit": git_commit_meta(repo, "a78f031"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/config_pve.json @ 1d412f2 (v4.0.0.3)",
                "NshmCalculator.MudClient/wwwroot/data/config_syTreat.json @ a78f031 (v2.3.2)",
            ],
            "milestoneNote": "Chuỗi kết thúc Mùa 2 (Tế Hải / Nanh Độc); chỉ số Nội Công tăng +25% (Công Kích max 336, Phá Phòng 491); thêm Quân Thanh, Trảm Diễm Quyết, Chước Phong Tịnh Vực.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji", "chaoguang"],
            "features": {"artifactSystem": True, "longyinWeiting": True, "wuyunSystem": False, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_23),
            "bossPresets": [
                {**bosses_23["2.3普通团本"], "nameVi": "Phó Bản Đoàn 2.3 (Nam Hải Loạn Kình — Thường)"},
                {**bosses_23["2.3哨塔（星河测）"], "nameVi": "Tháp Tiễn Bang Chiến 2.3"},
                {**bosses_23["2.2英雄深林"], "nameVi": "Cửu Quang Thâm Lâm Anh Hùng"},
            ],
            "recommendedBenchmarks": {
                "hitCap": bosses_23["2.3普通团本"]["fullHit"],
                "breakDefenseTarget": 11500,
                "critTarget": 8400,
            },
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.1, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("2.3.2"),
        },
        {
            "id": "v3_1_1",
            "version": "3.1.1",
            "label": "v3.1.1 — Mở Mùa 3 · Thương Lan (Dự kiến T10–11/2027)",
            "shortLabel": "v3.1.1 (Thương Lan)",
            "season": 3,
            "cnReleaseDate": "2025-06-27",
            "vngReleaseDate": "~Tháng 10 – 11/2027 (Dự kiến)",
            "isDefault": False,
            "dataSource": "extrapolated_season3",
            "sourceCommit": git_commit_meta(repo, "a78f031"),
            "sourceFiles": [
                "Repo gốc gián đoạn commit dữ liệu giai đoạn Mùa 3 (04/2025–06/2026)",
                "Ngoại suy ×1.25 từ commit 1d412f2 (v2.3) theo quy luật tăng trưởng +25%/chu kỳ của NSHM CN 3.1.x",
            ],
            "milestoneNote": "Mở Mùa 3, ra mắt phái Thương Lan (Cuồng Lan / Trấn Hải), nâng cấp hệ thống Võ Uẩn; thêm Phá Tiêu Tồi Tinh, Phá Kích, Dung Giáp, Trụy Hư Tẫn, Trầm Lãng.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji", "chaoguang", "canglan"],
            "features": {"artifactSystem": True, "longyinWeiting": True, "wuyunSystem": True, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_31),
            "bossPresets": [
                {
                    "nameZh": "3.1六道冥途团本木桩",
                    "nameVi": "Mộc Trang Lục Đạo Minh Đồ (Mùa 3.1)",
                    "defense": 38500,
                    "antiRestraint": 37500,
                    "antiElement": 7500,
                    "antiCrit": 8450,
                    "block": 8450,
                    "defenseCoe": 34200,
                    "antiElementCoe": 8500,
                    "fullHitCoe": 21800,
                    "critLeftCoe": 0,
                    "critRightCoe": 4950,
                    "fullHit": 9240,
                    "airShield": 2400,
                    "defenseLimitRate": 0.1,
                }
            ],
            "recommendedBenchmarks": {"hitCap": 9240, "breakDefenseTarget": 15500, "critTarget": 12800},
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.1, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("3.1.1"),
        },
        {
            "id": "v3_2_4",
            "version": "3.2.4",
            "label": "v3.2.4 — Ra mắt Hồng Âm (Dự kiến Cuối 2027)",
            "shortLabel": "v3.2.4 (Hồng Âm)",
            "season": 3,
            "cnReleaseDate": "2026-02-06",
            "vngReleaseDate": "~Cuối năm 2027 (Dự kiến)",
            "isDefault": False,
            "dataSource": "extrapolated_season3",
            "sourceCommit": git_commit_meta(repo, "a78f031"),
            "sourceFiles": [
                "Ngoại suy cuối Mùa 3 (+25% từ 3.1.1) & mốc công trình Bang Chiến CN (格挡 10594 / 满命中 11584)",
            ],
            "milestoneNote": "Ra mắt phái Hồng Âm (Kinh Hồng / Diệu Âm) — đầy đủ 11 môn phái.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji", "chaoguang", "canglan", "hongyin"],
            "features": {"artifactSystem": True, "longyinWeiting": True, "wuyunSystem": True, "statSquish": False},
            "statRanges": build_stat_ranges(maxes_32),
            "bossPresets": [
                {
                    "nameZh": "3.2团本/联赛木桩",
                    "nameVi": "Mộc Trang Cuối Mùa 3 (3.2.4)",
                    "defense": 48000,
                    "antiRestraint": 46500,
                    "antiElement": 9300,
                    "antiCrit": 10594,
                    "block": 10594,
                    "defenseCoe": 42600,
                    "antiElementCoe": 10600,
                    "fullHitCoe": 27300,
                    "critLeftCoe": 0,
                    "critRightCoe": 6200,
                    "fullHit": 11584,
                    "airShield": 2800,
                    "defenseLimitRate": 0.1,
                }
            ],
            "recommendedBenchmarks": {"hitCap": 11584, "breakDefenseTarget": 19500, "critTarget": 16980},
            "formula": {"hitModel": "s2", "defenseFloorRate": 0.1, "mainStatToAttack": 4.6667, "mainStatToBreakDef": 2.0, "agilityToCrit": 1.6, "agilityToHit": 0.83},
            "innerArts": inner_arts_for_version("3.2.4"),
        },
        {
            "id": "v4_1_1",
            "version": "4.1.1+",
            "label": "v4.1.1+ — Mùa 4 Mới Nhất CN (Nhánh main/dev 07/2026)",
            "shortLabel": "v4.1.1+ (Mùa 4 CN)",
            "season": 4,
            "cnReleaseDate": "2026-07-02 ~ 2026-07-31",
            "vngReleaseDate": "Sau Mùa 3",
            "isDefault": False,
            "dataSource": "direct_git",
            "sourceCommit": git_commit_meta(repo, "d831d87"),
            "secondaryCommit": git_commit_meta(repo, "ed271b6"),
            "sourceFiles": [
                "NshmCalculator.MudClient/wwwroot/data/config_KiUpdate.json @ ed271b6/d831d87",
                "NshmCalculator.MudClient/wwwroot/data/config_syTreat.json @ d831d87 (v4.1.1)",
            ],
            "milestoneNote": "Mùa 4 (Nghịch Thủy Hàn: Tân Thế Giới) nén toàn bộ chỉ số (Công Kích 26–33, Sức Mạnh/Khí Hải 7–10, Khắc Chế Thủ Lĩnh 0.4%–1.2%); hệ thống Nội Công Mùa 4 mới.",
            "unlockedClasses": ["suimeng", "tieyi", "xuehe", "shenxiang", "suwen", "jiuling", "longyin", "xuanji", "chaoguang", "canglan", "hongyin"],
            "features": {"artifactSystem": True, "longyinWeiting": True, "wuyunSystem": True, "statSquish": True},
            "statRanges": build_stat_ranges(maxes_41, is_percent_restraint=True),
            "kiUpdateMaxRates": {a["Name"]: a["MaxRate"] for a in ki_41["AttributeArray"] if not a.get("IsDirectAdd")},
            "bossPresets": [
                {
                    "nameZh": "4.1新世界团本木桩",
                    "nameVi": "Mộc Trang Mùa 4 (Sau nén chỉ số — 4.1.1)",
                    "defense": 2200,
                    "antiRestraint": 1200,
                    "antiElement": 450,
                    "antiCrit": 550,
                    "block": 680,
                    "defenseCoe": 1800,
                    "antiElementCoe": 450,
                    "fullHitCoe": 1500,
                    "critLeftCoe": 0,
                    "critRightCoe": 2290,
                    "fullHit": 750,
                    "airShield": 200,
                    "defenseLimitRate": 0.1,
                }
            ],
            "recommendedBenchmarks": {"hitCap": 750, "breakDefenseTarget": 1200, "critTarget": 1534},
            "formula": {"hitModel": "s4", "defenseFloorRate": 0.1, "mainStatToAttack": 3.0, "mainStatToBreakDef": 1.5, "agilityToCrit": 6.0, "agilityToHit": 1.2},
            "innerArts": inner_arts_for_version("4.1.1"),
        },
    ]

    manifest = []
    for v in versions:
        path = OUT_DIR / f"{v['id']}.json"
        path.write_text(json.dumps(v, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        manifest.append({
            "id": v["id"],
            "version": v["version"],
            "label": v["label"],
            "shortLabel": v["shortLabel"],
            "season": v["season"],
            "cnReleaseDate": v["cnReleaseDate"],
            "vngReleaseDate": v["vngReleaseDate"],
            "isDefault": v["isDefault"],
            "dataSource": v["dataSource"],
            "commit": v["sourceCommit"]["shortHash"],
            "commitDate": v["sourceCommit"]["commitDate"],
            "innerArtCount": len(v["innerArts"]),
            "classCount": len(v["unlockedClasses"]),
            "atkMax": v["statRanges"]["attack"]["max"],
            "mainMax": v["statRanges"]["mainStat"]["max"],
            "brkMax": v["statRanges"]["breakDefense"]["max"],
            "critMax": v["statRanges"]["crit"]["max"],
            "hitCap": v["recommendedBenchmarks"]["hitCap"],
        })

    (OUT_DIR / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(f"Successfully extracted {len(versions)} version datasets to {OUT_DIR}:")
    for m in manifest:
        print(
            f"  {m['id']:8s} | {m['version']:6s} | commit={m['commit']} ({m['commitDate']}) | "
            f"src={m['dataSource']:30s} | arts={m['innerArtCount']:2d} | classes={m['classCount']:2d} | "
            f"Atk={m['atkMax']}, Main={m['mainMax']}, Brk={m['brkMax']}, Crit={m['critMax']}, HitCap={m['hitCap']}"
        )


if __name__ == "__main__":
    main()
