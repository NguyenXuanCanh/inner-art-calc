import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ELEMENT_TERMS, getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import type { ScoringContext } from '../engine/scoring';
import { ALL_ELEMENTS, ZHOUTIAN_PRESETS, solveOptimalLoadout } from '../engine/solver';
import type { ElementType, InnerArtItem, ZhouTianTarget } from '../types/innerArt';
import { ELEMENT_STYLES, TIER_STYLES } from '../utils/theme';
import { ElementBadges } from './ElementPills';

interface AutoLoadoutTabProps {
  items: InnerArtItem[];
  ctx: ScoringContext;
}

export function AutoLoadoutTab({ items, ctx }: AutoLoadoutTabProps) {
  const defaultPair = ctx.stance.preferredZhouTian[ctx.mode];
  const defaultPreset =
    ZHOUTIAN_PRESETS.find(
      (p) =>
        (p.primary === defaultPair[0] && p.secondary === defaultPair[1]) ||
        (p.primary === defaultPair[1] && p.secondary === defaultPair[0])
    ) ?? ZHOUTIAN_PRESETS[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [customPrimary, setCustomPrimary] = useState<ElementType>(defaultPair[0]);
  const [customSecondary, setCustomSecondary] = useState<ElementType>(defaultPair[1]);

  const activeTarget: ZhouTianTarget = useMemo(() => {
    if (selectedPresetId === 'custom') {
      const sec = customSecondary === customPrimary ? ALL_ELEMENTS.find((e) => e !== customPrimary)! : customSecondary;
      return {
        id: 'custom',
        labelVi: `3 ${ELEMENT_TERMS[customPrimary].vi} · 3 ${ELEMENT_TERMS[sec].vi}`,
        primary: customPrimary,
        secondary: sec,
        requiredPrimary: 12,
        requiredSecondary: 12,
      };
    }
    return ZHOUTIAN_PRESETS.find((p) => p.id === selectedPresetId) ?? ZHOUTIAN_PRESETS[0];
  }, [selectedPresetId, customPrimary, customSecondary]);

  const solution = useMemo(
    () => solveOptimalLoadout(items, activeTarget, ctx, 6),
    [items, activeTarget, ctx]
  );

  return (
    <div className="space-y-4">
      {/* Target Chu Thiên 3-3 Picker */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Mục tiêu kích hoạt Chu Thiên 3-3 (tối thiểu 12 + 12 điểm)
          </span>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Gợi ý cho {ctx.classDef.nameVi}: <strong>3 {ELEMENT_TERMS[defaultPair[0]].vi} · 3 {ELEMENT_TERMS[defaultPair[1]].vi}</strong>
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ZHOUTIAN_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedPresetId(preset.id)}
              className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium transition ${
                selectedPresetId === preset.id
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {preset.labelVi}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedPresetId('custom')}
            className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium transition ${
              selectedPresetId === 'custom'
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            Tùy chọn...
          </button>
        </div>

        {selectedPresetId === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-[#F8FAFC] p-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
            <span className="text-xs text-zinc-500">Nguyên tố 1 (12đ):</span>
            <select
              value={customPrimary}
              onChange={(e) => setCustomPrimary(e.target.value as ElementType)}
              className="min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
            >
              {ALL_ELEMENTS.map((el) => (
                <option key={el} value={el}>
                  3 {ELEMENT_TERMS[el].vi} ({ELEMENT_TERMS[el].zh})
                </option>
              ))}
            </select>
            <span className="text-xs text-zinc-500">Nguyên tố 2 (12đ):</span>
            <select
              value={customSecondary}
              onChange={(e) => setCustomSecondary(e.target.value as ElementType)}
              className="min-h-[38px] rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-semibold dark:border-zinc-700 dark:bg-zinc-900"
            >
              {ALL_ELEMENTS.filter((e) => e !== customPrimary).map((el) => (
                <option key={el} value={el}>
                  3 {ELEMENT_TERMS[el].vi} ({ELEMENT_TERMS[el].zh})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Solution Summary */}
      {!solution ? (
        <div className="rounded-xl border border-dashed border-zinc-300 py-8 text-center text-xs text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          Chưa có Nội Công trong Kho để ghép bộ. Hãy lưu ít nhất 6 viên khác tên vào Kho.
        </div>
      ) : (
        <>
          {/* Status Banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
              solution.meetsTarget
                ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {solution.meetsTarget ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              {solution.meetsTarget ? (
                <span>
                  Đã tìm thấy bộ {solution.items.length} viên tối ưu đạt chuẩn{' '}
                  <strong>{activeTarget.labelVi}</strong>!
                </span>
              ) : (
                <span>
                  Kho hiện chưa đủ nguyên tố để đạt trọn <strong>{activeTarget.labelVi}</strong> — hiển thị tổ hợp gần đạt nhất.
                </span>
              )}
            </div>
            <div className="font-mono-num flex items-center gap-3 font-semibold">
              <span>TB: {solution.averageScore.toFixed(1)}đ</span>
              <span>{solution.totalEquivalentLines.toFixed(2)} dòng</span>
              <span>+{solution.totalEstimatedGainPercent.toFixed(1)}%</span>
            </div>
          </div>

          {/* 5-Element Progress Summary */}
          <div className="grid grid-cols-5 gap-2">
            {ALL_ELEMENTS.map((el) => {
              const pts = solution.elementTotals[el];
              const isTarget = el === activeTarget.primary || el === activeTarget.secondary;
              const level = pts >= 12 ? 3 : pts >= 8 ? 2 : pts >= 4 ? 1 : 0;
              const style = ELEMENT_STYLES[el];
              return (
                <div
                  key={el}
                  className={`rounded-xl border p-2 text-center ${
                    isTarget
                      ? style.badge
                      : 'border-zinc-200/80 bg-[#F8FAFC] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400'
                  }`}
                >
                  <div className="text-[11px] font-semibold">
                    {ELEMENT_TERMS[el].vi}
                    {level > 0 && <span className="ml-1 font-mono-num">C{level}</span>}
                  </div>
                  <div className="font-mono-num mt-0.5 text-sm font-bold">
                    {pts}
                    {isTarget && <span className="text-[10px] font-normal opacity-75">/12</span>}
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                    <div
                      className={`h-full rounded-full ${style.bar}`}
                      style={{ width: `${Math.min(100, (pts / 12) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Optimal 6-Slot Cards */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {solution.items.map((item, idx) => {
              const ev = solution.evaluations[idx];
              const artTerm = getInnerArtTerm(item.artId);
              const tierStyle = TIER_STYLES[ev.tier];
              return (
                <div
                  key={item.uid}
                  className="rounded-xl border border-zinc-200/80 bg-[#F8FAFC]/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-[11px] font-semibold text-zinc-400">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100" title={artTerm.zh}>
                        {artTerm.vi}
                      </span>
                      {item.hasLingyun && (
                        <Sparkles className="h-3 w-3 text-amber-500" aria-label="Linh Vận" />
                      )}
                    </div>
                    <span
                      className={`font-mono-num rounded border px-1.5 py-0.5 text-[11px] font-bold ${tierStyle.badge}`}
                    >
                      {ev.tier} · {ev.score.toFixed(0)}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <ElementBadges elements={item.elements} compact />
                    <span className="font-mono-num text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {ev.equivalentLines.toFixed(2)} dòng
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    {item.substats.map((s, sIdx) => (
                      <span key={sIdx}>
                        {getStatTerm(s.key, ctx.classDef.damageType).shortVi} +{s.value}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
