import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlbumPhoto,
  AlbumProject,
  AlbumSizeSpec,
  AlbumSpread,
  AutoBuildOptions,
  CanvasGuideOptions,
  PhotoOrientation,
  SlotInstance,
  TextLayer,
} from './types/album';
import {
  createEmptySlot,
  createInitialProject,
  getTemplateById,
  SAMPLE_PHOTOS,
} from './data/presets';
import {
  applyTemplateToSpread,
  autoBuildAlbum,
  cycleSpreadLayout,
} from './utils/autoBuilder';
import { TopBar } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { SpreadCanvas } from './components/SpreadCanvas';
import { RightInspector } from './components/RightInspector';
import { Filmstrip } from './components/Filmstrip';
import { AlbumSizeModal } from './components/AlbumSizeModal';
import { AutoBuildModal } from './components/AutoBuildModal';
import { ExportModal } from './components/ExportModal';
import { FlipbookPreviewModal } from './components/FlipbookPreviewModal';

function getOrientation(w: number, h: number): PhotoOrientation {
  const ratio = w / Math.max(1, h);
  if (ratio > 1.12) return 'landscape';
  if (ratio < 0.89) return 'portrait';
  return 'square';
}

function readImageFile(file: File): Promise<AlbumPhoto> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        resolve({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          src: dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
          orientation: getOrientation(img.naturalWidth, img.naturalHeight),
          fileSizeKB: Math.round(file.size / 1024),
        });
      };
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function renumberSpreads(spreads: AlbumSpread[]): AlbumSpread[] {
  let pagePair = 1;
  return spreads.map((sp) => {
    if (sp.isCover) return { ...sp, title: 'Bìa Album' };
    const start = String((pagePair - 1) * 2 + 1).padStart(2, '0');
    const end = String(pagePair * 2).padStart(2, '0');
    pagePair++;
    return { ...sp, title: `Trang ${start}–${end}` };
  });
}

