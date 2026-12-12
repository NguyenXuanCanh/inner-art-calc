import { ArrowLeftRight, Boxes, Layers } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AutoLoadoutTab } from './components/AutoLoadoutTab';
import { CompareTab } from './components/CompareTab';
import { EvaluationCard } from './components/EvaluationCard';
import { EvaluatorPanel } from './components/EvaluatorPanel';
import { GlobalContextBar } from './components/GlobalContextBar';
import { InventoryTab } from './components/InventoryTab';
import { OcrImportModal } from './components/OcrImportModal';
import { getClassById, getStanceById } from './data/classes';
import { SAMPLE_INVENTORY_V212 } from './data/sampleInventory';
import { DEFAULT_VERSION_ID, getVersionDataset } from './data/versions';
import type { OcrParsedResult } from './engine/ocrParser';
import { evaluateInnerArt, type ScoringContext } from './engine/scoring';
import { ALL_ELEMENTS } from './engine/solver';
import type { ElementCounts, InnerArtItem, VersionDataset } from './types/innerArt';
import {
  loadContext,
  loadInventory,
  loadTheme,
  saveContext,
  saveInventory,
  saveTheme,
  type PersistedContext,
} from './utils/storage';

function createDefaultDraft(version: VersionDataset): InnerArtItem {
  const firstArt =
    version.innerArts.find((a) => a.id === 'lin_feng_jue_ren') ??
    version.innerArts.find((a) => a.id === 'cai_feng') ??
    version.innerArts[0];
  const elements: ElementCounts = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
  if (firstArt) {
    for (const el of ALL_ELEMENTS) {
      elements[el] = firstArt.defaultElements[el] ?? 0;
    }
  } else {
    elements.metal = 4;
    elements.fire = 1;
  }

  const pickVal = (key: keyof VersionDataset['statRanges'], ratio: number) => {
    const r = version.statRanges[key];
    const v = r.max * ratio;
    return r.unit === 'percent' ? Math.round(v * 10) / 10 : Math.round(v);
  };

  return {
    uid: `draft_${Date.now()}`,
    artId: firstArt?.id ?? 'po_fu',
    elements,
    substats: [
      { key: 'mainStat', value: pickVal('mainStat', 0.9) },
      { key: 'attack', value: pickVal('attack', 0.92) },
      { key: 'crit', value: pickVal('crit', 0.88) },
      { key: 'breakDefense', value: pickVal('breakDefense', 0.85) },
    ],
    hasLingyun: false,
    versionId: version.id,
    note: '',
    createdAt: Date.now(),
  };
}

const DEFAULT_PERSISTED_CONTEXT: PersistedContext = {
  versionId: DEFAULT_VERSION_ID,
  classId: 'longyin',
  stanceId: 'longyin_zhongjian',
  mode: 'pve',
  showUpcomingClasses: false,
  benchmarks: {
    currentHit: null,
    currentBreakDefense: null,
  },
};

type RightTab = 'inventory' | 'solver' | 'compare';

