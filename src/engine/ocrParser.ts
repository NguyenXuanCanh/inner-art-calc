import { ELEMENT_TERMS, INNER_ART_TERMS } from '../data/i18n/vi_vng';
import { ALL_ELEMENTS } from './solver';
import type {
  ElementCounts,
  ElementType,
  SubstatInput,
  SubstatKey,
  VersionDataset,
} from '../types/innerArt';

export interface OcrParsedResult {
  artId: string | null;
  matchedArtNameVi: string | null;
  elements: ElementCounts | null;
  substats: SubstatInput[];
  hasLingyun: boolean;
  rawText: string;
  confidenceNotes: string[];
}

/**
 * Strip Vietnamese diacritics & normalize spacing for resilient OCR Regex matching.
 */
export function normalizeVietnamese(input: string): string {
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[|·•：:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface StatPattern {
  key: SubstatKey;
  /** Ordered longest/most-specific patterns first to avoid partial collisions */
  patterns: RegExp[];
}

/**
 * Longest-match-first Vietnamese VNG + Chinese fallback patterns for Inner Art substats.
 * Carefully distinguishes:
 *  - Công Kích Tối Đa / Tối Thiểu vs Công Kích
 *  - Tấn Công Toàn Nguyên Tố vs Công Nguyên Tố
 *  - Khắc Chế Thủ Lĩnh vs Khắc Chế Lưu Phái
 *  - Phá Phòng vs Phá Khiên vs Phòng Ngự
 */
const STAT_PATTERNS: StatPattern[] = [
  {
    key: 'minMaxAttack',
    patterns: [
      /(?:cong\s*kich\s*toi\s*(?:da|thieu)|toi\s*(?:da|thieu)\s*cong\s*kich|dai\s*\/?\s*tieu\s*cong|最大攻击|最小攻击|大小攻)/i,
    ],
  },
  {
    key: 'elementAttack',
    patterns: [
      /(?:tan\s*cong\s*toan\s*nguyen\s*to|toan\s*nguyen\s*to(?:\s*cong)?|全元素攻击|全元素)/i,
    ],
  },
  {
    key: 'schoolElement',
    patterns: [
      /(?:cong\s*nguyen\s*to|nguyen\s*to\s*(?:hoa|bang|phong|loi|doc|thuy|tho|kim)|(?:hoa|bang|phong|loi|doc)\s*cong|元素攻击|元素[·.]?\S*)/i,
    ],
  },
  {
    key: 'bossRestraint',
    patterns: [/(?:khac\s*che\s*thu\s*linh|thu\s*linh\s*khac\s*che|kc\s*thu\s*linh|首领克制)/i],
  },
  {
    key: 'schoolRestraint',
    patterns: [/(?:khac\s*che\s*(?:luu\s*phai|mon\s*phai)|luu\s*phai\s*khac\s*che|流派克制)/i],
  },
  {
    key: 'schoolDefense',
    patterns: [/(?:khang\s*(?:luu\s*phai|mon\s*phai)|luu\s*phai\s*di\s*ngu|流派抵御)/i],
  },
  {
    key: 'breakDefense',
    patterns: [/(?:pha\s*phong|破防)/i],
  },
  {
    key: 'breakShield',
    patterns: [/(?:pha\s*(?:khien|thuan)|破盾)/i],
  },
  {
    key: 'airShield',
    patterns: [/(?:khien\s*khi|khi\s*thuan|气盾)/i],
  },
  {
    key: 'crit',
    patterns: [/(?:hoi\s*tam(?!\s*sat|\s*thuong)|会心(?!伤害))/i],
  },
  {
    key: 'hit',
    patterns: [/(?:chinh\s*xac|命中)/i],
  },
  {
    key: 'mainStat',
    patterns: [/(?:suc\s*manh|khi\s*hai|luc\s*dao|力量|气海)/i],
  },
  {
    key: 'agility',
    patterns: [/(?:than\s*phap|身法)/i],
  },
  {
    key: 'vitality',
    patterns: [/(?:can\s*cot|根骨)/i],
  },
  {
    key: 'endurance',
    patterns: [/(?:nai\s*luc|耐力)/i],
  },
  {
    key: 'maxHp',
    patterns: [/(?:khi\s*huyet(?:\s*toi\s*da)?|sinh\s*luc|气血)/i],
  },
  {
    key: 'defense',
    patterns: [/(?:phong\s*ngu|防御)/i],
  },
  {
    key: 'attack',
    patterns: [/(?:^|\s)(?:cong\s*kich|tan\s*cong|攻击)(?!\s*toi\s*(?:da|thieu)|\s*toan\s*nguyen\s*to)/i],
  },
];

function extractNumericValue(lineAfterLabel: string): number | null {
  // Match optional +, digits with optional decimal or thousand separator (e.g. +172, 1.2%, 2,450)
  const m = lineAfterLabel.match(/[+＋]?\s*(\d{1,2}[.,]\d{3}|\d+(?:[.,]\d+)?)\s*%?/);
  if (!m) return null;
  let token = m[1];
  // Distinguish thousand separator (e.g. 2.450 or 2,450) vs decimal (1.2)
  if (/^\d{1,2}[.,]\d{3}$/.test(token)) {
    token = token.replace(/[.,]/g, '');
  } else {
    token = token.replace(',', '.');
  }
  const num = Number(token);
  return Number.isFinite(num) && num > 0 ? num : null;
}

/**
 * Match Inner Art ID from OCR text using exact substring match first, then fuzzy token overlap.
 */
export function matchInnerArtFromText(
  rawText: string,
  version: VersionDataset
): { artId: string; nameVi: string } | null {
  const normText = normalizeVietnamese(rawText);
  if (!normText) return null;

  // Prefer arts in the current version first, then fall back to full VNG dictionary
  const candidates: { id: string; vi: string; zh: string; inVersion: boolean }[] = [];
  const seen = new Set<string>();

  for (const art of version.innerArts) {
    const dict = INNER_ART_TERMS[art.id];
    candidates.push({
      id: art.id,
      vi: dict?.vi ?? art.nameVi,
      zh: dict?.zh ?? art.nameZh,
      inVersion: true,
    });
    seen.add(art.id);
  }
  for (const [id, entry] of Object.entries(INNER_ART_TERMS)) {
    if (!seen.has(id)) {
      candidates.push({ id, vi: entry.vi, zh: entry.zh, inVersion: false });
    }
  }

  // Pass 1: Direct substring match (Vietnamese normalized or Chinese exact)
  const directMatches = candidates.filter((c) => {
    const normVi = normalizeVietnamese(c.vi);
    return (normVi.length >= 4 && normText.includes(normVi)) || rawText.includes(c.zh);
  });

  if (directMatches.length > 0) {
    // Prefer in-version & longest name match
    directMatches.sort((a, b) => {
      if (a.inVersion !== b.inVersion) return a.inVersion ? -1 : 1;
      return b.vi.length - a.vi.length;
    });
    return { artId: directMatches[0].id, nameVi: directMatches[0].vi };
  }

  // Pass 2: Fuzzy token overlap (handles 1-word OCR noise on 3-4 word Inner Art names)
  const textTokens = new Set(normText.split(/[^a-z0-9]+/).filter((t) => t.length >= 2));
  let best: { id: string; vi: string; score: number } | null = null;

  for (const c of candidates) {
    const tokens = normalizeVietnamese(c.vi)
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    if (tokens.length < 2) continue;
    let hits = 0;
    for (const tk of tokens) {
      if (textTokens.has(tk)) hits++;
    }
    const ratio = hits / tokens.length;
    if (ratio >= 0.65 && hits >= 2) {
      const score = ratio * 10 + (c.inVersion ? 1 : 0) + tokens.length * 0.1;
      if (!best || score > best.score) {
        best = { id: c.id, vi: c.vi, score };
      }
    }
  }

  return best ? { artId: best.id, nameVi: best.vi } : null;
}

/**
 * Attempt to parse 5-point Chu Thiên elements from OCR text (e.g. "4 Kim 1 Hỏa", "Kim x4, Mộc x1").
 */
function parseElementsFromText(rawText: string): ElementCounts | null {
  const norm = normalizeVietnamese(rawText);
  const counts: ElementCounts = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
  const elPatterns: { el: ElementType; token: string; zh: string }[] = [
    { el: 'metal', token: 'kim', zh: '金' },
    { el: 'wood', token: 'moc', zh: '木' },
    { el: 'water', token: 'thuy', zh: '水' },
    { el: 'fire', token: 'hoa', zh: '火' },
    { el: 'earth', token: 'tho', zh: '土' },
  ];

  for (const { el, token, zh } of elPatterns) {
    // Match "4 kim", "kim 4", "kim x4", "4金"
    const reBefore = new RegExp(`\\b([1-5])\\s*(?:${token}|${zh})\\b`, 'i');
    const reAfter = new RegExp(`\\b(?:${token}|${zh})\\s*[x×:]?\\s*([1-5])\\b`, 'i');
    const m = norm.match(reBefore) ?? norm.match(reAfter);
    if (m) {
      counts[el] = Number(m[1]);
    }
  }

  const total = ALL_ELEMENTS.reduce((s, e) => s + counts[e], 0);
  return total === 5 ? counts : null;
}

/**
 * Parse raw Vietnamese/Chinese OCR text from an Inner Art screenshot into structured Inner Art data.
 */
export function parseInnerArtOcrText(rawText: string, version: VersionDataset): OcrParsedResult {
  const confidenceNotes: string[] = [];
  const matchedArt = matchInnerArtFromText(rawText, version);

  const normFull = normalizeVietnamese(rawText);
  const hasLingyun = /\blinh\s*van\b|灵韵/i.test(normFull) || rawText.includes('灵韵');

  let elements = parseElementsFromText(rawText);
  if (!elements && matchedArt) {
    const def = version.innerArts.find((a) => a.id === matchedArt.artId);
    if (def) {
      elements = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
      for (const el of ALL_ELEMENTS) {
        elements[el] = def.defaultElements[el] ?? 0;
      }
      confidenceNotes.push(
        `Đã tự điền Chu Thiên mặc định của ${matchedArt.nameVi} (hãy kiểm tra lại 5 điểm nguyên tố thực tế).`
      );
    }
  }

  // Split by newlines or common multi-column separators
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const extracted: SubstatInput[] = [];

  for (const rawLine of lines) {
    if (extracted.length >= 4) break;
    const normLine = normalizeVietnamese(rawLine);

    // Skip obvious non-substat header lines (level, score, description)
    if (/\b(?:cap|level|diem|luc\s*chien|dac\s*tinh|chu\s*thien)\b/i.test(normLine)) {
      continue;
    }

    for (const sp of STAT_PATTERNS) {
      let matchedRegex: RegExpMatchArray | null = null;
      for (const re of sp.patterns) {
        const m = normLine.match(re) ?? rawLine.match(re);
        if (m) {
          matchedRegex = m;
          break;
        }
      }
      if (!matchedRegex) continue;

      const idx = matchedRegex.index ?? 0;
      const tail = normLine.slice(idx + matchedRegex[0].length);
      const val = extractNumericValue(tail) ?? extractNumericValue(rawLine.slice(idx));
      if (val === null) continue;

      // Sanity check against active version's max (allow up to 2.2x in case user imports older/newer season screenshot)
      const range = version.statRanges[sp.key];
      if (range && val > range.max * 2.5 && sp.key !== 'maxHp') {
        continue;
      }

      extracted.push({ key: sp.key, value: val });
      break;
    }
  }

  if (!matchedArt) {
    confidenceNotes.push('Chưa nhận diện chắc chắn tên Nội Công — hãy chọn lại thủ công nếu cần.');
  }
  if (extracted.length < 4) {
    confidenceNotes.push(
      `Chỉ trích xuất được ${extracted.length}/4 dòng phụ từ ảnh. Bạn có thể cắt sát khung chỉ số hoặc dùng chế độ AI Vision để đạt độ chính xác cao hơn.`
    );
  }

  return {
    artId: matchedArt?.artId ?? null,
    matchedArtNameVi: matchedArt?.nameVi ?? null,
    elements,
    substats: extracted,
    hasLingyun,
    rawText,
    confidenceNotes,
  };
}

/**
 * Validate and normalize structured JSON returned by Gemini Vision / OpenAI Vision.
 */
export function normalizeVisionJsonResult(
  payload: unknown,
  version: VersionDataset
): OcrParsedResult {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Phản hồi từ AI Vision không đúng định dạng JSON.');
  }
  const obj = payload as Record<string, unknown>;
  const confidenceNotes: string[] = [];

  // 1. Resolve artId (either exact ID or match from artNameVi/artNameZh)
  let artId: string | null = null;
  let matchedArtNameVi: string | null = null;

  if (typeof obj.artId === 'string' && obj.artId.trim()) {
    const cleanId = obj.artId.trim();
    if (INNER_ART_TERMS[cleanId] || version.innerArts.some((a) => a.id === cleanId)) {
      artId = cleanId;
      matchedArtNameVi =
        INNER_ART_TERMS[cleanId]?.vi ??
        version.innerArts.find((a) => a.id === cleanId)?.nameVi ??
        cleanId;
    }
  }
  if (!artId) {
    const fallbackName = [obj.artNameVi, obj.artNameZh, obj.name]
      .filter((x): x is string => typeof x === 'string')
      .join(' ');
    const matched = matchInnerArtFromText(fallbackName, version);
    if (matched) {
      artId = matched.artId;
      matchedArtNameVi = matched.nameVi;
    }
  }

  // 2. Resolve 5-point elements
  let elements: ElementCounts | null = null;
  if (obj.elements && typeof obj.elements === 'object') {
    const elObj = obj.elements as Record<string, unknown>;
    const candidate: ElementCounts = {
      metal: Math.max(0, Math.min(5, Math.round(Number(elObj.metal) || 0))),
      wood: Math.max(0, Math.min(5, Math.round(Number(elObj.wood) || 0))),
      water: Math.max(0, Math.min(5, Math.round(Number(elObj.water) || 0))),
      fire: Math.max(0, Math.min(5, Math.round(Number(elObj.fire) || 0))),
      earth: Math.max(0, Math.min(5, Math.round(Number(elObj.earth) || 0))),
    };
    const sum = ALL_ELEMENTS.reduce((s, e) => s + candidate[e], 0);
    if (sum === 5) {
      elements = candidate;
    } else if (sum > 0) {
      confidenceNotes.push(
        `AI Vision nhận diện tổng ${sum} điểm nguyên tố (cần đúng 5 điểm: ${ALL_ELEMENTS.filter((e) => candidate[e] > 0)
          .map((e) => `${candidate[e]} ${ELEMENT_TERMS[e].vi}`)
          .join(', ')}).`
      );
      elements = candidate;
    }
  }

  // 3. Resolve 4 substats
  const validKeys = new Set<SubstatKey>([
    'attack',
    'mainStat',
    'agility',
    'minMaxAttack',
    'bossRestraint',
    'breakDefense',
    'crit',
    'hit',
    'elementAttack',
    'schoolElement',
    'vitality',
    'endurance',
    'breakShield',
    'airShield',
    'defense',
    'maxHp',
    'schoolRestraint',
    'schoolDefense',
  ]);

  const substats: SubstatInput[] = [];
  if (Array.isArray(obj.substats)) {
    for (const raw of obj.substats.slice(0, 4)) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      let key = typeof r.key === 'string' ? (r.key.trim() as SubstatKey) : null;
      // Map common aliases from LLMs (e.g. "strength"/"qiHai" -> "mainStat", "maxAttack" -> "minMaxAttack")
      if (key && !validKeys.has(key)) {
        const lower = key.toLowerCase();
        if (lower === 'strength' || lower === 'qihai' || lower === 'qi_hai') key = 'mainStat';
        else if (lower === 'maxattack' || lower === 'minattack') key = 'minMaxAttack';
        else key = null;
      }
      const value = Number(r.value);
      if (key && validKeys.has(key) && Number.isFinite(value) && value >= 0) {
        substats.push({ key, value });
      }
    }
  }

  if (typeof obj.note === 'string' && obj.note.trim()) {
    confidenceNotes.push(obj.note.trim());
  }

  return {
    artId,
    matchedArtNameVi,
    elements,
    substats,
    hasLingyun: Boolean(obj.hasLingyun),
    rawText: JSON.stringify(obj, null, 2),
    confidenceNotes,
  };
}
