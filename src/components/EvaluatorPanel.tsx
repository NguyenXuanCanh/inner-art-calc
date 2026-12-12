import { Camera, RotateCcw, Save, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ELEMENT_TERMS, getInnerArtTerm, getStatTerm } from '../data/i18n/vi_vng';
import { ALL_ELEMENTS } from '../engine/solver';
import type {
  ClassDefinition,
  ElementCounts,
  ElementType,
  InnerArtItem,
  SubstatKey,
  VersionDataset,
} from '../types/innerArt';
import { ELEMENT_STYLES } from '../utils/theme';
import { ElementPicker } from './ElementPills';

const ORDERED_SUBSTAT_KEYS: SubstatKey[] = [
  'mainStat',
  'attack',
  'minMaxAttack',
  'bossRestraint',
  'breakDefense',
  'crit',
  'hit',
  'elementAttack',
  'schoolElement',
  'agility',
  'schoolRestraint',
  'breakShield',
  'vitality',
  'endurance',
  'defense',
  'airShield',
  'maxHp',
  'schoolDefense',
];

interface EvaluatorPanelProps {
  version: VersionDataset;
  classDef: ClassDefinition;
  draft: InnerArtItem;
  isEditingSaved: boolean;
  onChange: (next: InnerArtItem) => void;
  onSaveToInventory: () => void;
  onReset: () => void;
  onOpenOcr: () => void;
}

