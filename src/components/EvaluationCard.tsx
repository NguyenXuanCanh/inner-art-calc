import { AlertTriangle, ArrowLeftRight, Info, Sparkles } from 'lucide-react';
import { getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import type {
  ClassDefinition,
  EvaluationResult,
  InnerArtItem,
  StanceDefinition,
  VersionDataset,
} from '../types/innerArt';
import { TIER_STYLES } from '../utils/theme';
import { ElementBadges } from './ElementPills';

interface EvaluationCardProps {
  item: InnerArtItem;
  evaluation: EvaluationResult;
  version: VersionDataset;
  classDef: ClassDefinition;
  stance: StanceDefinition;
  onSendToCompare: (slot: 'A' | 'B') => void;
}

const STATUS_META = {
  optimal: {
    label: 'Tối ưu',
    cls: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-300 dark:bg-emerald-950/40 dark:border-emerald-800/50',
  },
  good: {
    label: 'Tốt',
    cls: 'text-sky-700 bg-sky-50 border-sky-200 dark:text-sky-300 dark:bg-sky-950/40 dark:border-sky-800/50',
  },
  marginal: {
    label: 'Trung bình',
    cls: 'text-zinc-600 bg-zinc-100 border-zinc-200 dark:text-zinc-300 dark:bg-zinc-800 dark:border-zinc-700',
  },
  overcap: {
    label: 'Thừa cap',
    cls: 'text-amber-800 bg-amber-50 border-amber-200 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-800/50',
  },
  wasted: {
    label: 'Lệch vai trò',
    cls: 'text-zinc-500 bg-zinc-100 border-zinc-200 dark:text-zinc-400 dark:bg-zinc-800/80 dark:border-zinc-700',
  },
};

export function EvaluationCard({
  item,
  evaluation,
  version,
  classDef,
  stance,
  onSendToCompare,
}: EvaluationCardProps) {
  const artDef = version.innerArts.find((a) => a.id === item.artId);
  const artTerm = getInnerArtTerm(item.artId, artDef?.nameVi, artDef?.nameZh);
  const tierStyle = TIER_STYLES[evaluation.tier];

  return (
    <section
      aria-label="Kết quả phân tích Nội Công"
      className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-[#202124]"
    >
      {/* Header Row: Art Identity + Tier + Quick Compare Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100"
              title={artTerm.zh}
            >
              {artTerm.vi}
            </h2>
            <span className="text-xs text-zinc-400">({artTerm.zh})</span>
            {item.hasLingyun && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-600/50 dark:bg-amber-950/40 dark:text-amber-300">
                <Sparkles className="h-3 w-3" />
                Linh Vận
              </span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <ElementBadges elements={item.elements} compact />
            <span className="text-xs text-zinc-400">·</span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {classDef.nameVi} ({stance.nameVi})
            </span>
          </div>
        </div>

        {/* Tier Badge + Compare Buttons */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() => onSendToCompare('A')}
              title="Đưa viên đang nhập vào vị trí A để so sánh 1-1"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ArrowLeftRight className="h-3 w-3" />
              Gửi A
            </button>
            <button
              type="button"
              onClick={() => onSendToCompare('B')}
              title="Đưa viên đang nhập vào vị trí B để so sánh 1-1"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              Gửi B
            </button>
          </div>
          <div
            className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${tierStyle.badge}`}
          >
            <span className="font-mono-num text-xl leading-none font-bold">{evaluation.tier}</span>
            <span className="text-[11px] font-semibold">{tierStyle.labelVi}</span>
          </div>
        </div>
      </div>

      {/* 3 Core KPI Tiles */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-zinc-200/80 bg-[#F8FAFC] p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Số dòng chuẩn tương đương
          </div>
          <div className="font-mono-num mt-1 text-xl font-bold text-zinc-900 sm:text-2xl dark:text-zinc-100">
            {evaluation.equivalentLines.toFixed(2)}
            <span className="ml-1 text-xs font-normal text-zinc-500">dòng</span>
          </div>
          <div className="font-mono-num mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            4 dòng: {evaluation.substatLinesOnly.toFixed(2)}
            {evaluation.lingyunLines > 0 ? ` · LV: +${evaluation.lingyunLines.toFixed(2)}` : ''}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-[#F8FAFC] p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Điểm chất lượng
          </div>
          <div className="font-mono-num mt-1 text-xl font-bold text-zinc-900 sm:text-2xl dark:text-zinc-100">
            {evaluation.score.toFixed(1)}
            <span className="ml-0.5 text-xs font-normal text-zinc-500">/100</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-zinc-900 transition-all duration-300 dark:bg-zinc-100"
              style={{ width: `${Math.min(100, evaluation.score)}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/80 bg-[#F8FAFC] p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            Tăng hiệu quả ước tính
          </div>
          <div className="font-mono-num mt-1 text-xl font-bold text-emerald-700 sm:text-2xl dark:text-emerald-400">
            +{evaluation.estimatedGainPercent.toFixed(2)}%
          </div>
          <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Gồm dòng phụ & đặc tính
          </div>
        </div>
      </div>

      {/* Dynamic Alerts / Cap Warnings */}
      {evaluation.warnings.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {evaluation.warnings.map((w, idx) => (
            <div
              key={`${w.type}_${idx}`}
              className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
                w.severity === 'warning'
                  ? 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200'
                  : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200'
              }`}
            >
              {w.severity === 'warning' ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>{w.messageVi}</span>
            </div>
          ))}
        </div>
      )}

      {/* Breakdown Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
              <th className="py-2 pr-2">Thuộc tính</th>
              <th className="py-2 px-2 text-right">Giá trị</th>
              <th className="py-2 px-2 text-right">% Max</th>
              <th className="py-2 px-2 text-right">Trọng số</th>
              <th className="py-2 px-2 text-right">Dòng chuẩn</th>
              <th className="py-2 pl-2 text-right">Đánh giá</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {evaluation.breakdown.map((row, idx) => {
              const statTerm = getStatTerm(row.key, classDef.damageType);
              const meta = STATUS_META[row.status];
              return (
                <tr key={idx} className="align-middle">
                  <td className="py-2.5 pr-2">
                    <div className="font-medium text-zinc-900 dark:text-zinc-100" title={statTerm.zh}>
                      {statTerm.vi}
                    </div>
                    {row.noteVi && (
                      <div className="text-[11px] text-amber-700 dark:text-amber-400">{row.noteVi}</div>
                    )}
                  </td>
                  <td className="font-mono-num py-2.5 px-2 text-right font-medium text-zinc-800 dark:text-zinc-200">
                    {row.value}
                    <span className="text-zinc-400">/{row.maxValue}</span>
                  </td>
                  <td className="font-mono-num py-2.5 px-2 text-right text-zinc-600 dark:text-zinc-400">
                    {row.rollPercent.toFixed(0)}%
                  </td>
                  <td className="font-mono-num py-2.5 px-2 text-right text-zinc-600 dark:text-zinc-400">
                    ×{row.effectiveWeight.toFixed(2)}
                  </td>
                  <td className="font-mono-num py-2.5 px-2 text-right font-semibold text-zinc-900 dark:text-zinc-100">
                    +{row.equivalentLines.toFixed(2)}
                  </td>
                  <td className="py-2.5 pl-2 text-right">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.cls}`}
                    >
                      {meta.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Concise Summary Explanation */}
      <p className="mt-3 rounded-xl border border-zinc-100 bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-300">
        {evaluation.summaryVi}
      </p>
    </section>
  );
}
