import type { ElementType, TierGrade } from '../types/innerArt';

export interface ElementStyle {
  badge: string;
  dot: string;
  ring: string;
  bar: string;
  text: string;
}

/**
 * Bảng màu nhấn tiết chế cho 5 Nguyên tố Chu Thiên (Kim / Mộc / Thủy / Hỏa / Thổ)
 * Tôn trọng bảng màu trung tính kiểu Linear / Notion / Vercel.
 */
export const ELEMENT_STYLES: Record<ElementType, ElementStyle> = {
  metal: {
    badge:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/50',
    dot: 'bg-amber-500 dark:bg-amber-400',
    ring: 'ring-amber-400/50',
    bar: 'bg-amber-500/85 dark:bg-amber-400/85',
    text: 'text-amber-700 dark:text-amber-300',
  },
  wood: {
    badge:
      'bg-emerald-50 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/50',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    ring: 'ring-emerald-400/50',
    bar: 'bg-emerald-500/85 dark:bg-emerald-400/85',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  water: {
    badge:
      'bg-sky-50 text-sky-800 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/50',
    dot: 'bg-sky-500 dark:bg-sky-400',
    ring: 'ring-sky-400/50',
    bar: 'bg-sky-500/85 dark:bg-sky-400/85',
    text: 'text-sky-700 dark:text-sky-300',
  },
  fire: {
    badge:
      'bg-rose-50 text-rose-800 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/50',
    dot: 'bg-rose-500 dark:bg-rose-400',
    ring: 'ring-rose-400/50',
    bar: 'bg-rose-500/85 dark:bg-rose-400/85',
    text: 'text-rose-700 dark:text-rose-300',
  },
  earth: {
    badge:
      'bg-orange-50 text-orange-900 border-orange-200/80 dark:bg-orange-950/40 dark:text-orange-300 dark:border-orange-800/50',
    dot: 'bg-amber-700 dark:bg-orange-400',
    ring: 'ring-orange-400/50',
    bar: 'bg-amber-700/85 dark:bg-orange-400/85',
    text: 'text-orange-800 dark:text-orange-300',
  },
};

export const TIER_STYLES: Record<TierGrade, { badge: string; text: string; labelVi: string }> = {
  S: {
    badge:
      'bg-amber-100/90 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40',
    text: 'text-amber-700 dark:text-amber-300',
    labelVi: 'Cực Phẩm',
  },
  A: {
    badge:
      'bg-emerald-100/80 text-emerald-900 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    labelVi: 'Tốt · Nên Dùng',
  },
  B: {
    badge:
      'bg-sky-100/80 text-sky-900 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40',
    text: 'text-sky-700 dark:text-sky-300',
    labelVi: 'Dùng Tạm',
  },
  C: {
    badge:
      'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    text: 'text-zinc-600 dark:text-zinc-400',
    labelVi: 'Phôi / Lệch',
  },
};
