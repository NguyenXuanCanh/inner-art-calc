import { INNER_ART_TERMS } from '../data/i18n/vi_vng';
import {
  normalizeVisionJsonResult,
  parseInnerArtOcrText,
  type OcrParsedResult,
} from '../engine/ocrParser';
import type { VersionDataset } from '../types/innerArt';

export type VisionProvider = 'gemini' | 'openai';

export interface VisionApiConfig {
  provider: VisionProvider;
  apiKey: string;
  model: string;
}

const VISION_STORAGE_KEY = 'nshm_vision_api_config_v1';

export const DEFAULT_VISION_MODELS: Record<VisionProvider, { id: string; label: string }[]> = {
  gemini: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Nhanh · Chính xác)' },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  ],
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini (Tiết kiệm · Nhanh)' },
    { id: 'gpt-4o', label: 'GPT-4o (Độ chính xác cao nhất)' },
  ],
};

export function loadVisionConfig(): VisionApiConfig {
  try {
    const raw = localStorage.getItem(VISION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VisionApiConfig>;
      const provider: VisionProvider = parsed.provider === 'openai' ? 'openai' : 'gemini';
      return {
        provider,
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
        model:
          typeof parsed.model === 'string' && parsed.model
            ? parsed.model
            : DEFAULT_VISION_MODELS[provider][0].id,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    provider: 'gemini',
    apiKey: '',
    model: DEFAULT_VISION_MODELS.gemini[0].id,
  };
}

export function saveVisionConfig(config: VisionApiConfig): void {
  try {
    localStorage.setItem(VISION_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export function clearVisionApiKey(current: VisionApiConfig): VisionApiConfig {
  const next = { ...current, apiKey: '' };
  saveVisionConfig(next);
  return next;
}

/**
 * Preprocess dark game screenshots onto an offscreen canvas (upscale + invert dark UI
 * to crisp high-contrast dark-on-light text) to significantly improve Tesseract.js Vietnamese OCR.
 */
async function preprocessImageForTesseract(
  file: Blob,
  enhanceDarkUi: boolean
): Promise<Blob | string> {
  if (!enhanceDarkUi || typeof document === 'undefined') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const scale = img.width < 900 ? 2 : 1.25;
        const w = Math.min(2200, Math.round(img.width * scale));
        const h = Math.min(2200, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const d = imageData.data;

        // Detect average luminance: NSHM inner art tooltips usually have dark backgrounds
        let lumSum = 0;
        for (let i = 0; i < d.length; i += 16) {
          lumSum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        }
        const avgLum = lumSum / (d.length / 16);
        const shouldInvert = avgLum < 125;

        for (let i = 0; i < d.length; i += 4) {
          let gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (shouldInvert) gray = 255 - gray;
          // Stretch contrast for crisp glyphs
          const contrasted = Math.max(0, Math.min(255, (gray - 128) * 1.65 + 128));
          d[i] = contrasted;
          d[i + 1] = contrasted;
          d[i + 2] = contrasted;
        }
        ctx.putImageData(imageData, 0, 0);
        URL.revokeObjectURL(objectUrl);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export interface OcrProgressUpdate {
  percent: number;
  statusVi: string;
}

/**
 * Mode 1: Client-side Vietnamese OCR using Tesseract.js (`vie`) + VNG Regex parser.
 */
export async function runTesseractOcr(
  file: Blob,
  version: VersionDataset,
  enhanceDarkUi: boolean,
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<OcrParsedResult> {
  onProgress?.({ percent: 8, statusVi: 'Đang tiền xử lý ảnh...' });
  const prepared = await preprocessImageForTesseract(file, enhanceDarkUi);

  onProgress?.({ percent: 18, statusVi: 'Đang nạp engine Tesseract.js (tiếng Việt)...' });
  const { createWorker } = await import('tesseract.js');

  const worker = await createWorker('vie', 1, {
    logger: (msg) => {
      if (!onProgress) return;
      const pct = Math.round((msg.progress || 0) * 100);
      if (msg.status === 'loading language traineddata') {
        onProgress({
          percent: Math.min(55, 18 + Math.round(pct * 0.37)),
          statusVi: `Đang tải gói ngôn ngữ tiếng Việt (${pct}%)...`,
        });
      } else if (msg.status === 'recognizing text') {
        onProgress({
          percent: Math.min(96, 55 + Math.round(pct * 0.41)),
          statusVi: `Đang nhận diện ký tự tiếng Việt (${pct}%)...`,
        });
      }
    },
  });

  try {
    const { data } = await worker.recognize(prepared);
    onProgress?.({ percent: 100, statusVi: 'Hoàn tất phân tích Regex!' });
    return parseInnerArtOcrText(data.text || '', version);
  } finally {
    await worker.terminate();
  }
}

/**
 * Convert image Blob to compact base64 JPEG/PNG (max 1400px edge) for Vision AI APIs.
 */
async function blobToCompactBase64(file: Blob): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxEdge = 1400;
        let w = img.width;
        let h = img.height;
        if (Math.max(w, h) > maxEdge) {
          const ratio = maxEdge / Math.max(w, h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas không khả dụng');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        URL.revokeObjectURL(url);
        resolve({
          base64: dataUrl.split(',')[1],
          mimeType: 'image/jpeg',
        });
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Không thể đọc file ảnh đã chọn.'));
    };
    img.src = url;
  });
}

function buildVisionExtractionPrompt(version: VersionDataset): string {
  const artList = version.innerArts
    .map((a) => {
      const term = INNER_ART_TERMS[a.id];
      return `${a.id}: ${term?.vi ?? a.nameVi} (${term?.zh ?? a.nameZh})`;
    })
    .join(', ');

  return `Bạn là công cụ trích xuất dữ liệu Nội Công (Inner Art) chính xác cho game Nghịch Thủy Hàn (Justice Online Mobile — Server VNG, phiên bản ${version.version}).
Hãy đọc ảnh chụp màn hình chi tiết 1 viên Nội Công và trả về DUY NHẤT một object JSON hợp lệ (không markdown, không giải thích ngoài JSON) theo cấu trúc sau:
{
  "artId": "<id khớp nhất trong danh sách bên dưới hoặc null>",
  "artNameVi": "<tên Nội Công đọc được từ ảnh>",
  "elements": { "metal": 0, "wood": 0, "water": 0, "fire": 0, "earth": 0 },
  "substats": [
    { "key": "<statKey>", "value": 123 }
  ],
  "hasLingyun": false,
  "note": "<ghi chú ngắn nếu có thông tin mờ>"
}

Quy tắc ánh xạ statKey (BẮT BUỘC dùng đúng key tiếng Anh dưới đây):
- "attack": Công Kích (攻击) — chỉ dùng cho Công Kích thường, KHÔNG dùng cho Công Kích Tối Đa/Tối Thiểu
- "minMaxAttack": Công Kích Tối Đa / Công Kích Tối Thiểu (最大攻击/最小攻击/大小攻)
- "mainStat": Sức Mạnh (力量) hoặc Khí Hải (气海)
- "agility": Thân Pháp (身法)
- "vitality": Căn Cốt (根骨)
- "endurance": Nại Lực (耐力)
- "breakDefense": Phá Phòng (破防)
- "breakShield": Phá Khiên (破盾)
- "crit": Hội Tâm (会心)
- "hit": Chính Xác (命中)
- "bossRestraint": Khắc Chế Thủ Lĩnh (首领克制)
- "schoolRestraint": Khắc Chế Lưu Phái (流派克制)
- "elementAttack": Tấn Công Toàn Nguyên Tố (全元素攻击)
- "schoolElement": Công Nguyên Tố đơn lẻ (Lôi/Hỏa/Băng/Phong/Độc/Thủy/Thổ)
- "defense": Phòng Ngự (防御)
- "airShield": Khiên Khí (气盾)
- "maxHp": Khí Huyết (气血)
- "schoolDefense": Kháng Lưu Phái (流派抵御)

Quy tắc quan trọng:
1. Chỉ trích xuất 4 dòng thuộc tính phụ (substats) của viên Nội Công, KHÔNG lấy dòng thuộc tính chính cố định theo cấp (VD: Công Kích + Khí Huyết ở đầu thẻ nếu có 4 dòng phụ riêng bên dưới).
2. elements là tổng 5 điểm nguyên tố Chu Thiên (Kim=metal, Mộc=wood, Thủy=water, Hỏa=fire, Thổ=earth), tổng thường bằng 5 (ví dụ 4+1 hoặc 3+1+1).
3. hasLingyun = true nếu trên viên Nội Công có nhãn/dòng 5 "Linh Vận" (灵韵).
4. Danh sách artId hợp lệ của bản ${version.version}: ${artList}`;
}

function parseJsonFromLlmText(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Mode 2: Vision AI extraction (Gemini Vision or OpenAI Vision using user's personal API key).
 */
export async function runVisionAiOcr(
  file: Blob,
  version: VersionDataset,
  config: VisionApiConfig,
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<OcrParsedResult> {
  const apiKey = config.apiKey.trim();
  if (!apiKey) {
    throw new Error('Vui lòng nhập API Key cá nhân (Gemini hoặc OpenAI) trước khi quét bằng AI Vision.');
  }

  onProgress?.({ percent: 20, statusVi: 'Đang nén và mã hóa ảnh...' });
  const { base64, mimeType } = await blobToCompactBase64(file);
  const prompt = buildVisionExtractionPrompt(version);

  if (config.provider === 'gemini') {
    onProgress?.({ percent: 45, statusVi: `Đang gửi ảnh lên ${config.model}...` });
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      config.model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `Gemini API lỗi (${res.status}): ${errText.slice(0, 200) || 'Kiểm tra lại API Key hoặc hạn mức.'}`
      );
    }

    onProgress?.({ percent: 85, statusVi: 'Đang giải mã cấu trúc JSON...' });
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const contentText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!contentText) {
      throw new Error('Gemini không trả về nội dung JSON hợp lệ.');
    }
    const parsed = parseJsonFromLlmText(contentText);
    onProgress?.({ percent: 100, statusVi: 'Hoàn tất trích xuất từ Gemini Vision!' });
    return normalizeVisionJsonResult(parsed, version);
  } else {
    onProgress?.({ percent: 45, statusVi: `Đang gửi ảnh lên OpenAI (${config.model})...` });
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64}`,
                  detail: 'high',
                },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(
        `OpenAI API lỗi (${res.status}): ${errText.slice(0, 200) || 'Kiểm tra lại API Key hoặc hạn mức.'}`
      );
    }

    onProgress?.({ percent: 85, statusVi: 'Đang giải mã cấu trúc JSON...' });
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const contentText = json.choices?.[0]?.message?.content;
    if (!contentText) {
      throw new Error('OpenAI Vision không trả về nội dung JSON hợp lệ.');
    }
    const parsed = parseJsonFromLlmText(contentText);
    onProgress?.({ percent: 100, statusVi: 'Hoàn tất trích xuất từ OpenAI Vision!' });
    return normalizeVisionJsonResult(parsed, version);
  }
}
