import { ELEMENT_TERMS } from '../data/i18n/vi_vng';
import { ALL_ELEMENTS } from '../engine/solver';
import type { ElementCounts, ElementType } from '../types/innerArt';
import { ELEMENT_STYLES } from '../utils/theme';

interface ElementBadgesProps {
  elements: ElementCounts;
  compact?: boolean;
}

export function ElementBadges({ elements, compact = false }: ElementBadgesProps) {
  const active = ALL_ELEMENTS.filter((el) => (elements[el] || 0) > 0).sort(
    (a, b) => (elements[b] || 0) - (elements[a] || 0)
  );

  return (
    <div className="flex flex-wrap items-center gap-1">
      {active.map((el) => {
        const count = elements[el];
        const term = ELEMENT_TERMS[el];
        const style = ELEMENT_STYLES[el];
        return (
          <span
            key={el}
            title={`${term.vi} (${term.zh}): ${count} điểm nguyên tố`}
            className={`inline-flex items-center gap-1 rounded-md border font-medium ${style.badge} ${
              compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
            <span>
              {count} {term.vi}
            </span>
          </span>
        );
      })}
    </div>
  );
}

interface ElementPickerProps {
  elements: ElementCounts;
  primaryElement: ElementType;
  onChange: (next: ElementCounts) => void;
}

export function ElementPicker({ elements, primaryElement, onChange }: ElementPickerProps) {
  const total = ALL_ELEMENTS.reduce((s, el) => s + (elements[el] || 0), 0);

  const adjust = (el: ElementType, delta: number) => {
    const cur = elements[el] || 0;
    const nextVal = cur + delta;
    if (nextVal < 0 || nextVal > 5) return;
    if (delta > 0 && total >= 5) return;
    onChange({ ...elements, [el]: nextVal });
  };

  const applyPreset = (pattern: '4+1' | '3+1+1', secondary: ElementType, tertiary?: ElementType) => {
    const next: ElementCounts = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
    if (pattern === '4+1') {
      next[primaryElement] = 4;
      next[secondary] = (next[secondary] || 0) + 1;
    } else {
      next[primaryElement] = 3;
      next[secondary] = (next[secondary] || 0) + 1;
      if (tertiary) {
        next[tertiary] = (next[tertiary] || 0) + 1;
      }
    }
    onChange(next);
  };

  const otherElements = ALL_ELEMENTS.filter((e) => e !== primaryElement);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
          Nguyên tố Chu Thiên (5 điểm)
        </span>
        <span
          className={`font-mono-num text-xs font-medium ${
            total === 5
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-amber-600 dark:text-amber-400'
          }`}
        >
          {total}/5 điểm
        </span>
      </div>

      {/* Quick 4+1 & 3+1+1 presets */}
      <div className="flex flex-wrap gap-1.5">
        {otherElements.slice(0, 3).map((sec) => (
          <button
            key={`41_${sec}`}
            type="button"
            onClick={() => applyPreset('4+1', sec)}
            className="min-h-[34px] rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            4 {ELEMENT_TERMS[primaryElement].vi} · 1 {ELEMENT_TERMS[sec].vi}
          </button>
        ))}
        <button
          type="button"
          onClick={() => applyPreset('3+1+1', otherElements[0], otherElements[1])}
          className="min-h-[34px] rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 transition hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700/80 dark:bg-zinc-800/70 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          3 {ELEMENT_TERMS[primaryElement].vi} · 1 {ELEMENT_TERMS[otherElements[0]].vi} · 1{' '}
          {ELEMENT_TERMS[otherElements[1]].vi}
        </button>
      </div>

      {/* Fine-grained 5-element touch steppers */}
      <div className="grid grid-cols-5 gap-1.5">
        {ALL_ELEMENTS.map((el) => {
          const val = elements[el] || 0;
          const style = ELEMENT_STYLES[el];
          const term = ELEMENT_TERMS[el];
          return (
            <div
              key={el}
              title={`${term.vi} (${term.zh})`}
              className={`flex flex-col items-center rounded-xl border p-1.5 transition ${
                val > 0
                  ? style.badge
                  : 'border-zinc-200 bg-white text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                {term.vi}
              </div>
              <div className="mt-1 flex w-full items-center justify-between gap-0.5">
                <button
                  type="button"
                  aria-label={`Giảm ${term.vi}`}
                  onClick={() => adjust(el, -1)}
                  disabled={val <= 0}
                  className="flex h-8 w-7 items-center justify-center rounded-md text-sm font-semibold transition hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10"
                >
                  −
                </button>
                <span className="font-mono-num text-sm font-semibold">{val}</span>
                <button
                  type="button"
                  aria-label={`Tăng ${term.vi}`}
                  onClick={() => adjust(el, 1)}
                  disabled={total >= 5}
                  className="flex h-8 w-7 items-center justify-center rounded-md text-sm font-semibold transition hover:bg-black/5 disabled:opacity-30 dark:hover:bg-white/10"
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