export function EvaluatorPanel({
  version,
  classDef,
  draft,
  isEditingSaved,
  onChange,
  onSaveToInventory,
  onReset,
  onOpenOcr,
}: EvaluatorPanelProps) {
  const [elementFilter, setElementFilter] = useState<ElementType | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredArts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return version.innerArts.filter((art) => {
      if (elementFilter !== 'all' && art.primaryElement !== elementFilter) return false;
      if (!q) return true;
      const term = getInnerArtTerm(art.id, art.nameVi, art.nameZh);
      return (
        term.vi.toLowerCase().includes(q) ||
        term.zh.toLowerCase().includes(q) ||
        art.traitDescVi.toLowerCase().includes(q)
      );
    });
  }, [version.innerArts, elementFilter, searchTerm]);

  const selectedArt =
    version.innerArts.find((a) => a.id === draft.artId) ?? version.innerArts[0];
  const selectedArtTerm = selectedArt
    ? getInnerArtTerm(selectedArt.id, selectedArt.nameVi, selectedArt.nameZh)
    : getInnerArtTerm(draft.artId);

  const handleSelectArt = (artId: string) => {
    const art = version.innerArts.find((a) => a.id === artId);
    const defaultEls: ElementCounts = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
    if (art) {
      for (const el of ALL_ELEMENTS) {
        defaultEls[el] = art.defaultElements[el] ?? 0;
      }
    }
    onChange({
      ...draft,
      artId,
      elements: art ? defaultEls : draft.elements,
      versionId: version.id,
    });
  };

  const handleSubstatKeyChange = (index: number, newKey: SubstatKey) => {
    const range = version.statRanges[newKey];
    const defaultVal =
      range.unit === 'percent'
        ? Math.round(((range.min + range.max) / 2) * 10) / 10
        : Math.round(range.max * 0.85);
    const nextSubs = [...draft.substats] as InnerArtItem['substats'];
    nextSubs[index] = { key: newKey, value: defaultVal };
    onChange({ ...draft, substats: nextSubs });
  };

  const handleSubstatValueChange = (index: number, val: number) => {
    const nextSubs = [...draft.substats] as InnerArtItem['substats'];
    nextSubs[index] = { ...nextSubs[index], value: val };
    onChange({ ...draft, substats: nextSubs });
  };

  const totalElPoints = ALL_ELEMENTS.reduce((s, el) => s + (draft.elements[el] || 0), 0);

  return (
    <section
      aria-label="Nhập liệu Nội Công"
      className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-[#202124]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {isEditingSaved ? 'Chỉnh sửa viên Nội Công' : 'Chấm điểm Nội Công đơn lẻ'}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Bể Nội Công bản {version.version} ({version.innerArts.length} viên) · Dải Min–Max tự đồng bộ
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            id="open-ocr-import-btn"
            type="button"
            onClick={onOpenOcr}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-900 bg-zinc-900 px-3 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Nhập từ Ảnh chụp màn hình</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Đặt lại giá trị mặc định"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-zinc-200 px-2.5 text-xs font-medium text-zinc-600 transition hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Đặt lại</span>
          </button>
        </div>
      </div>

      {/* Step 1: Select Inner Art */}
      <div className="mt-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="inner-art-select" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Tên Nội Công
          </label>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setElementFilter('all')}
              className={`min-h-[30px] rounded-lg px-2 text-[11px] font-medium transition ${
                elementFilter === 'all'
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              Tất cả
            </button>
            {ALL_ELEMENTS.map((el) => (
              <button
                key={el}
                type="button"
                onClick={() => setElementFilter(el)}
                className={`min-h-[30px] rounded-lg border px-2 text-[11px] font-medium transition ${
                  elementFilter === el
                    ? ELEMENT_STYLES[el].badge
                    : 'border-transparent bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400'
                }`}
              >
                {ELEMENT_TERMS[el].vi}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên Việt / Trung..."
              className="min-h-[44px] w-full rounded-xl border border-zinc-200 bg-[#F8FAFC] pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-100"
            />
          </div>
          <div className="sm:col-span-7">
            <select
              id="inner-art-select"
              value={draft.artId}
              onChange={(e) => handleSelectArt(e.target.value)}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-zinc-200 bg-white px-3 text-sm font-semibold text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {filteredArts.map((art) => {
                const term = getInnerArtTerm(art.id, art.nameVi, art.nameZh);
                return (
                  <option key={art.id} value={art.id}>
                    {term.vi} ({term.zh}) · {ELEMENT_TERMS[art.primaryElement].vi}
                    {art.rarity === 'rare' ? ' ★ Hiếm' : ''}
                  </option>
                );
              })}
              {!filteredArts.some((a) => a.id === draft.artId) && (
                <option value={draft.artId}>
                  {selectedArtTerm.vi} ({selectedArtTerm.zh})
                </option>
              )}
            </select>
          </div>
        </div>

        {selectedArt && (
          <div className="rounded-xl border border-zinc-100 bg-[#F8FAFC] px-3 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200" title={selectedArtTerm.zh}>
              {selectedArtTerm.vi}
            </span>
            <span className="mx-1.5 text-zinc-400">({selectedArtTerm.zh})</span>
            <span>— {selectedArt.traitDescVi}</span>
          </div>
        )}
      </div>

      {/* Step 2: 5-point Chu Thiên Elements */}
      <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <ElementPicker
          elements={draft.elements}
          primaryElement={selectedArt?.primaryElement ?? 'metal'}
          onChange={(elements) => onChange({ ...draft, elements })}
        />
      </div>

      {/* Step 3: 4 Substats with visual % Max sliders */}
      <div className="mt-5 space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            4 Dòng phụ cơ bản (Tỷ lệ % so với Max bản {version.version})
          </span>
          <span className="text-[11px] text-zinc-400">Chạm kéo hoặc nhập số</span>
        </div>

        {draft.substats.map((sub, idx) => {
          const range = version.statRanges[sub.key] ?? { min: 0, max: 100, unit: 'flat' };
          const step = range.unit === 'percent' ? 0.1 : 1;
          const pct = range.max > 0 ? Math.round((sub.value / range.max) * 100) : 0;
          const statTerm = getStatTerm(sub.key, classDef.damageType);

          return (
            <div
              key={idx}
              className="rounded-xl border border-zinc-200/80 bg-[#F8FAFC]/80 p-3 dark:border-zinc-800 dark:bg-zinc-900/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-zinc-200/80 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {idx + 1}
                  </span>
                  <select
                    aria-label={`Loại dòng phụ ${idx + 1}`}
                    value={sub.key}
                    onChange={(e) => handleSubstatKeyChange(idx, e.target.value as SubstatKey)}
                    title={`${statTerm.vi} (${statTerm.zh})`}
                    className="min-h-[40px] min-w-0 flex-1 cursor-pointer rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-900 focus:border-zinc-900 focus:outline-none sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    {ORDERED_SUBSTAT_KEYS.map((k) => {
                      const t = getStatTerm(k, classDef.damageType);
                      return (
                        <option key={k} value={k}>
                          {t.vi} ({t.zh})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Numeric Input + Quick Max */}
                <div className="flex items-center gap-1.5">
                  <input
                    aria-label={`Giá trị dòng phụ ${idx + 1}`}
                    type="number"
                    min={0}
                    max={Math.round(range.max * 1.3 * 10) / 10}
                    step={step}
                    inputMode="decimal"
                    value={sub.value}
                    onChange={(e) => handleSubstatValueChange(idx, Number(e.target.value) || 0)}
                    className="font-mono-num min-h-[40px] w-20 rounded-lg border border-zinc-200 bg-white px-2 text-right text-sm font-semibold text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <span className="font-mono-num text-[11px] text-zinc-400">
                    /{range.max}
                    {range.unit === 'percent' ? '%' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSubstatValueChange(idx, range.max)}
                    title={`Điền giá trị tối đa (${range.max})`}
                    className="min-h-[36px] rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-600 transition hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    Max
                  </button>
                </div>
              </div>

              {/* Slider + % Max Bar */}
              <div className="mt-2.5 flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={range.max}
                  step={step}
                  value={Math.min(sub.value, range.max)}
                  onChange={(e) => handleSubstatValueChange(idx, Number(e.target.value))}
                  aria-label={`Thanh kéo dòng ${idx + 1}`}
                  className="nshm-slider flex-1"
                />
                <span
                  className={`font-mono-num w-14 text-right text-xs font-semibold ${
                    pct >= 90
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : pct >= 75
                        ? 'text-zinc-700 dark:text-zinc-300'
                        : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  {pct}% Max
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Step 4: Dòng 5 Linh Vận Toggle + Note + Save */}
      <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <button
          id="lingyun-toggle"
          type="button"
          role="switch"
          aria-checked={draft.hasLingyun}
          onClick={() => onChange({ ...draft, hasLingyun: !draft.hasLingyun })}
          className={`flex min-h-[52px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
            draft.hasLingyun
              ? 'border-amber-300 bg-amber-50/70 dark:border-amber-600/50 dark:bg-amber-950/30'
              : 'border-zinc-200 bg-[#F8FAFC] hover:border-zinc-300 dark:border-zinc-700/80 dark:bg-zinc-900/50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Sparkles
              className={`h-4 w-4 ${
                draft.hasLingyun ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-400'
              }`}
            />
            <div>
              <div className="text-xs font-semibold text-zinc-900 sm:text-sm dark:text-zinc-100">
                Dòng 5 Linh Vận <span className="font-normal text-zinc-500">(灵韵)</span>
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {selectedArt
                  ? `Cộng thêm ước tính +${selectedArt.lingyunGain.toFixed(1)}% hiệu quả đặc tính`
                  : 'Cường hóa đặc tính Nội Công cấp 25'}
              </div>
            </div>
          </div>

          <span
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
              draft.hasLingyun ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                draft.hasLingyun ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
        </button>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={draft.note ?? ''}
            onChange={(e) => onChange({ ...draft, note: e.target.value })}
            placeholder="Ghi chú nhanh (VD: Đang đeo slot 1, phôi chờ đổi...)"
            className="min-h-[44px] flex-1 rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900/60 dark:text-zinc-100"
          />
          <button
            id="save-inner-art-btn"
            type="button"
            disabled={totalElPoints !== 5}
            onClick={onSaveToInventory}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-5 text-sm font-semibold text-white transition hover:bg-zinc-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Save className="h-4 w-4" />
            {isEditingSaved ? 'Cập nhật Kho' : 'Lưu vào Kho'}
          </button>
        </div>
        {totalElPoints !== 5 && (
          <p className="text-[11px] text-amber-600 dark:text-amber-400">
            Cần chọn đủ đúng 5 điểm nguyên tố Chu Thiên trước khi lưu vào Kho.
          </p>
        )}
      </div>
    </section>
  );
}
