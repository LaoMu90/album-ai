import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlbumPhoto,
  AlbumProject,
  AlbumSizeSpec,
  AlbumSpread,
  AutoBuildOptions,
  CanvasGuideOptions,
  DecorLayer,
  DecorPreset,
  LayoutTemplate,
  PaperTextureId,
  PhotoOrientation,
  SlotInstance,
  TextLayer,
  TypoPreset,
} from './types/album';
import {
  createEmptySlot,
  createInitialProject,
  getTemplateById,
  SAMPLE_PHOTOS,
} from './data/presets';
import { DECOR_PRESETS, TYPO_PRESETS } from './data/creativeAssets';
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
import { WindowsPackageModal } from './components/WindowsPackageModal';
import { useOnlineStatus } from './hooks/useOnlineStatus';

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

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 110;
}

export default function App() {
  const [photos, setPhotos] = useState<AlbumPhoto[]>(SAMPLE_PHOTOS);
  const [project, setProject] = useState<AlbumProject>(() => createInitialProject());
  const [past, setPast] = useState<AlbumProject[]>([]);
  const [future, setFuture] = useState<AlbumProject[]>([]);

  const [activeSpreadId, setActiveSpreadId] = useState<string>('spread-cover');
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedDecorId, setSelectedDecorId] = useState<string | null>(null);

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
  const [showWindowsModal, setShowWindowsModal] = useState(false);
  const isOnline = useOnlineStatus();

  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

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

  const customTemplates = project.customTemplates ?? [];

  const activeSpread = useMemo(() => {
    return project.spreads.find((s) => s.id === activeSpreadId) ?? project.spreads[0];
  }, [project.spreads, activeSpreadId]);

  const activeSpreadIndex = useMemo(() => {
    return Math.max(
      0,
      project.spreads.findIndex((s) => s.id === activeSpread.id)
    );
  }, [project.spreads, activeSpread.id]);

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
        if (selectedDecorId) {
          commitProject((prev) => ({
            ...prev,
            spreads: prev.spreads.map((sp) =>
              sp.id === activeSpread.id
                ? {
                    ...sp,
                    decorLayers: (sp.decorLayers ?? []).filter((d) => d.id !== selectedDecorId),
                  }
                : sp
            ),
          }));
          setSelectedDecorId(null);
        } else if (selectedTextId) {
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
                ? {
                    ...sp,
                    slots: {
                      ...sp.slots,
                      [selectedSlotId]: createEmptySlot(selectedSlotId, null),
                    },
                  }
                : sp
            ),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    selectedSlotId,
    selectedTextId,
    selectedDecorId,
    activeSpread.id,
    commitProject,
  ]);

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
          spreads: prev.spreads.map((sp) => {
            if (sp.id !== activeSpread.id) return sp;
            const prevMask = sp.slots[slotId]?.maskShape;
            return {
              ...sp,
              slots: {
                ...sp.slots,
                [slotId]: createEmptySlot(slotId, first.id, prevMask),
              },
            };
          }),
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
            updatedSlots[k] = v.photoId === photoId ? createEmptySlot(k, null, v.maskShape) : v;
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
        spreads: prev.spreads.map((sp) => {
          if (sp.id !== activeSpread.id) return sp;
          const prevMask = sp.slots[slotId]?.maskShape;
          return {
            ...sp,
            slots: {
              ...sp.slots,
              [slotId]: createEmptySlot(slotId, photoId, prevMask),
            },
          };
        }),
      }));
    },
    [activeSpread.id, commitProject]
  );

  const handleQuickAddPhotoToSpread = useCallback(
    (photoId: string) => {
      const tpl = getTemplateById(activeSpread.templateId, customTemplates);
      const emptySlot = tpl.slots.find((s) => !activeSpread.slots[s.id]?.photoId);
      const targetSlotId = emptySlot?.id ?? tpl.slots[0]?.id;
      if (!targetSlotId) return;
      handleDropPhotoToSlot(targetSlotId, photoId);
      setSelectedSlotId(targetSlotId);
      setSelectedTextId(null);
      setSelectedDecorId(null);
    },
    [activeSpread, customTemplates, handleDropPhotoToSlot]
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
              [sourceSlotId]: { ...dstInst, slotId: sourceSlotId, maskShape: srcInst.maskShape },
              [targetSlotId]: { ...srcInst, slotId: targetSlotId, maskShape: dstInst.maskShape },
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
            ? {
                ...sp,
                slots: {
                  ...sp.slots,
                  [slotId]: createEmptySlot(slotId, null, sp.slots[slotId]?.maskShape),
                },
              }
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

  const handleApplyPaperTexture = useCallback(
    (textureId: PaperTextureId, baseHex: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? {
                ...sp,
                backgroundTextureId: textureId,
                backgroundColor: baseHex,
                backgroundImageSrc: null,
              }
            : sp
        ),
      }));
    },
    [activeSpread.id, commitProject]
  );

  const handleUploadCustomBgImage = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result);
        commitProject((prev) => ({
          ...prev,
          spreads: prev.spreads.map((sp) =>
            sp.id === activeSpread.id ? { ...sp, backgroundImageSrc: src } : sp
          ),
        }));
        notify('Đã áp dụng ảnh nền tùy chỉnh cho trang hiện tại.');
      };
      reader.readAsDataURL(file);
    },
    [activeSpread.id, commitProject, notify]
  );

  const handleClearCustomBgImage = useCallback(() => {
    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) =>
        sp.id === activeSpread.id ? { ...sp, backgroundImageSrc: null } : sp
      ),
    }));
  }, [activeSpread.id, commitProject]);

  const handleApplyStyleToAllSpreads = useCallback(() => {
    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) => ({
        ...sp,
        backgroundColor: activeSpread.backgroundColor,
        backgroundTextureId: activeSpread.backgroundTextureId,
        backgroundImageSrc: activeSpread.backgroundImageSrc,
        marginMm: activeSpread.marginMm,
        gapMm: activeSpread.gapMm,
        cornerRadiusMm: activeSpread.cornerRadiusMm,
        borderWidthMm: activeSpread.borderWidthMm,
        borderColor: activeSpread.borderColor,
      })),
    }));
    notify('Đã đồng bộ chất liệu nền giấy và khoảng lề cho tất cả trang trong Album.');
  }, [activeSpread, commitProject, notify]);

  const handleApplyTemplate = useCallback(
    (templateId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? applyTemplateToSpread(sp, templateId, prev.customTemplates)
            : sp
        ),
      }));
      setSelectedSlotId(null);
    },
    [activeSpread.id, commitProject]
  );

  const handleSaveCurrentAsTemplate = useCallback(() => {
    const baseTpl = getTemplateById(activeSpread.templateId, customTemplates);
    const savedSlots = baseTpl.slots.map((slotDef) => ({
      ...slotDef,
      defaultMask: activeSpread.slots[slotDef.id]?.maskShape ?? slotDef.defaultMask,
    }));

    const newCustom: LayoutTemplate = {
      id: `custom-tpl-${Date.now()}`,
      name: `Mẫu Studio #${customTemplates.length + 1} (${savedSlots.length} ảnh)`,
      category: 'custom',
      isCustom: true,
      slotCount: savedSlots.length,
      slots: savedSlots,
    };

    commitProject((prev) => ({
      ...prev,
      customTemplates: [newCustom, ...(prev.customTemplates ?? [])],
    }));
    notify(`Đã lưu "${newCustom.name}" vào kho mẫu riêng của Studio.`);
  }, [activeSpread, commitProject, customTemplates, notify]);

  const handleDeleteCustomTemplate = useCallback(
    (templateId: string) => {
      commitProject((prev) => ({
        ...prev,
        customTemplates: (prev.customTemplates ?? []).filter((t) => t.id !== templateId),
      }));
      notify('Đã xóa mẫu riêng.');
    },
    [commitProject, notify]
  );

  const handleCycleLayout = useCallback(() => {
    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) =>
        sp.id === activeSpread.id
          ? cycleSpreadLayout(sp, photos, prev.sizeSpec, prev.customTemplates)
          : sp
      ),
    }));
    setSelectedSlotId(null);
  }, [activeSpread.id, commitProject, photos]);

  const insertTypoPresetAt = useCallback(
    (preset: TypoPreset, xPct: number, yPct: number) => {
      const dark = isDarkHex(activeSpread.backgroundColor);
      const newLayer: TextLayer = {
        id: `txt-${Date.now()}`,
        text: preset.mainText,
        subText: preset.subText,
        x: xPct,
        y: yPct,
        fontFamily: preset.fontFamily,
        subFontFamily: preset.subFontFamily ?? 'sans',
        fontSizePct: preset.fontSizePct,
        color: dark ? '#F4F5F7' : '#2B2825',
        align: 'center',
        letterSpacing: preset.letterSpacing,
        weight: 400,
        italic: Boolean(preset.italic),
        opacity: 1,
        rotation: 0,
        dividerStyle: preset.dividerStyle ?? 'none',
      };
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id ? { ...sp, textLayers: [...sp.textLayers, newLayer] } : sp
        ),
      }));
      setSelectedSlotId(null);
      setSelectedDecorId(null);
      setSelectedTextId(newLayer.id);
    },
    [activeSpread.backgroundColor, activeSpread.id, commitProject]
  );

  const handleDropTypoToCanvas = useCallback(
    (presetId: string, xPct: number, yPct: number) => {
      const preset = TYPO_PRESETS.find((t) => t.id === presetId);
      if (preset) insertTypoPresetAt(preset, xPct, yPct);
    },
    [insertTypoPresetAt]
  );

  const insertDecorPresetAt = useCallback(
    (preset: DecorPreset, xPct: number, yPct: number) => {
      const newDecor: DecorLayer = {
        id: `dec-${Date.now()}`,
        type: preset.type,
        x: xPct,
        y: yPct,
        widthPct: preset.defaultWidthPct,
        heightPct: preset.defaultHeightPct,
        color: preset.defaultColor,
        opacity: 0.85,
        rotation: 0,
      };
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? { ...sp, decorLayers: [...(sp.decorLayers ?? []), newDecor] }
            : sp
        ),
      }));
      setSelectedSlotId(null);
      setSelectedTextId(null);
      setSelectedDecorId(newDecor.id);
    },
    [activeSpread.id, commitProject]
  );

  const handleDropDecorToCanvas = useCallback(
    (presetId: string, xPct: number, yPct: number) => {
      const preset = DECOR_PRESETS.find((d) => d.id === presetId);
      if (preset) insertDecorPresetAt(preset, xPct, yPct);
    },
    [insertDecorPresetAt]
  );

  const handleAddTextLayer = useCallback(() => {
    const dark = isDarkHex(activeSpread.backgroundColor);
    const newLayer: TextLayer = {
      id: `txt-${Date.now()}`,
      text: 'KHOẢNH KHẮC ĐÁNG NHỚ',
      subText: '2026',
      x: 50,
      y: 86,
      fontFamily: 'serif',
      subFontFamily: 'sans',
      fontSizePct: 4.2,
      color: dark ? '#F4F5F7' : '#2B2825',
      align: 'center',
      letterSpacing: 14,
      weight: 400,
      italic: false,
      opacity: 1,
      rotation: 0,
      dividerStyle: 'line',
    };

    commitProject((prev) => ({
      ...prev,
      spreads: prev.spreads.map((sp) =>
        sp.id === activeSpread.id ? { ...sp, textLayers: [...sp.textLayers, newLayer] } : sp
      ),
    }));
    setSelectedSlotId(null);
    setSelectedDecorId(null);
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

  const handleUpdateDecorLayer = useCallback(
    (decorId: string, patch: Partial<DecorLayer>) => {
      setProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? {
                ...sp,
                decorLayers: (sp.decorLayers ?? []).map((d) =>
                  d.id === decorId ? { ...d, ...patch } : d
                ),
              }
            : sp
        ),
      }));
    },
    [activeSpread.id]
  );

  const handleDeleteDecorLayer = useCallback(
    (decorId: string) => {
      commitProject((prev) => ({
        ...prev,
        spreads: prev.spreads.map((sp) =>
          sp.id === activeSpread.id
            ? { ...sp, decorLayers: (sp.decorLayers ?? []).filter((d) => d.id !== decorId) }
            : sp
        ),
      }));
      setSelectedDecorId(null);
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
      backgroundTextureId: activeSpread.backgroundTextureId,
      backgroundImageSrc: activeSpread.backgroundImageSrc,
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
      decorLayers: [],
    };
    commitProject((prev) => ({
      ...prev,
      spreads: renumberSpreads([...prev.spreads, newSpread]),
    }));
    setActiveSpreadId(newId);
    setSelectedSlotId(null);
    setSelectedTextId(null);
    setSelectedDecorId(null);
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
      setSelectedDecorId(null);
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
      setSelectedDecorId(null);
      notify(`Auto Design AI đã dàn xong ${generated.length} tờ đôi theo concept đã chọn!`);
    },
    [commitProject, notify, photos, project.sizeSpec, usedPhotoCounts]
  );

  const handleSaveProjectFile = useCallback(() => {
    const payload = {
      version: 2,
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
            setSelectedDecorId(null);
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
      <TopBar
        onOpenSizeModal={() => setShowSizeModal(true)}
        onOpenAutoBuild={() => setShowAutoBuildModal(true)}
        onOpenFlipbook={() => setShowFlipbook(true)}
        onSaveProjectFile={handleSaveProjectFile}
        onOpenWindowsModal={() => setShowWindowsModal(true)}
        onOpenExportModal={() => setShowExportModal(true)}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar
          photos={photos}
          usedPhotoCounts={usedPhotoCounts}
          activeTemplateId={activeSpread.templateId}
          activeTextureId={activeSpread.backgroundTextureId}
          activeBgColor={activeSpread.backgroundColor}
          isActiveSpreadCover={Boolean(activeSpread.isCover)}
          customTemplates={customTemplates}
          onUploadFiles={handleUploadFiles}
          onDeletePhoto={handleDeletePhoto}
          onQuickAddPhotoToSpread={handleQuickAddPhotoToSpread}
          onApplyTemplate={handleApplyTemplate}
          onSaveCurrentAsTemplate={handleSaveCurrentAsTemplate}
          onDeleteCustomTemplate={handleDeleteCustomTemplate}
          onAddTypoPreset={(preset) => insertTypoPresetAt(preset, 50, 50)}
          onApplyPaperTexture={handleApplyPaperTexture}
          onUploadCustomBgImage={handleUploadCustomBgImage}
          onClearCustomBgImage={handleClearCustomBgImage}
          hasCustomBgImage={Boolean(activeSpread.backgroundImageSrc)}
          onAddDecorPreset={(preset) => insertDecorPresetAt(preset, 50, 50)}
          onOpenAutoBuild={() => setShowAutoBuildModal(true)}
          onLoadProjectFile={handleLoadProjectFile}
        />

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <SpreadCanvas
            spread={activeSpread}
            photos={photos}
            sizeSpec={project.sizeSpec}
            customTemplates={customTemplates}
            selectedSlotId={selectedSlotId}
            selectedTextId={selectedTextId}
            selectedDecorId={selectedDecorId}
            guides={guides}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onSelectSlot={setSelectedSlotId}
            onSelectText={setSelectedTextId}
            onSelectDecor={setSelectedDecorId}
            onDropPhotoToSlot={handleDropPhotoToSlot}
            onDropExternalFilesToSlot={handleDropExternalFilesToSlot}
            onDropTypoToCanvas={handleDropTypoToCanvas}
            onDropDecorToCanvas={handleDropDecorToCanvas}
            onSwapSlots={handleSwapSlots}
            onUpdateSlot={handleUpdateSlot}
            onClearSlot={handleClearSlot}
            onUpdateTextLayer={handleUpdateTextLayer}
            onUpdateDecorLayer={handleUpdateDecorLayer}
            onAddTextLayer={handleAddTextLayer}
            onCycleLayout={handleCycleLayout}
            onToggleGuide={(key) => setGuides((g) => ({ ...g, [key]: !g[key] }))}
          />

          <Filmstrip
            spreads={project.spreads}
            activeSpreadId={activeSpread.id}
            photos={photos}
            sizeSpec={project.sizeSpec}
            customTemplates={customTemplates}
            onSelectSpread={(id) => {
              setActiveSpreadId(id);
              setSelectedSlotId(null);
              setSelectedTextId(null);
              setSelectedDecorId(null);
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
          customTemplates={customTemplates}
          selectedSlotId={selectedSlotId}
          selectedTextId={selectedTextId}
          selectedDecorId={selectedDecorId}
          onUpdateSlot={handleUpdateSlot}
          onClearSlot={handleClearSlot}
          onUpdateSpread={handleUpdateSpread}
          onUpdateTextLayer={handleUpdateTextLayer}
          onDeleteTextLayer={handleDeleteTextLayer}
          onUpdateDecorLayer={handleUpdateDecorLayer}
          onDeleteDecorLayer={handleDeleteDecorLayer}
          onAddTextLayer={handleAddTextLayer}
          onApplyStyleToAllSpreads={handleApplyStyleToAllSpreads}
        />
      </div>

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
          defaultTitle="Trăm Năm Hạnh Phúc"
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
          customTemplates={customTemplates}
          onClose={() => setShowFlipbook(false)}
        />
      )}

      {showWindowsModal && (
        <WindowsPackageModal
          onClose={() => setShowWindowsModal(false)}
          onNotify={notify}
        />
      )}

      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 px-3 py-1.5 rounded-md bg-amber-950/90 border border-amber-600/50 text-[12px] font-medium text-amber-200 shadow-lg">
          Chế độ ngoại tuyến (Offline) — Ứng dụng vẫn hoạt động bình thường trên máy.
        </div>
      )}

      {toast && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#1F2430] border border-[#343C4E] shadow-xl text-[12.5px] font-medium text-[#F4F5F7]">
          {toast}
        </div>
      )}
    </div>
  );
}
