import { ArrowLeftRight, Download, Edit3, FolderSync, Sparkles, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import { evaluateInnerArt, type ScoringContext } from '../engine/scoring';
import type { InnerArtItem } from '../types/innerArt';
import { exportInventoryJson, parseImportedInventoryJson } from '../utils/storage';
import { TIER_STYLES } from '../utils/theme';
import { ElementBadges } from './ElementPills';

interface InventoryTabProps {
  items: InnerArtItem[];
  ctx: ScoringContext;
  editingUid: string | null;
  onEdit: (item: InnerArtItem) => void;
  onDelete: (uid: string) => void;
  onReplaceAll: (items: InnerArtItem[]) => void;
  onLoadSample: () => void;
  onPickCompare: (slot: 'A' | 'B', uid: string) => void;
}

export function InventoryTab({
  items,
  ctx,
  editingUid,
  onEdit,
  onDelete,
  onReplaceAll,
  onLoadSample,
  onPickCompare,
}: InventoryTabProps) {
  const [sortBy, setSortBy] = useState<'score' | 'lines' | 'recent'>('score');
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const scoredItems = useMemo(() => {
    const list = items.map((item) => ({
      item,
      evaluation: evaluateInnerArt(item, ctx),
    }));
    list.sort((a, b) => {
      if (sortBy === 'score') return b.evaluation.score - a.evaluation.score;
      if (sortBy === 'lines') return b.evaluation.equivalentLines - a.evaluation.equivalentLines;
      return b.item.createdAt - a.item.createdAt;
    });
    return list;
  }, [items, ctx, sortBy]);

  const handleExport = () => {
    const json = exportInventoryJson(items);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noi-cong-kho-${ctx.version.id}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File) => {
    setImportError(null);
    setImportNotice(null);
    try {
      const text = await file.text();
      const parsed = parseImportedInventoryJson(text);
      onReplaceAll(parsed);
      setImportNotice(`Đã nhập thành công ${parsed.length} viên Nội Công từ ${file.name}.`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Không thể đọc file JSON.');
    }
  };

  return (
    <div className="space-y-3">
      {/* Toolbar: Sort + Export/Import + Sample */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Sắp xếp:</span>
          {(
            [
              ['score', 'Điểm cao'],
              ['lines', 'Số dòng'],
              ['recent', 'Mới lưu'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSortBy(key)}
              className={`min-h-[36px] rounded-lg px-2.5 text-xs font-medium transition ${
                sortBy === key
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportFile(f);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={onLoadSample}
            title="Khôi phục bộ 10 viên Nội Công mẫu bản v2.1.2"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <FolderSync className="h-3.5 w-3.5" />
            Bộ mẫu
          </button>
        </div>
      </div>

      {importError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-800/50 dark:bg-rose-950/30 dark:text-rose-200">
          {importError}
        </div>
      )}
      {importNotice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
          {importNotice}
        </div>
      )}

      {scoredItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 py-10 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          Kho Nội Công đang trống. Hãy nhập chỉ số bên cột trái và bấm <strong>Lưu vào Kho</strong> hoặc nạp{' '}
          <strong>Bộ mẫu</strong>.
        </div>
      ) : (
        <div className="space-y-2">
          {scoredItems.map(({ item, evaluation }) => {
            const artTerm = getInnerArtTerm(item.artId);
            const tierStyle = TIER_STYLES[evaluation.tier];
            const isEditing = editingUid === item.uid;
            return (
              <div
                key={item.uid}
                className={`rounded-xl border p-3 transition ${
                  isEditing
                    ? 'border-zinc-900 bg-zinc-50 dark:border-zinc-400 dark:bg-zinc-800/60'
                    : 'border-zinc-200/80 bg-[#F8FAFC]/70 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`font-mono-num inline-flex h-6 w-6 items-center justify-center rounded-md border text-xs font-bold ${tierStyle.badge}`}
                      >
                        {evaluation.tier}
                      </span>
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100" title={artTerm.zh}>
                        {artTerm.vi}
                      </span>
                      {item.hasLingyun && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-100/90 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          <Sparkles className="h-2.5 w-2.5" />
                          Linh Vận
                        </span>
                      )}
                      <ElementBadges elements={item.elements} compact />
                    </div>

                    {/* 4 substats inline summary */}
                    <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                      {item.substats.map((s, idx) => (
                        <span key={idx}>
                          {getStatTerm(s.key, ctx.classDef.damageType).shortVi ??
                            getStatTerm(s.key, ctx.classDef.damageType).vi}{' '}
                          <strong className="font-mono-num font-medium text-zinc-800 dark:text-zinc-200">
                            +{s.value}
                          </strong>
                        </span>
                      ))}
                    </div>

                    {item.note && (
                      <p className="mt-1 text-[11px] italic text-zinc-400 dark:text-zinc-500">
                        {item.note}
                      </p>
                    )}
                  </div>

                  {/* Metrics + Touch Action Buttons */}
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="font-mono-num text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {evaluation.score.toFixed(1)}
                        <span className="text-[11px] font-normal text-zinc-400">/100</span>
                      </div>
                      <div className="font-mono-num text-[11px] text-emerald-700 dark:text-emerald-400">
                        {evaluation.equivalentLines.toFixed(2)} dòng · +{evaluation.estimatedGainPercent.toFixed(1)}%
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        title="Chỉnh sửa viên này"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPickCompare('A', item.uid)}
                        title="Chọn vào So sánh A"
                        className="flex h-9 items-center gap-0.5 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        <ArrowLeftRight className="h-3 w-3" />A
                      </button>
                      <button
                        type="button"
                        onClick={() => onPickCompare('B', item.uid)}
                        title="Chọn vào So sánh B"
                        className="flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-semibold text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.uid)}
                        title="Xóa khỏi Kho"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