export function App() {
  const [contextState, setContextState] = useState<PersistedContext>(() =>
    loadContext(DEFAULT_PERSISTED_CONTEXT)
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [inventory, setInventory] = useState<InnerArtItem[]>(() => loadInventory());

  const version = useMemo(
    () => getVersionDataset(contextState.versionId),
    [contextState.versionId]
  );

  const [draft, setDraft] = useState<InnerArtItem>(() => createDefaultDraft(version));
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>('inventory');
  const [compareSlotA, setCompareSlotA] = useState<string>('__draft__');
  const [compareSlotB, setCompareSlotB] = useState<string>(
    () => inventory[0]?.uid ?? '__draft__'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isOcrModalOpen, setIsOcrModalOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveContext(contextState);
  }, [contextState]);

  useEffect(() => {
    saveInventory(inventory);
  }, [inventory]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const classDef = useMemo(() => getClassById(contextState.classId), [contextState.classId]);
  const stance = useMemo(
    () => getStanceById(classDef, contextState.stanceId),
    [classDef, contextState.stanceId]
  );

  const scoringCtx: ScoringContext = useMemo(
    () => ({
      version,
      classDef,
      stance,
      mode: contextState.mode,
      benchmarks: contextState.benchmarks,
    }),
    [version, classDef, stance, contextState.mode, contextState.benchmarks]
  );

  const draftEvaluation = useMemo(
    () => evaluateInnerArt(draft, scoringCtx),
    [draft, scoringCtx]
  );

  const handleVersionChange = (nextVersionId: string) => {
    const prevVersion = version;
    const nextVersion = getVersionDataset(nextVersionId);

    setContextState((prev) => {
      let nextClassId = prev.classId;
      let nextStanceId = prev.stanceId;
      if (!prev.showUpcomingClasses && !nextVersion.unlockedClasses.includes(nextClassId)) {
        nextClassId = nextVersion.unlockedClasses[0] ?? 'longyin';
        nextStanceId = getClassById(nextClassId).stances[0].id;
      }
      return {
        ...prev,
        versionId: nextVersionId,
        classId: nextClassId,
        stanceId: nextStanceId,
      };
    });

    // Proportionally rescale draft substats when switching versions so sliders stay natural
    setDraft((prev) => {
      const scaledSubs = prev.substats.map((s) => {
        const oldMax = prevVersion.statRanges[s.key]?.max || 1;
        const newRange = nextVersion.statRanges[s.key];
        const ratio = Math.min(1, Math.max(0, s.value / oldMax));
        const nextVal =
          newRange.unit === 'percent'
            ? Math.round(newRange.max * ratio * 10) / 10
            : Math.round(newRange.max * ratio);
        return { key: s.key, value: nextVal };
      }) as InnerArtItem['substats'];

      const artStillAvailable = nextVersion.innerArts.some((a) => a.id === prev.artId);
      const nextArt = artStillAvailable
        ? prev.artId
        : (nextVersion.innerArts[0]?.id ?? prev.artId);

      return {
        ...prev,
        artId: nextArt,
        substats: scaledSubs,
        versionId: nextVersionId,
      };
    });
  };

  const handleClassChange = (nextClassId: string) => {
    const cls = getClassById(nextClassId);
    setContextState((prev) => ({
      ...prev,
      classId: nextClassId,
      stanceId: cls.stances[0].id,
    }));
  };

  const handleSaveToInventory = () => {
    if (editingUid) {
      setInventory((prev) =>
        prev.map((it) => (it.uid === editingUid ? { ...draft, uid: editingUid } : it))
      );
      setEditingUid(null);
      setToastMessage('Đã cập nhật viên Nội Công trong Kho.');
    } else {
      const newItem: InnerArtItem = {
        ...draft,
        uid: `nc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now(),
      };
      setInventory((prev) => [newItem, ...prev]);
      setToastMessage('Đã lưu viên Nội Công mới vào Kho.');
    }
  };

  const handleEditItem = (item: InnerArtItem) => {
    setDraft({ ...item });
    setEditingUid(item.uid);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteItem = (uid: string) => {
    setInventory((prev) => prev.filter((it) => it.uid !== uid));
    if (editingUid === uid) {
      setEditingUid(null);
    }
    setToastMessage('Đã xóa viên Nội Công khỏi Kho.');
  };

  const handleResetDraft = () => {
    setDraft(createDefaultDraft(version));
    setEditingUid(null);
  };

  const handleSendDraftToCompare = (slot: 'A' | 'B') => {
    if (slot === 'A') setCompareSlotA('__draft__');
    else setCompareSlotB('__draft__');
    setRightTab('compare');
  };

  const handlePickInventoryCompare = (slot: 'A' | 'B', uid: string) => {
    if (slot === 'A') setCompareSlotA(uid);
    else setCompareSlotB(uid);
    setRightTab('compare');
  };

  const handleApplyOcrResult = (ocr: OcrParsedResult) => {
    setDraft((prev) => {
      const nextSubstats = [...prev.substats] as InnerArtItem['substats'];
      for (let i = 0; i < Math.min(4, ocr.substats.length); i++) {
        nextSubstats[i] = { ...ocr.substats[i] };
      }

      const nextArtId = ocr.artId ?? prev.artId;
      let nextElements = prev.elements;
      if (ocr.elements) {
        nextElements = ocr.elements;
      } else if (ocr.artId) {
        const def = version.innerArts.find((a) => a.id === ocr.artId);
        if (def) {
          nextElements = {
            metal: def.defaultElements.metal ?? 0,
            wood: def.defaultElements.wood ?? 0,
            water: def.defaultElements.water ?? 0,
            fire: def.defaultElements.fire ?? 0,
            earth: def.defaultElements.earth ?? 0,
          };
        }
      }

      return {
        ...prev,
        artId: nextArtId,
        elements: nextElements,
        substats: nextSubstats,
        hasLingyun: ocr.hasLingyun,
        versionId: version.id,
      };
    });
    setEditingUid(null);
    setToastMessage(
      `Đã điền dữ liệu từ ảnh (${ocr.substats.length}/4 dòng phụ${ocr.hasLingyun ? ' · có Linh Vận' : ''}).`
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#18181B] transition-colors dark:bg-[#121316] dark:text-[#F4F4F5]">
      <GlobalContextBar
        version={version}
        classDef={classDef}
        stance={stance}
        mode={contextState.mode}
        showUpcomingClasses={contextState.showUpcomingClasses}
        benchmarks={contextState.benchmarks}
        theme={theme}
        onVersionChange={handleVersionChange}
        onClassChange={handleClassChange}
        onStanceChange={(stanceId) => setContextState((prev) => ({ ...prev, stanceId }))}
        onModeChange={(mode) => setContextState((prev) => ({ ...prev, mode }))}
        onToggleUpcoming={(showUpcomingClasses) =>
          setContextState((prev) => ({ ...prev, showUpcomingClasses }))
        }
        onBenchmarksChange={(benchmarks) => setContextState((prev) => ({ ...prev, benchmarks }))}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed right-4 bottom-4 z-50 rounded-xl border border-zinc-200 bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-900">
          {toastMessage}
        </div>
      )}

      {/* Main 2-Column Responsive Workspace (Optimized for iPad Landscape & Desktop) */}
      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Input & Substat Sliders */}
          <div className="lg:sticky lg:top-[156px] lg:col-span-5">
            <EvaluatorPanel
              version={version}
              classDef={classDef}
              draft={draft}
              isEditingSaved={Boolean(editingUid)}
              onChange={setDraft}
              onSaveToInventory={handleSaveToInventory}
              onReset={handleResetDraft}
              onOpenOcr={() => setIsOcrModalOpen(true)}
            />
          </div>

          {/* Right Column: Live Score + Tabbed Inventory / 6-Slot Solver / 1-1 Compare */}
          <div className="space-y-5 lg:col-span-7">
            <EvaluationCard
              item={draft}
              evaluation={draftEvaluation}
              version={version}
              classDef={classDef}
              stance={stance}
              onSendToCompare={handleSendDraftToCompare}
            />

            {/* Tabbed Panel */}
            <section
              aria-label="Kho Nội Công, Ghép Bộ 6 Viên và So Sánh"
              className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-zinc-800 dark:bg-[#202124]"
            >
              <div
                role="tablist"
                aria-label="Chức năng quản lý Nội Công"
                className="grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-200/80 bg-[#F4F4F5] p-1 dark:border-zinc-800 dark:bg-zinc-900/70"
              >
                <button
                  id="tab-inventory"
                  role="tab"
                  type="button"
                  aria-selected={rightTab === 'inventory'}
                  onClick={() => setRightTab('inventory')}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition sm:text-sm ${
                    rightTab === 'inventory'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <Boxes className="h-4 w-4 shrink-0" />
                  <span>Kho ({inventory.length})</span>
                </button>

                <button
                  id="tab-solver"
                  role="tab"
                  type="button"
                  aria-selected={rightTab === 'solver'}
                  onClick={() => setRightTab('solver')}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition sm:text-sm ${
                    rightTab === 'solver'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <Layers className="h-4 w-4 shrink-0" />
                  <span>Ghép Bộ 6 Viên</span>
                </button>

                <button
                  id="tab-compare"
                  role="tab"
                  type="button"
                  aria-selected={rightTab === 'compare'}
                  onClick={() => setRightTab('compare')}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition sm:text-sm ${
                    rightTab === 'compare'
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <ArrowLeftRight className="h-4 w-4 shrink-0" />
                  <span>So Sánh 1-1</span>
                </button>
              </div>

              <div className="mt-4">
                {rightTab === 'inventory' && (
                  <InventoryTab
                    items={inventory}
                    ctx={scoringCtx}
                    editingUid={editingUid}
                    onEdit={handleEditItem}
                    onDelete={handleDeleteItem}
                    onReplaceAll={(next) => {
                      setInventory(next);
                      setEditingUid(null);
                    }}
                    onLoadSample={() => {
                      setInventory(SAMPLE_INVENTORY_V212);
                      setEditingUid(null);
                      setToastMessage('Đã nạp lại bộ 10 viên Nội Công mẫu (v2.1.2).');
                    }}
                    onPickCompare={handlePickInventoryCompare}
                  />
                )}

                {rightTab === 'solver' && <AutoLoadoutTab items={inventory} ctx={scoringCtx} />}

                {rightTab === 'compare' && (
                  <CompareTab
                    draft={draft}
                    inventory={inventory}
                    slotAId={compareSlotA}
                    slotBId={compareSlotB}
                    ctx={scoringCtx}
                    onChangeSlotA={setCompareSlotA}
                    onChangeSlotB={setCompareSlotB}
                  />
                )}
              </div>
            </section>
          </div>
        </div>
      </main>

      <OcrImportModal
        isOpen={isOcrModalOpen}
        version={version}
        classDef={classDef}
        onClose={() => setIsOcrModalOpen(false)}
        onApply={handleApplyOcrResult}
      />

      <footer className="mt-8 border-t border-zinc-200/80 py-5 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <div className="mx-auto max-w-[1440px] px-4">
          Dữ liệu công thức & mốc phiên bản trích xuất từ mã nguồn mở{' '}
          <span className="font-mono-num font-medium text-zinc-700 dark:text-zinc-300">
            dellbeat/NshmCalculator
          </span>{' '}
          · Từ điển thuật ngữ VNG tùy biến tại{' '}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] dark:bg-zinc-800">
            src/data/i18n/vi_vng.ts
          </code>
        </div>
      </footer>
    </div>
  );
}

export default App;
