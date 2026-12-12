import { Sparkles, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import { compareInnerArts, type ScoringContext } from '../engine/scoring';
import type { InnerArtItem } from '../types/innerArt';
import { TIER_STYLES } from '../utils/theme';
import { ElementBadges } from './ElementPills';

interface CompareTabProps {
  draft: InnerArtItem;
  inventory: InnerArtItem[];
  slotAId: string;
  slotBId: string;
  ctx: ScoringContext;
  onChangeSlotA: (id: string) => void;
  onChangeSlotB: (id: string) => void;
}

export function CompareTab({
  draft,
  inventory,
  slotAId,
  slotBId,
  ctx,
  onChangeSlotA,
  onChangeSlotB,
}: CompareTabProps) {
  const options = useMemo(() => {
    const draftOption = {
      id: '__draft__',
      label: `[Đang nhập] ${getInnerArtTerm(draft.artId).vi}${draft.hasLingyun ? ' · Linh Vận' : ''}`,
      item: draft,
    };
    const invOptions = inventory.map((it) => ({
      id: it.uid,
      label: `${getInnerArtTerm(it.artId).vi}${it.hasLingyun ? ' · LV' : ''}${it.note ? ` (${it.note})` : ''}`,
      item: it,
    }));
    return [draftOption, ...invOptions];
  }, [draft, inventory]);

  const itemA = options.find((o) => o.id === slotAId)?.item ?? options[0]?.item;
  const itemB = options.find((o) => o.id === slotBId)?.item ?? options[1]?.item ?? options[0]?.item;

  const result = useMemo(() => {
    if (!itemA || !itemB) return null;
    return compareInnerArts(itemA, itemB, ctx);
  }, [itemA, itemB, ctx]);

  if (!itemA || !itemB || !result) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 py-8 text-center text-xs text-zinc-500">
        Cần ít nhất 2 viên Nội Công để so sánh 1-1.
      </div>
    );
  }

  const sides = [
    { key: 'A' as const, item: itemA, ev: result.evalA, selectedId: slotAId, onSelect: onChangeSlotA },
    { key: 'B' as const, item: itemB, ev: result.evalB, selectedId: slotBId, onSelect: onChangeSlotB },
  ];

  return (
    <div className="space-y-3">
      {/* Verdict Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-200">
        <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
        <div>
          <div className="font-semibold">{result.verdictVi}</div>
          <div className="font-mono-num mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Chênh lệch A − B: Điểm {result.scoreDelta >= 0 ? '+' : ''}
            {result.scoreDelta.toFixed(1)} · Dòng chuẩn {result.linesDelta >= 0 ? '+' : ''}
            {result.linesDelta.toFixed(2)} · Hiệu quả {result.gainPercentDelta >= 0 ? '+' : ''}
            {result.gainPercentDelta.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Side-by-Side Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {sides.map(({ key, item, ev, selectedId, onSelect }) => {
          const isWinner = result.winner === key;
          const artTerm = getInnerArtTerm(item.artId);
          const tierStyle = TIER_STYLES[ev.tier];

          return (
            <div
              key={key}
              className={`rounded-xl border p-3.5 transition ${
                isWinner
                  ? 'border-emerald-300 bg-emerald-50/30 dark:border-emerald-700/60 dark:bg-emerald-950/15'
                  : 'border-zinc-200/80 bg-[#F8FAFC]/70 dark:border-zinc-800 dark:bg-zinc-900/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Viên {key}
                  {isWinner && (
                    <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      Hiệu quả cao hơn
                    </span>
                  )}
                </span>
                <span
                  className={`font-mono-num rounded-md border px-2 py-0.5 text-xs font-bold ${tierStyle.badge}`}
                >
                  Tier {ev.tier}
                </span>
              </div>

              <select
                aria-label={`Chọn viên Nội Công ${key}`}
                value={selectedId}
                onChange={(e) => onSelect(e.target.value)}
                className="mt-2 min-h-[42px] w-full rounded-xl border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100" title={artTerm.zh}>
                    {artTerm.vi}
                  </span>
                  {item.hasLingyun && <Sparkles className="h-3.5 w-3.5 text-amber-500" />}
                </div>
                <ElementBadges elements={item.elements} compact />
              </div>

              {/* Metrics */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-zinc-200/70 bg-white p-2 text-center dark:border-zinc-800 dark:bg-zinc-900/70">
                <div>
                  <div className="text-[10px] text-zinc-400">Điểm</div>
                  <div className="font-mono-num text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {ev.score.toFixed(1)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">Dòng chuẩn</div>
                  <div className="font-mono-num text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {ev.equivalentLines.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-zinc-400">Tăng thực tế</div>
                  <div className="font-mono-num text-sm font-bold text-emerald-700 dark:text-emerald-400">
                    +{ev.estimatedGainPercent.toFixed(2)}%
                  </div>
                </div>
              </div>

              {/* Substats breakdown */}
              <ul className="mt-2.5 space-y-1 text-xs">
                {ev.breakdown.map((b, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-2">
                    <span className="truncate text-zinc-600 dark:text-zinc-400">
                      {getStatTerm(b.key, ctx.classDef.damageType).vi}
                    </span>
                    <span className="font-mono-num shrink-0 font-medium text-zinc-800 dark:text-zinc-200">
                      +{b.value}{' '}
                      <span className="text-[11px] text-zinc-400">({b.equivalentLines.toFixed(2)}d)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
