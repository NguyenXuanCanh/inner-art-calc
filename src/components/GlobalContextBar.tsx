import { Moon, ShieldAlert, SlidersHorizontal, Sun, Swords, Target, X } from 'lucide-react';
import { CLASS_ROSTER } from '../data/classes';
import { VERSION_DATASETS, isVersionAtLeast } from '../data/versions';
import type {
  CharacterBenchmarks,
  ClassDefinition,
  GameMode,
  StanceDefinition,
  VersionDataset,
} from '../types/innerArt';

interface GlobalContextBarProps {
  version: VersionDataset;
  classDef: ClassDefinition;
  stance: StanceDefinition;
  mode: GameMode;
  showUpcomingClasses: boolean;
  benchmarks: CharacterBenchmarks;
  theme: 'light' | 'dark';
  onVersionChange: (versionId: string) => void;
  onClassChange: (classId: string) => void;
  onStanceChange: (stanceId: string) => void;
  onModeChange: (mode: GameMode) => void;
  onToggleUpcoming: (show: boolean) => void;
  onBenchmarksChange: (next: CharacterBenchmarks) => void;
  onToggleTheme: () => void;
}

export function GlobalContextBar({
  version,
  classDef,
  stance,
  mode,
  showUpcomingClasses,
  benchmarks,
  theme,
  onVersionChange,
  onClassChange,
  onStanceChange,
  onModeChange,
  onToggleUpcoming,
  onBenchmarksChange,
  onToggleTheme,
}: GlobalContextBarProps) {
  const visibleClasses = CLASS_ROSTER.filter(
    (c) => showUpcomingClasses || version.unlockedClasses.includes(c.id)
  );

  const primaryBoss = version.bossPresets[0];
  const hitCap = version.recommendedBenchmarks.hitCap;
  const breakTarget = version.recommendedBenchmarks.breakDefenseTarget;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/90 bg-white/90 backdrop-blur-md dark:border-zinc-800 dark:bg-[#18181B]/90">
      <div className="mx-auto max-w-[1440px] px-4 py-3 sm:px-6">
        {/* Top Row: Brand + Version Selector + Mode + Dark Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-900 text-xs font-bold tracking-tight text-white dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-900">
              NC
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-zinc-900 sm:text-base dark:text-zinc-100">
                Nội Công Calc · Nghịch Thủy Hàn
              </h1>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Đa phiên bản VNG/CN · Trích xuất từ <span className="font-mono-num">NshmCalculator@{version.sourceCommit.shortHash}</span>
              </p>
            </div>
          </div>

          {/* Right Controls: Version Selector, PVE/PVP, Theme */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Multi-Version Selector */}
            <div className="relative">
              <label htmlFor="version-selector" className="sr-only">
                Chọn phiên bản game
              </label>
              <select
                id="version-selector"
                value={version.id}
                onChange={(e) => onVersionChange(e.target.value)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-zinc-200 bg-[#F8FAFC] px-3 pr-8 text-xs font-medium text-zinc-900 transition hover:border-zinc-300 focus:border-zinc-900 focus:outline-none sm:text-sm dark:border-zinc-700 dark:bg-[#202124] dark:text-zinc-100 dark:hover:border-zinc-600 dark:focus:border-zinc-400"
              >
                {VERSION_DATASETS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            {/* PVE / PVP Mode Toggle */}
            <div
              role="group"
              aria-label="Chế độ chiến đấu"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-zinc-200 bg-[#F4F4F5] p-1 dark:border-zinc-700 dark:bg-[#202124]"
            >
              <button
                id="mode-pve"
                type="button"
                onClick={() => onModeChange('pve')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
                  mode === 'pve'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Target className="h-3.5 w-3.5" />
                PVE Phó Bản
              </button>
              <button
                id="mode-pvp"
                type="button"
                onClick={() => onModeChange('pvp')}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition ${
                  mode === 'pvp'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                PVP Bang Chiến
              </button>
            </div>

            {/* Theme Switcher */}
            <button
              id="theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              className="flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#202124] dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Second Row: Class Roster, Stance Selector & Character Benchmarks */}
        <div className="mt-2.5 flex flex-col gap-2 border-t border-zinc-100 pt-2.5 xl:flex-row xl:items-center xl:justify-between dark:border-zinc-800/80">
          {/* Class + Stance Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor="class-selector" className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Môn phái:
              </label>
              <select
                id="class-selector"
                value={classDef.id}
                onChange={(e) => onClassChange(e.target.value)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-900 transition hover:border-zinc-300 focus:border-zinc-900 focus:outline-none sm:text-sm dark:border-zinc-700 dark:bg-[#202124] dark:text-zinc-100"
              >
                {visibleClasses.map((c) => {
                  const locked = !isVersionAtLeast(version.id, c.minVersion);
                  return (
                    <option key={c.id} value={c.id}>
                      {c.nameVi} ({c.nameZh}){locked ? ' · Sắp ra mắt' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Stance Pills */}
            {classDef.stances.length > 1 && (
              <div className="inline-flex min-h-[44px] items-center rounded-xl border border-zinc-200 bg-[#F4F4F5] p-1 dark:border-zinc-700 dark:bg-[#202124]">
                {classDef.stances.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onStanceChange(st.id)}
                    title={st.descriptionVi}
                    className={`min-h-[36px] rounded-lg px-2.5 text-xs font-medium transition ${
                      stance.id === st.id
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {st.nameVi}
                    {st.hasWeitingSynergy && version.features.longyinWeiting && (
                      <span className="ml-1 rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        +Uy Đình
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Optional Character Benchmarks: Chính Xác & Phá Phòng */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400"
              title={`Mộc Trang chuẩn bản ${version.version}: ${primaryBoss?.nameVi ?? ''} — Mốc Chính Xác ${hitCap}, Phá Phòng khuyến nghị ~${breakTarget}`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Mốc nhân vật:
            </span>

            <div className="relative flex items-center">
              <label htmlFor="benchmark-hit" className="sr-only">
                Chính Xác hiện tại
              </label>
              <input
                id="benchmark-hit"
                type="number"
                min={0}
                inputMode="numeric"
                value={benchmarks.currentHit ?? ''}
                onChange={(e) =>
                  onBenchmarksChange({
                    ...benchmarks,
                    currentHit: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder={`Chính Xác (${hitCap})`}
                className="font-mono-num min-h-[44px] w-[148px] rounded-xl border border-zinc-200 bg-[#F8FAFC] px-2.5 text-xs text-zinc-900 placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-[#202124] dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div className="relative flex items-center">
              <label htmlFor="benchmark-breakdef" className="sr-only">
                Phá Phòng hiện tại
              </label>
              <input
                id="benchmark-breakdef"
                type="number"
                min={0}
                inputMode="numeric"
                value={benchmarks.currentBreakDefense ?? ''}
                onChange={(e) =>
                  onBenchmarksChange({
                    ...benchmarks,
                    currentBreakDefense: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder={`Phá Phòng (${breakTarget})`}
                className="font-mono-num min-h-[44px] w-[150px] rounded-xl border border-zinc-200 bg-[#F8FAFC] px-2.5 text-xs text-zinc-900 placeholder:font-sans placeholder:text-zinc-400 focus:border-zinc-900 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-[#202124] dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            {(benchmarks.currentHit !== null || benchmarks.currentBreakDefense !== null) && (
              <button
                type="button"
                onClick={() => onBenchmarksChange({ currentHit: null, currentBreakDefense: null })}
                title="Xóa mốc nhân vật"
                className="flex h-[44px] w-[38px] items-center justify-center rounded-xl border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 dark:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Version Meta Strip */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              VNG: <strong className="font-medium text-zinc-700 dark:text-zinc-300">{version.vngReleaseDate}</strong>
            </span>
            <span>·</span>
            <span>
              CN: <span className="font-mono-num">{version.cnReleaseDate}</span>
            </span>
            {primaryBoss && (
              <>
                <span>·</span>
                <span title={`Phòng Ngự: ${primaryBoss.defense}, Đỡ Đòn: ${primaryBoss.block}`}>
                  Boss chuẩn: <strong className="font-medium text-zinc-700 dark:text-zinc-300">{primaryBoss.nameVi}</strong>{' '}
                  (Chính Xác 100%: <span className="font-mono-num font-semibold">{primaryBoss.fullHit}</span>)
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-zinc-600 select-none hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200">
              <input
                type="checkbox"
                checked={showUpcomingClasses}
                onChange={(e) => onToggleUpcoming(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-600 dark:accent-zinc-200"
              />
              <span>Hiển thị cả phái sắp ra mắt</span>
            </label>
            {version.features.statSquish && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
                <ShieldAlert className="h-3 w-3" />
                Nén chỉ số Mùa 4 (v4.1.1+)
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