export default function App() {
  const [photos, setPhotos] = useState<AlbumPhoto[]>(SAMPLE_PHOTOS);
  const [project, setProject] = useState<AlbumProject>(() => createInitialProject());
  const [past, setPast] = useState<AlbumProject[]>([]);
  const [future, setFuture] = useState<AlbumProject[]>([]);

  const [activeSpreadId, setActiveSpreadId] = useState<string>('spread-cover');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);

  const [guides, setGuides] = useState<CanvasGuideOptions>({
    showBleed: true,
    showSafeZone: true,
    showSpine: true,
    showDpiBadges: false,
  });

  const [showSizeModal, setShowSizeModal] = useState(false);
  const [showAutoBuildModal, setShowAutoBuildModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showFlipbook, setShowFlipbook] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Verify real natural dimensions of sample images once loaded
  useEffect(() => {
    SAMPLE_PHOTOS.forEach((sample) => {
      const img = new Image();
      img.onload = () => {
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === sample.id
              ? {
                  ...p,
                  width: img.naturalWidth,
                  height: img.naturalHeight,
                  orientation: getOrientation(img.naturalWidth, img.naturalHeight),
                }
              : p
          )
        );
      };
      img.src = sample.src;
    });
  }, []);

  const commitProject = useCallback((updater: (prev: AlbumProject) => AlbumProject) => {
    setProject((prev) => {
      const next = updater(prev);
      if (next === prev) return prev;
      setPast((p) => [...p.slice(-24), prev]);
      setFuture([]);
      return { ...next, updatedAt: new Date().toISOString() };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setProject((curr) => {
        setFuture((f) => [curr, ...f.slice(0, 24)]);
        return previous;
      });
      return prevPast.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setProject((curr) => {
        setPast((p) => [...p.slice(-24), curr]);
        return next;
      });
      return prevFuture.slice(1);
    });
  }, []);

  const activeSpread = useMemo(() => {
    return project.spreads.find((s) => s.id === activeSpreadId) ?? project.spreads[0];
  }, [project.spreads, activeSpreadId]);

  const activeSpreadIndex = useMemo(() => {
    return Math.max(
      0,
      project.spreads.findIndex((s) => s.id === activeSpread.id)
    );
  }, [project.spreads, activeSpread.id]);

  // Track how many times each photo is placed in the album
  const usedPhotoCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sp of project.spreads) {
      for (const slot of Object.values(sp.slots)) {
        if (slot.photoId) {
          counts[slot.photoId] = (counts[slot.photoId] ?? 0) + 1;
        }
      }
    }
    return counts;
  }, [project.spreads]);

  const unusedPhotoCount = useMemo(
    () => photos.filter((p) => (usedPhotoCounts[p.id] ?? 0) === 0).length,
    [photos, usedPhotoCounts]
  );

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (isEditingInput) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        if (isEditingInput) return;
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !isEditingInput) {
        if (selectedTextId) {
          commitProject((prev) => ({
            ...prev,
            spreads: prev.spreads.map((sp) =>
              sp.id === activeSpread.id
                ? { ...sp, textLayers: sp.textLayers.filter((t) => t.id !== selectedTextId) }
                : sp
            ),
          }));
          setSelectedTextId(null);
        } else if (selectedSlotId) {
          commitProject((prev) => ({
            ...prev,
            spreads: prev.spreads.map((sp) =>
              sp.id === activeSpread.id
                ? { ...sp, slots: { ...sp.slots, [selectedSlotId]: createEmptySlot(selectedSlotId, null) } }
                : sp
            ),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, selectedSlotId, selectedTextId, activeSpread.id, commitProject]);

  // Upload local images from Windows
  const handleUploadFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      try {
        const loaded = await Promise.all(imageFiles.map(readImageFile));
        setPhotos((prev) => [...loaded, ...prev]);
        notify(`Đã nhập ${loaded.length} ảnh độ phân giải gốc vào thư viện.`);
      } catch {
        notify('Một số tệp ảnh không thể đọc được.');
      }
    },
    [notify]
  );

  const handleDropExternalFilesToSlot = useCallback(
    async (slotId: string, fileList: FileList) => {
      const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;
      try {
        const loaded = await Promise.all(imageFiles.map(readImageFile));
        setPhotos((prev) => [...loaded, ...prev]);
        const first = loaded[0];
        commitProject((prev) => ({
          ...prev,
          spreads: prev.spreads.map((sp) =>
            sp.id === activeSpread.id
              ? {
                  ...sp,
                  slots: {
                    ...sp.slots,
                    [slotId]: createEmptySlot(slotId, first.id),
                  },
                }
              : sp
          ),
        }));
        notify(`Đã thêm ${first.name} trực tiếp vào khung.`);
      } catch {
        notify('Không thể nhập ảnh vừa thả.');
      }
    },
    [activeSpread.id, commitProject, notify]
  );

  const handleDeletePhoto = useCallback(
    (photoId: string) => {
      setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) => {
          const updatedSlots: Record<string, SlotInstance> = {};
          for (const [k, v] of Object.entries(sp.slots)) {
            updatedSlots[k] = v.photoId === photoId ? createEmptySlot(k, null) : v;
          }
          return { ...sp, slots: updatedSlots };
        }),
      }));
    },
    [commitProject]
  );

  const handleDropPhotoToSlot = useCallback(
    (slotId: string, photoId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? {
                ...sp,
                slots: {
                  ...sp.slots,
                  [slotId]: createEmptySlot(slotId, photoId),
                },
              }
            : sp
        ),
      }));
    },
    [activeSpread.id, commitProject]
  );

  const handleQuickAddPhotoToSpread = useCallback(
    (photoId: string) => {
      const tpl = getTemplateById(activeSpread.templateId);
      const emptySlot = tpl.slots.find((s) => !activeSpread.slots[s.id]?.photoId);
      const targetSlotId = emptySlot?.id ?? tpl.slots[0]?.id;
      if (!targetSlotId) return;
      handleDropPhotoToSlot(targetSlotId, photoId);
      setSelectedSlotId(targetSlotId);
      setSelectedTextId(null);
    },
    [activeSpread, handleDropPhotoToSlot]
  );

  const handleSwapSlots = useCallback(
    (sourceSlotId: string, targetSlotId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) => {
          if (sp.id !== activeSpread.id) return sp;
          const srcInst = sp.slots[sourceSlotId] ?? createEmptySlot(sourceSlotId, null);
          const dstInst = sp.slots[targetSlotId] ?? createEmptySlot(targetSlotId, null);
          return {
            ...sp,
            slots: {
              ...sp.slots,
              [sourceSlotId]: { ...dstInst, slotId: sourceSlotId },
              [targetSlotId]: { ...srcInst, slotId: targetSlotId },
            },
          };
        }),
      }));
    },
    [activeSpread.id, commitProject]
  );

  const handleUpdateSlot = useCallback(
    (slotId: string, patch: Partial<SlotInstance>) => {
      setProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) => {
          if (sp.id !== activeSpread.id) return sp;
          const curr = sp.slots[slotId] ?? createEmptySlot(slotId, null);
          return {
            ...sp,
            slots: {
              ...sp.slots,
              [slotId]: { ...curr, ...patch },
            },
          };
        }),
      }));
    },
    [activeSpread.id]
  );

  const handleClearSlot = useCallback(
    (slotId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? { ...sp, slots: { ...sp.slots, [slotId]: createEmptySlot(slotId, null) } }
            : sp
        ),
      }));
    },
    [activeSpread.id, commitProject]
  );

  const handleUpdateSpread = useCallback(
    (patch: Partial<AlbumSpread>) => {
      setProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) => (sp.id === activeSpread.id ? { ...sp, ...patch } : sp)),
      }));
    },
    [activeSpread.id]
  );

  const handleApplyStyleToAllSpreads = useCallback(() => {
    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) => ({
        ...sp,
        backgroundColor: activeSpread.backgroundColor,
        marginMm: activeSpread.marginMm,
        gapMm: activeSpread.gapMm,
        cornerRadiusMm: activeSpread.cornerRadiusMm,
        borderWidthMm: activeSpread.borderWidthMm,
        borderColor: activeSpread.borderColor,
      })),
    }));
    notify('Đã đồng bộ màu nền giấy và khoảng lề cho tất cả trang trong Album.');
  }, [activeSpread, commitProject, notify]);

  const handleApplyTemplate = useCallback(
    (templateId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id ? applyTemplateToSpread(sp, templateId) : sp
        ),
      }));
      setSelectedSlotId(null);
    },
    [activeSpread.id, commitProject]
  );

  const handleCycleLayout = useCallback(() => {
    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) =>
        sp.id === activeSpread.id ? cycleSpreadLayout(sp, photos, prev.sizeSpec) : sp
      ),
    }));
    setSelectedSlotId(null);
  }, [activeSpread.id, commitProject, photos]);

  const handleAddTextLayer = useCallback(() => {
    const isDark =
      activeSpread.backgroundColor === '#1C1D21' ||
      activeSpread.backgroundColor === '#0E0F12' ||
      activeSpread.backgroundColor === '#1A232E';
    const newLayer: TextLayer = {
      id: `txt-${Date.now()}`,
      text: 'KHOẢNH KHẮC ĐÁNG NHỚ',
      x: 50,
      y: 88,
      fontFamily: 'serif',
      fontSizePct: 4.2,
      color: isDark ? '#F4F5F7' : '#1C1D21',
      align: 'center',
      letterSpacing: 14,
      weight: 400,
      italic: false,
    };

    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) =>
        sp.id === activeSpread.id ? { ...sp, textLayers: [...sp.textLayers, newLayer] } : sp
      ),
    }));
    setSelectedSlotId(null);
    setSelectedTextId(newLayer.id);
  }, [activeSpread.backgroundColor, activeSpread.id, commitProject]);

  const handleUpdateTextLayer = useCallback(
    (textId: string, patch: Partial<TextLayer>) => {
      setProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? {
                ...sp,
                textLayers: sp.textLayers.map((t) => (t.id === textId ? { ...t, ...patch } : t)),
              }
            : sp
        ),
      }));
    },
    [activeSpread.id]
  );

  const handleDeleteTextLayer = useCallback(
    (textId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? { ...sp, textLayers: sp.textLayers.filter((t) => t.id !== textId) }
            : sp
        ),
      }));
      setSelectedTextId(null);
    },
    [activeSpread.id, commitProject]
  );

  const handleAddSpread = useCallback(() => {
    const newId = `spread-${Date.now()}`;
    const newSpread: AlbumSpread = {
      id: newId,
      title: 'Trang mới',
      templateId: 'spread-2-symmetric',
      backgroundColor: activeSpread.backgroundColor,
      marginMm: activeSpread.marginMm,
      gapMm: activeSpread.gapMm,
      cornerRadiusMm: activeSpread.cornerRadiusMm,
      borderWidthMm: activeSpread.borderWidthMm,
      borderColor: activeSpread.borderColor,
      slots: {
        s1: createEmptySlot('s1', null),
        s2: createEmptySlot('s2', null),
      },
      textLayers: [],
    };
    commitProject((prev) => ({
      ...prev,
      spreads: renumberSpreads([...prev.spreads, newSpread]),
    }));
    setActiveSpreadId(newId);
    setSelectedSlotId(null);
    setSelectedTextId(null);
  }, [activeSpread, commitProject]);

  const handleDuplicateSpread = useCallback(
    (spreadId: string) => {
      const target = project.spreads.find((s) => s.id === spreadId);
      if (!target) return;
      const newId = `spread-dup-${Date.now()}`;
      const copy: AlbumSpread = {
        ...JSON.parse(JSON.stringify(target)),
        id: newId,
        isCover: false,
      };
      commitProject((prev) => {
        const idx = prev.spreads.findIndex((s) => s.id === spreadId);
        const list = [...prev.spreads];
        list.splice(idx + 1, 0, copy);
        return { ...prev, spreads: renumberSpreads(list) };
      });
      setActiveSpreadId(newId);
    },
    [commitProject, project.spreads]
  );

  const handleDeleteSpread = useCallback(
    (spreadId: string) => {
      if (project.spreads.length <= 1) return;
      const idx = project.spreads.findIndex((s) => s.id === spreadId);
      const nextList = renumberSpreads(project.spreads.filter((s) => s.id !== spreadId));
      commitProject((prev) => ({
        ...prev,
        spreads: renumberSpreads(prev.spreads.filter((s) => s.id !== spreadId)),
      }));
      if (activeSpreadId === spreadId) {
        const fallback = nextList[Math.max(0, idx - 1)] ?? nextList[0];
        if (fallback) setActiveSpreadId(fallback.id);
      }
      setSelectedSlotId(null);
      setSelectedTextId(null);
    },
    [activeSpreadId, commitProject, project.spreads]
  );

  const handleReorderSpreads = useCallback(
    (fromIndex: number, toIndex: number) => {
      commitProject((prev) => {
        const next = [...prev.spreads];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return { ...prev, spreads: renumberSpreads(next) };
      });
    },
    [commitProject]
  );

  const handleApplySizeSpec = useCallback(
    (nextSpec: AlbumSizeSpec) => {
      commitProject((prev) => ({
        ...prev,
        sizeSpec: nextSpec,
      }));
      notify(`Đã cập nhật khổ Album: ${nextSpec.name} (${nextSpec.dpi} DPI).`);
    },
    [commitProject, notify]
  );

  const handleAutoBuild = useCallback(
    (options: AutoBuildOptions) => {
      const usedSet = new Set(Object.keys(usedPhotoCounts));
      const generated = autoBuildAlbum(photos, usedSet, project.sizeSpec, options);
      if (generated.length === 0) {
        notify('Không có ảnh phù hợp để tự động tạo trang.');
        return;
      }

      commitProject((prev) => {
        const combined =
          options.source === 'unused'
            ? renumberSpreads([...prev.spreads, ...generated])
            : renumberSpreads(generated);
        return { ...prev, spreads: combined };
      });

      setActiveSpreadId(generated[0].id);
      setSelectedSlotId(null);
      setSelectedTextId(null);
      notify(`Đã tự động dàn xong ${generated.length} trang đôi theo tỷ lệ ảnh!`);
    },
    [commitProject, notify, photos, project.sizeSpec, usedPhotoCounts]
  );

  const handleSaveProjectFile = useCallback(() => {
    const payload = {
      version: 1,
      project,
      photos,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.replace(/[^\p{L}\p{N}_-]+/gu, '_')}.album.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Đã lưu tệp dự án .album.json về máy tính.');
  }, [notify, photos, project]);

  const handleLoadProjectFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (parsed?.project?.spreads && Array.isArray(parsed.photos)) {
            setPhotos(parsed.photos);
            setProject(parsed.project);
            setPast([]);
            setFuture([]);
            setActiveSpreadId(parsed.project.spreads[0]?.id ?? '');
            setSelectedSlotId(null);
            setSelectedTextId(null);
            notify(`Đã mở dự án "${parsed.project.name}".`);
          } else {
            notify('Tệp dự án không đúng định dạng Lumina Album.');
          }
        } catch {
          notify('Không thể đọc tệp dự án này.');
        }
      };
      reader.readAsText(file);
    },
    [notify]
  );

  return (
    <div className="h-screen w-screen flex flex-col bg-[#111215] text-[#F4F5F7] overflow-hidden">
      {/* Top 3-Zone Studio Bar */}
      <TopBar
        onOpenSizeModal={() => setShowSizeModal(true)}
        onOpenAutoBuild={() => setShowAutoBuildModal(true)}
        onOpenFlipbook={() => setShowFlipbook(true)}
        onSaveProjectFile={handleSaveProjectFile}
        onOpenExportModal={() => setShowExportModal(true)}
      />

      {/* Main 3-Column Desktop Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar
          photos={photos}
          usedPhotoCounts={usedPhotoCounts}
          activeTemplateId={activeSpread.templateId}
          isActiveSpreadCover={Boolean(activeSpread.isCover)}
          onUploadFiles={handleUploadFiles}
          onDeletePhoto={handleDeletePhoto}
          onQuickAddPhotoToSpread={handleQuickAddPhotoToSpread}
          onApplyTemplate={handleApplyTemplate}
          onOpenAutoBuild={() => setShowAutoBuildModal(true)}
          onLoadProjectFile={handleLoadProjectFile}
        />

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <SpreadCanvas
            spread={activeSpread}
            photos={photos}
            sizeSpec={project.sizeSpec}
            selectedSlotId={selectedSlotId}
            selectedTextId={selectedTextId}
            guides={guides}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectSlot={setSelectedSlotId}
            onSelectText={setSelectedTextId}
            onDropPhotoToSlot={handleDropPhotoToSlot}
            onDropExternalFilesToSlot={handleDropExternalFilesToSlot}
            onSwapSlots={handleSwapSlots}
            onUpdateSlot={handleUpdateSlot}
            onClearSlot={handleClearSlot}
            onUpdateTextLayer={handleUpdateTextLayer}
            onAddTextLayer={handleAddTextLayer}
            onCycleLayout={handleCycleLayout}
            onToggleGuide={(key) => setGuides((g) => ({ ...g, [key]: !g[key] }))}
          />

          <Filmstrip
            spreads={project.spreads}
            activeSpreadId={activeSpread.id}
            photos={photos}
            sizeSpec={project.sizeSpec}
            onSelectSpread={(id) => {
              setActiveSpreadId(id);
              setSelectedSlotId(null);
              setSelectedTextId(null);
            }}
            onAddSpread={handleAddSpread}
            onDuplicateSpread={handleDuplicateSpread}
            onDeleteSpread={handleDeleteSpread}
            onReorderSpreads={handleReorderSpreads}
          />
        </div>

        <RightInspector
          spread={activeSpread}
          photos={photos}
          sizeSpec={project.sizeSpec}
          selectedSlotId={selectedSlotId}
          selectedTextId={selectedTextId}
          onUpdateSlot={handleUpdateSlot}
          onClearSlot={handleClearSlot}
          onUpdateSpread={handleUpdateSpread}
          onUpdateTextLayer={handleUpdateTextLayer}
          onDeleteTextLayer={handleDeleteTextLayer}
          onAddTextLayer={handleAddTextLayer}
          onApplyStyleToAllSpreads={handleApplyStyleToAllSpreads}
        />
      </div>

      {/* Dialog Modals */}
      {showSizeModal && (
        <AlbumSizeModal
          currentSpec={project.sizeSpec}
          onApply={handleApplySizeSpec}
          onClose={() => setShowSizeModal(false)}
        />
      )}

      {showAutoBuildModal && (
        <AutoBuildModal
          totalPhotoCount={photos.length}
          unusedPhotoCount={unusedPhotoCount}
          defaultTitle={project.name.toUpperCase()}
          onGenerate={handleAutoBuild}
          onClose={() => setShowAutoBuildModal(false)}
        />
      )}

      {showExportModal && (
        <ExportModal
          project={project}
          activeSpread={activeSpread}
          photos={photos}
          onClose={() => setShowExportModal(false)}
          onExportComplete={notify}
        />
      )}

      {showFlipbook && (
        <FlipbookPreviewModal
          projectName={project.name}
          spreads={project.spreads}
          initialIndex={activeSpreadIndex}
          photos={photos}
          sizeSpec={project.sizeSpec}
          onClose={() => setShowFlipbook(false)}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#1F2430] border border-[#343C4E] shadow-xl text-[12.5px] font-medium text-[#F4F5F7]">
          {toast}
        </div>
      )}
    </div>
  );
}
