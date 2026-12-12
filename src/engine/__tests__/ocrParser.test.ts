import { describe, expect, it } from 'vitest';
import { getVersionDataset } from '../../data/versions';
import {
  matchInnerArtFromText,
  normalizeVisionJsonResult,
  parseInnerArtOcrText,
} from '../ocrParser';

describe('Vietnamese OCR Regex Parser (Tesseract.js output)', () => {
  const v212 = getVersionDataset('v2_1_2');
  const v411 = getVersionDataset('v4_1_1');

  it('extracts Inner Art name, 4 VNG substats, Chu Thiên elements, and Linh Vận from clean Vietnamese screenshot text', () => {
    const sampleOcr = `
      Côn Ngô Đoạn Ngọc
      Cấp 25 · 4 Hỏa 1 Kim
      Công Kích +172
      Phá Phòng +248
      Hội Tâm +87
      Khắc Chế Thủ Lĩnh +128
      Dòng 5: Linh Vận
    `;

    const parsed = parseInnerArtOcrText(sampleOcr, v212);
    expect(parsed.artId).toBe('kun_wu_duan_yu');
    expect(parsed.hasLingyun).toBe(true);
    expect(parsed.elements).toEqual({ metal: 1, wood: 0, water: 0, fire: 4, earth: 0 });
    expect(parsed.substats).toEqual([
      { key: 'attack', value: 172 },
      { key: 'breakDefense', value: 248 },
      { key: 'crit', value: 87 },
      { key: 'bossRestraint', value: 128 },
    ]);
  });

  it('handles noisy accent-stripped OCR output and distinguishes Công Kích Tối Đa vs Công Kích, Phá Khiên vs Phá Phòng', () => {
    const noisyOcr = `
      Lam Phong Tuyet Nhan
      Cong Kich Toi Da +218
      Tan Cong Toan Nguyen To +102
      Khi Hai +28
      Pha Khien +99
    `;

    const parsed = parseInnerArtOcrText(noisyOcr, v212);
    expect(parsed.artId).toBe('lin_feng_jue_ren');
    expect(parsed.hasLingyun).toBe(false);
    expect(parsed.substats).toEqual([
      { key: 'minMaxAttack', value: 218 },
      { key: 'elementAttack', value: 102 },
      { key: 'mainStat', value: 28 },
      { key: 'breakShield', value: 99 },
    ]);
  });

  it('recognizes Sức Mạnh, Thân Pháp, Chính Xác, Khiên Khí, Khí Huyết, and Season 4 percentage Khắc Chế Thủ Lĩnh', () => {
    const s4Ocr = `
      Chước Tinh
      Sức Mạnh +10
      Thân Pháp +9
      Khắc Chế Thủ Lĩnh +1.2%
      Chính Xác +42
      Linh Vận
    `;

    const parsed = parseInnerArtOcrText(s4Ocr, v411);
    expect(parsed.artId).toBe('zhuo_xing');
    expect(parsed.hasLingyun).toBe(true);
    expect(parsed.substats).toEqual([
      { key: 'mainStat', value: 10 },
      { key: 'agility', value: 9 },
      { key: 'bossRestraint', value: 1.2 },
      { key: 'hit', value: 42 },
    ]);
  });

  it('matches classic VNG Inner Art names from vi_vng.ts including Nhật Nguyệt Lưỡng Nghi and Tỏa Phong', () => {
    expect(matchInnerArtFromText('Nhat Nguyet Luong Nghi +25', v212)?.artId).toBe('ri_yue');
    expect(matchInnerArtFromText('Tỏa Phong', v212)?.artId).toBe('cui_feng');
    expect(matchInnerArtFromText('Đoạn Kim Qua', v212)?.artId).toBe('duan_jin_ge');
  });
});

describe('Vision AI JSON Result Normalizer (Gemini / OpenAI Vision)', () => {
  const v212 = getVersionDataset('v2_1_2');

  it('normalizes well-formed Vision AI JSON including stat key aliases like strength/qiHai', () => {
    const aiPayload = {
      artId: 'po_fu',
      artNameVi: 'Phá Phủ',
      elements: { metal: 4, fire: 1, wood: 0, water: 0, earth: 0 },
      substats: [
        { key: 'strength', value: 28 },
        { key: 'attack', value: 175 },
        { key: 'crit', value: 89 },
        { key: 'maxAttack', value: 220 },
      ],
      hasLingyun: true,
    };

    const parsed = normalizeVisionJsonResult(aiPayload, v212);
    expect(parsed.artId).toBe('po_fu');
    expect(parsed.hasLingyun).toBe(true);
    expect(parsed.elements).toEqual({ metal: 4, wood: 0, water: 0, fire: 1, earth: 0 });
    expect(parsed.substats).toEqual([
      { key: 'mainStat', value: 28 },
      { key: 'attack', value: 175 },
      { key: 'crit', value: 89 },
      { key: 'minMaxAttack', value: 220 },
    ]);
  });

  it('falls back to matching artNameVi when Vision AI returns null artId', () => {
    const aiPayload = {
      artId: null,
      artNameVi: 'Điểm Minh Lô',
      elements: { metal: 1, wood: 0, water: 0, fire: 4, earth: 0 },
      substats: [{ key: 'qiHai', value: 27 }],
      hasLingyun: false,
    };

    const parsed = normalizeVisionJsonResult(aiPayload, v212);
    expect(parsed.artId).toBe('dian_ming_lu');
    expect(parsed.substats).toEqual([{ key: 'mainStat', value: 27 }]);
  });
});
