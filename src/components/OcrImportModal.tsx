import {
  AlertCircle,
  Camera,
  Check,
  ClipboardPaste,
  Cpu,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import { parseInnerArtOcrText, type OcrParsedResult } from '../engine/ocrParser';
import {
  DEFAULT_VISION_MODELS,
  clearVisionApiKey,
  loadVisionConfig,
  runTesseractOcr,
  runVisionAiOcr,
  saveVisionConfig,
  type OcrProgressUpdate,
  type VisionApiConfig,
  type VisionProvider,
} from '../services/ocrService';
import type { ClassDefinition, VersionDataset } from '../types/innerArt';
import { ElementBadges } from './ElementPills';

type OcrEngineMode = 'tesseract' | 'vision';

interface OcrImportModalProps {
  isOpen: boolean;
  version: VersionDataset;
  classDef: ClassDefinition;
  onClose: () => void;
  onApply: (result: OcrParsedResult) => void;
}

export function OcrImportModal({
  isOpen,
  version,
  classDef,
  onClose,
  onApply,
}: OcrImportModalProps) {
  const [engineMode, setEngineMode] = useState<OcrEngineMode>('tesseract');
  const [enhanceDarkUi, setEnhanceDarkUi] = useState(true);
  const [visionConfig, setVisionConfig] = useState<VisionApiConfig>(() => loadVisionConfig());
  const [showApiKey, setShowApiKey] = useState(false);

  const [imageFile, setImageFile] = useState<Blob | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<OcrProgressUpdate | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<OcrParsedResult | null>(null);
  const [showRawText, setShowRawText] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const setSelectedImage = useCallback((blob: Blob) => {
    setImageFile(blob);
    setResult(null);
    setErrorMsg(null);
    setProgress(null);
    setImagePreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(blob);
    });
  }, []);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
    };
  }, [imagePreviewUrl]);

  // Listen for Ctrl+V / Cmd+V image paste & Escape key when modal is open
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            setSelectedImage(blob);
            return;
          }
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isProcessing, onClose, setSelectedImage]);

  if (!isOpen) return null;

  const updateVisionConfig = (patch: Partial<VisionApiConfig>) => {
    setVisionConfig((prev) => {
      const next = { ...prev, ...patch };
      saveVisionConfig(next);
      return next;
    });
  };

  const handleProviderChange = (provider: VisionProvider) => {
    updateVisionConfig({
      provider,
      model: DEFAULT_VISION_MODELS[provider][0].id,
    });
  };

  const handleClipboardButton = async () => {
    setErrorMsg(null);
    try {
      if (!navigator.clipboard?.read) {
        setErrorMsg('Trình duyệt này không hỗ trợ nút đọc Clipboard — hãy nhấn trực tiếp Ctrl+V / Cmd+V hoặc chọn ảnh từ thư viện.');
        return;
      }
      const items = await navigator.clipboard.read();
      for (const clipItem of items) {
        const imgType = clipItem.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await clipItem.getType(imgType);
          setSelectedImage(blob);
          return;
        }
      }
      setErrorMsg('Không tìm thấy ảnh trong Clipboard. Hãy chụp/sao chép ảnh Nội Công trước rồi dán lại.');
    } catch {
      setErrorMsg('Không có quyền đọc Clipboard — bạn có thể nhấn trực tiếp Ctrl+V / Cmd+V hoặc chọn ảnh từ thư viện.');
    }
  };

  const handleRunRecognition = async () => {
    if (!imageFile) return;
    setIsProcessing(true);
    setErrorMsg(null);
    setResult(null);
    setProgress({ percent: 5, statusVi: 'Bắt đầu xử lý...' });

    try {
      const parsed =
        engineMode === 'tesseract'
          ? await runTesseractOcr(imageFile, version, enhanceDarkUi, setProgress)
          : await runVisionAiOcr(imageFile, version, visionConfig, setProgress);
      setResult(parsed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Có lỗi xảy ra khi nhận diện ảnh.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRawTextEdit = (nextRaw: string) => {
    if (!result) return;
    const reparsed = parseInnerArtOcrText(nextRaw, version);
    setResult(reparsed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-zinc-200 bg-white shadow-xl sm:rounded-2xl dark:border-zinc-800 dark:bg-[#18181B]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-4 py-3.5 sm:px-5 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h3
                id="ocr-modal-title"
                className="text-sm font-semibold text-zinc-900 sm:text-base dark:text-zinc-100"
              >
                Nhập nhanh từ Ảnh chụp màn hình (OCR)
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Chọn từ thư viện iPad/PC, kéo thả hoặc nhấn <kbd className="rounded border border-zinc-300 px-1 py-0.5 font-mono text-[10px] dark:border-zinc-700">Ctrl+V</kbd>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Đóng cửa sổ nhập ảnh"
            className="flex h-[44px] w-[44px] items-center justify-center rounded-xl text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-40 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
          {/* Engine Mode Selector */}
          <div
            role="tablist"
            aria-label="Chế độ nhận diện ảnh"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-zinc-200 bg-[#F4F4F5] p-1 dark:border-zinc-800 dark:bg-zinc-900/70"
          >
            <button
              id="ocr-mode-tesseract"
              role="tab"
              type="button"
              aria-selected={engineMode === 'tesseract'}
              onClick={() => {
                setEngineMode('tesseract');
                setErrorMsg(null);
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold transition ${
                engineMode === 'tesseract'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Cpu className="h-4 w-4 shrink-0" />
              <span>Tesseract.js (Tiếng Việt)</span>
            </button>

            <button
              id="ocr-mode-vision"
              role="tab"
              type="button"
              aria-selected={engineMode === 'vision'}
              onClick={() => {
                setEngineMode('vision');
                setErrorMsg(null);
              }}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold transition ${
                engineMode === 'vision'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>AI Vision (Gemini / OpenAI)</span>
            </button>
          </div>

          {/* Engine-Specific Settings */}
          {engineMode === 'tesseract' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/80 bg-[#F8FAFC] px-3.5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="text-zinc-600 dark:text-zinc-400">
                Chạy trực tiếp trên trình duyệt (gói <code className="font-mono">vie</code> + Regex VNG). Miễn phí, không cần API Key.
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-zinc-700 select-none dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={enhanceDarkUi}
                  onChange={(e) => setEnhanceDarkUi(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-600 dark:accent-zinc-200"
                />
                <span>Tăng tương phản nền tối</span>
              </label>
            </div>
          ) : (
            <div className="space-y-2.5 rounded-xl border border-zinc-200/80 bg-[#F8FAFC] p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="vision-provider" className="mb-1 block text-[11px] font-medium text-zinc-500">
                    Nhà cung cấp AI Vision
                  </label>
                  <select
                    id="vision-provider"
                    value={visionConfig.provider}
                    onChange={(e) => handleProviderChange(e.target.value as VisionProvider)}
                    className="min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    <option value="gemini">Google Gemini Vision</option>
                    <option value="openai">OpenAI Vision (GPT-4o)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="vision-model" className="mb-1 block text-[11px] font-medium text-zinc-500">
                    Model trích xuất JSON
                  </label>
                  <select
                    id="vision-model"
                    value={visionConfig.model}
                    onChange={(e) => updateVisionConfig({ model: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    {DEFAULT_VISION_MODELS[visionConfig.provider].map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="vision-api-key" className="mb-1 block text-[11px] font-medium text-zinc-500">
                  API Key cá nhân ({visionConfig.provider === 'gemini' ? 'Google AI Studio' : 'OpenAI Platform'})
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      id="vision-api-key"
                      type={showApiKey ? 'text' : 'password'}
                      value={visionConfig.apiKey}
                      onChange={(e) => updateVisionConfig({ apiKey: e.target.value })}
                      placeholder={
                        visionConfig.provider === 'gemini' ? 'AIzaSy...' : 'sk-...'
                      }
                      autoComplete="off"
                      className="font-mono-num min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white pr-10 pl-3 text-xs text-zinc-900 placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey((v) => !v)}
                      aria-label={showApiKey ? 'Ẩn API Key' : 'Hiện API Key'}
                      className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                    >
                      {showApiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {visionConfig.apiKey && (
                    <button
                      type="button"
                      onClick={() => setVisionConfig(clearVisionApiKey(visionConfig))}
                      title="Xóa API Key khỏi trình duyệt"
                      className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-500 hover:border-rose-300 hover:text-rose-600 dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Key chỉ lưu cục bộ trong <code className="font-mono">localStorage</code> trên thiết bị của bạn và gọi thẳng tới API chính thức.
                </p>
              </div>
            </div>
          )}

          {/* Upload / Drop / Paste Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f && f.type.startsWith('image/')) setSelectedImage(f);
            }}
            className={`rounded-2xl border-2 border-dashed p-4 text-center transition ${
              isDragging
                ? 'border-zinc-900 bg-zinc-100/80 dark:border-zinc-300 dark:bg-zinc-800/70'
                : 'border-zinc-200 bg-[#F8FAFC]/70 dark:border-zinc-700/80 dark:bg-zinc-900/40'
            }`}
          >
            {imagePreviewUrl ? (
              <div className="space-y-3">
                <div className="relative mx-auto max-h-60 overflow-hidden rounded-xl border border-zinc-200 bg-black/5 dark:border-zinc-700">
                  <img
                    src={imagePreviewUrl}
                    alt="Ảnh chụp màn hình Nội Công"
                    className="mx-auto max-h-60 object-contain"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessing}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Chọn ảnh khác
                  </button>
                  <button
                    type="button"
                    onClick={handleClipboardButton}
                    disabled={isProcessing}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    Dán ảnh mới
                  </button>
                  <button
                    id="run-ocr-btn"
                    type="button"
                    disabled={isProcessing}
                    onClick={handleRunRecognition}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-zinc-900 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Đang nhận diện...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        {engineMode === 'tesseract' ? 'Quét OCR Tiếng Việt' : 'Trích xuất JSON bằng AI'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-200 bg-white text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  <ImagePlus className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Tải lên ảnh chụp bảng chi tiết 1 viên Nội Công
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Mẹo: Cắt gọn khung chứa tên Nội Công, 5 điểm nguyên tố và 4 dòng phụ để nhận diện chính xác nhất.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-zinc-900 px-4 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                  >
                    <ImagePlus className="h-4 w-4" />
                    Chọn ảnh từ thư viện iPad / Máy tính
                  </button>
                  <button
                    type="button"
                    onClick={handleClipboardButton}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    <ClipboardPaste className="h-4 w-4" />
                    Dán ảnh từ Clipboard
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setSelectedImage(f);
                e.target.value = '';
              }}
            />
          </div>

          {/* Progress Bar */}
          {isProcessing && progress && (
            <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-[#F8FAFC] p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">{progress.statusVi}</span>
                <span className="font-mono-num text-zinc-500">{progress.percent}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-zinc-900 transition-all duration-200 dark:bg-zinc-100"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Alert */}
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-800/50 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Parsed Preview Card */}
          {result && (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-800/50 dark:bg-emerald-950/15">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Check className="h-3 w-3" />
                    Đã bóc tách dữ liệu
                  </span>
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {result.artId
                      ? getInnerArtTerm(result.artId, result.matchedArtNameVi ?? undefined).vi
                      : 'Chưa xác định tên Nội Công'}
                  </span>
                  {result.hasLingyun && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-600/50 dark:bg-amber-950/40 dark:text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      Có Linh Vận
                    </span>
                  )}
                </div>
                {result.elements && <ElementBadges elements={result.elements} compact />}
              </div>

              {result.substats.length > 0 ? (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {result.substats.map((s, idx) => {
                    const term = getStatTerm(s.key, classDef.damageType);
                    const range = version.statRanges[s.key];
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg border border-zinc-200/80 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/70"
                      >
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                          {idx + 1}. {term.vi}
                        </span>
                        <span className="font-mono-num font-semibold text-zinc-900 dark:text-zinc-100">
                          +{s.value}
                          {range?.unit === 'percent' ? '%' : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  Chưa khớp được dòng thuộc tính nào. Bạn có thể sửa văn bản OCR bên dưới hoặc chuyển sang chế độ AI Vision.
                </p>
              )}

              {result.confidenceNotes.length > 0 && (
                <ul className="space-y-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                  {result.confidenceNotes.map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              )}

              {/* Toggle Raw OCR Text / JSON */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowRawText((v) => !v)}
                  className="text-[11px] font-medium text-zinc-500 underline hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  {showRawText ? 'Ẩn văn bản OCR thô' : 'Xem / chỉnh sửa văn bản OCR thô'}
                </button>
                {showRawText && (
                  <textarea
                    rows={5}
                    value={result.rawText}
                    readOnly={engineMode === 'vision'}
                    onChange={(e) => handleRawTextEdit(e.target.value)}
                    className="font-mono-num mt-2 w-full rounded-xl border border-zinc-200 bg-white p-2.5 text-[11px] text-zinc-800 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-4 py-3 sm:px-5 dark:border-zinc-800">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-zinc-200 px-4 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Đóng
          </button>
          <button
            id="apply-ocr-result-btn"
            type="button"
            disabled={!result || isProcessing}
            onClick={() => {
              if (result) {
                onApply(result);
                onClose();
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-zinc-900 px-5 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Check className="h-4 w-4" />
            Áp dụng vào bộ chấm điểm
          </button>
        </div>
      </div>
    </div>
  );
}
