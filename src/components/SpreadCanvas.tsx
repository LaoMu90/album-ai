import React, { useEffect, useRef, useState } from 'react';
import {
  Undo2,
  Redo2,
  Shuffle,
  Type,
  ZoomIn,
  ZoomOut,
  Maximize,
  Eye,
  AlertTriangle,
  Move,
  RotateCw,
  Trash2,
  Image as ImageIcon,
  ArrowLeftRight,
} from 'lucide-react';
import {
  AlbumPhoto,
  AlbumSizeSpec,
  AlbumSpread,
  CanvasGuideOptions,
  DecorLayer,
  LayoutTemplate,
  SlotInstance,
  SlotMaskShape,
  TextLayer,
} from '../types/album';
import { getCssFilter, getTemplateById } from '../data/presets';
import { getTexturePreset } from '../data/creativeAssets';
import {
  computeSlotRect,
  evaluateSlotDpi,
  formatLength,
  getSpreadMetrics,
} from '../utils/printMetrics';
import { DecorSvg } from './DecorSvg';

interface SpreadCanvasProps {
  spread: AlbumSpread;
  photos: AlbumPhoto[];
  sizeSpec: AlbumSizeSpec;
  customTemplates: LayoutTemplate[];
  selectedSlotId: string | null;
  selectedTextId: string | null;
  selectedDecorId: string | null;
  guides: CanvasGuideOptions;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSelectSlot: (slotId: string | null) => void;
  onSelectText: (textId: string | null) => void;
  onSelectDecor: (decorId: string | null) => void;
  onDropPhotoToSlot: (slotId: string, photoId: string) => void;
  onDropExternalFilesToSlot: (slotId: string, files: FileList) => void;
  onDropTypoToCanvas: (presetId: string, xPct: number, yPct: number) => void;
  onDropDecorToCanvas: (presetId: string, xPct: number, yPct: number) => void;
  onSwapSlots: (sourceSlotId: string, targetSlotId: string) => void;
  onUpdateSlot: (slotId: string, patch: Partial<SlotInstance>) => void;
  onClearSlot: (slotId: string) => void;
  onUpdateTextLayer: (textId: string, patch: Partial<TextLayer>) => void;
  onUpdateDecorLayer: (decorId: string, patch: Partial<DecorLayer>) => void;
  onAddTextLayer: () => void;
  onCycleLayout: () => void;
  onToggleGuide: (key: keyof CanvasGuideOptions) => void;
}

function getSlotBorderRadius(
  maskShape: SlotMaskShape | undefined,
  fullBleed: boolean | undefined,
  cornerRadiusPx: number,
  widthPx: number
): string {
  if (fullBleed && (!maskShape || maskShape === 'rect')) return '0px';
  if (maskShape === 'arch') {
    const r = Math.round(widthPx / 2);
    return `${r}px ${r}px 0px 0px`;
  }
  if (maskShape === 'oval') {
    return '50%';
  }
  if (maskShape === 'rounded') {
    return `${Math.max(12, cornerRadiusPx)}px`;
  }
  return `${cornerRadiusPx}px`;
}

export const SpreadCanvas: React.FC<SpreadCanvasProps> = ({
  spread,
  photos,
  sizeSpec,
  customTemplates,
  selectedSlotId,
  selectedTextId,
  selectedDecorId,
  guides,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSelectSlot,
  onSelectText,
  onSelectDecor,
  onDropPhotoToSlot,
  onDropExternalFilesToSlot,
  onDropTypoToCanvas,
  onDropDecorToCanvas,
  onSwapSlots,
  onUpdateSlot,
  onClearSlot,
  onUpdateTextLayer,
  onUpdateDecorLayer,
  onAddTextLayer,
  onCycleLayout,
  onToggleGuide,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const spreadBoxRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 820, height: 520 });
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [dragOverSlotId, setDragOverSlotId] = useState<string | null>(null);

  const panStateRef = useRef<{
    slotId: string;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
    slotWidthPx: number;
    slotHeightPx: number;
  } | null>(null);

  const textDragRef = useRef<{
    textId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const decorDragRef = useRef<{
    decorId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setStageSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const metrics = getSpreadMetrics(sizeSpec);
  const template = getTemplateById(spread.templateId, customTemplates);
  const photoMap = new Map(photos.map((p) => [p.id, p]));
  const texturePreset = getTexturePreset(spread.backgroundTextureId);

  const padX = 64;
  const padY = 64;
  const availW = Math.max(240, stageSize.width - padX);
  const availH = Math.max(180, stageSize.height - padY);

  let baseW = availW;
  let baseH = baseW / metrics.aspectRatio;
  if (baseH > availH) {
    baseH = availH;
    baseW = baseH * metrics.aspectRatio;
  }

  const displayW = Math.round(baseW * (zoomPct / 100));
  const displayH = Math.round(baseH * (zoomPct / 100));
  const pxPerMm = displayW / metrics.spreadWidthMm;

  const bleedPx = sizeSpec.bleedMm * pxPerMm;
  const safeZonePx = 10 * pxPerMm;

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (panStateRef.current) {
        const st = panStateRef.current;
        const dx = e.clientX - st.startX;
        const dy = e.clientY - st.startY;
        const sensitivityX = 100 / Math.max(80, st.slotWidthPx);
        const sensitivityY = 100 / Math.max(80, st.slotHeightPx);
        const nextX = Math.max(-50, Math.min(50, Math.round(st.origOffsetX + dx * sensitivityX)));
        const nextY = Math.max(-50, Math.min(50, Math.round(st.origOffsetY + dy * sensitivityY)));
        onUpdateSlot(st.slotId, { offsetX: nextX, offsetY: nextY });
      } else if (textDragRef.current && spreadBoxRef.current) {
        const td = textDragRef.current;
        const rect = spreadBoxRef.current.getBoundingClientRect();
        const dxPct = ((e.clientX - td.startX) / Math.max(1, rect.width)) * 100;
        const dyPct = ((e.clientY - td.startY) / Math.max(1, rect.height)) * 100;
        const nextX = Math.max(4, Math.min(96, Math.round((td.origX + dxPct) * 10) / 10));
        const nextY = Math.max(4, Math.min(96, Math.round((td.origY + dyPct) * 10) / 10));
        onUpdateTextLayer(td.textId, { x: nextX, y: nextY });
      } else if (decorDragRef.current && spreadBoxRef.current) {
        const dd = decorDragRef.current;
        const rect = spreadBoxRef.current.getBoundingClientRect();
        const dxPct = ((e.clientX - dd.startX) / Math.max(1, rect.width)) * 100;
        const dyPct = ((e.clientY - dd.startY) / Math.max(1, rect.height)) * 100;
        const nextX = Math.max(2, Math.min(98, Math.round((dd.origX + dxPct) * 10) / 10));
        const nextY = Math.max(2, Math.min(98, Math.round((dd.origY + dyPct) * 10) / 10));
        onUpdateDecorLayer(dd.decorId, { x: nextX, y: nextY });
      }
    };

    const handleMouseUp = () => {
      panStateRef.current = null;
      textDragRef.current = null;
      decorDragRef.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [onUpdateSlot, onUpdateTextLayer, onUpdateDecorLayer]);

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!spreadBoxRef.current) return;
    const rect = spreadBoxRef.current.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(8, Math.min(92, Math.round(((e.clientY - rect.top) / rect.height) * 100)));

    const typoId = e.dataTransfer.getData('application/x-album-typo');
    if (typoId) {
      onDropTypoToCanvas(typoId, xPct, yPct);
      return;
    }

    const decorId = e.dataTransfer.getData('application/x-album-decor');
    if (decorId) {
      onDropDecorToCanvas(decorId, xPct, yPct);
    }
  };

  const spreadBgStyle: React.CSSProperties = {
    width: `${displayW}px`,
    height: `${displayH}px`,
    background: spread.backgroundImageSrc
      ? `url(${spread.backgroundImageSrc}) center / cover no-repeat`
      : spread.backgroundTextureId && spread.backgroundTextureId !== 'none'
        ? texturePreset.cssBackground
        : spread.backgroundColor,
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-[#111215] relative">
      {/* Workspace Precision Toolbar */}
      <div className="h-11 shrink-0 bg-[#16181D] border-b border-[#262A33] px-4 flex items-center justify-between gap-4 select-none">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Hoàn tác (Ctrl+Z)"
            className="p-1.5 rounded text-[#A3A9B6] hover:text-white hover:bg-[#242832] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            title="Làm lại (Ctrl+Y)"
            className="p-1.5 rounded text-[#A3A9B6] hover:text-white hover:bg-[#242832] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="w-px h-4 bg-[#2A2E38] mx-1.5" />

          <button
            type="button"
            onClick={onCycleLayout}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-[#D8DCE6] bg-[#20232B] hover:bg-[#2A2E38] border border-[#2F3440] rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>Đổi mẫu nhanh</span>
          </button>

          <button
            type="button"
            onClick={onAddTextLayer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium text-[#D8DCE6] bg-[#20232B] hover:bg-[#2A2E38] border border-[#2F3440] rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            <Type className="w-3.5 h-3.5 text-[#A3A9B6]" />
            <span>Thêm chữ</span>
          </button>
        </div>

        {/* Print Spec Readout */}
        <div className="hidden xl:flex items-center gap-2 text-[12px] text-[#8B92A2] font-mono tabular-nums">
          <span className="text-[#D8DCE6] font-sans font-medium">{spread.title}</span>
          <span aria-hidden="true">·</span>
          <span>
            {formatLength(metrics.spreadWidthMm, sizeSpec.unit)} ×{' '}
            {formatLength(metrics.spreadHeightMm, sizeSpec.unit)}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {metrics.trimPixelWidth}×{metrics.trimPixelHeight} px
          </span>
          <span aria-hidden="true">·</span>
          <span>{sizeSpec.dpi} DPI</span>
        </div>

        {/* Guides & Zoom */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#111215] p-0.5 rounded-md border border-[#262A33]">
            <button
              type="button"
              onClick={() => onToggleGuide('showBleed')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                guides.showBleed ? 'bg-[#262B36] text-[#F4F5F7]' : 'text-[#7F8696] hover:text-[#D5D9E2]'
              }`}
            >
              Vùng xén
            </button>
            <button
              type="button"
              onClick={() => onToggleGuide('showSpine')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                guides.showSpine ? 'bg-[#262B36] text-[#F4F5F7]' : 'text-[#7F8696] hover:text-[#D5D9E2]'
              }`}
            >
              Đường gáy
            </button>
            <button
              type="button"
              onClick={() => onToggleGuide('showDpiBadges')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                guides.showDpiBadges
                  ? 'bg-[#262B36] text-[#F4F5F7]'
                  : 'text-[#7F8696] hover:text-[#D5D9E2]'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>DPI</span>
            </button>
          </div>

          <div className="flex items-center gap-1 text-[12px] font-mono tabular-nums text-[#A3A9B6]">
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.max(50, z - 15))}
              title="Thu nhỏ"
              className="p-1 rounded hover:bg-[#242832] hover:text-white cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center">{zoomPct}%</span>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.min(180, z + 15))}
              title="Phóng to"
              className="p-1 rounded hover:bg-[#242832] hover:text-white cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPct(100)}
              title="Vừa khung nhìn"
              className="p-1 rounded hover:bg-[#242832] hover:text-white cursor-pointer"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Centered Studio Pasteboard */}
      <div
        ref={stageRef}
        onClick={() => {
          onSelectSlot(null);
          onSelectText(null);
          onSelectDecor(null);
        }}
        className="flex-1 overflow-auto flex items-center justify-center p-6 relative"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.035) 1px, transparent 0)',
          backgroundSize: '20px 20px',
        }}
      >
        <div
          ref={spreadBoxRef}
          style={spreadBgStyle}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleCanvasDrop}
          className="relative shrink-0 shadow-[0_24px_70px_rgba(0,0,0,0.65)] ring-1 ring-white/10 select-none"
        >
          {/* Photo Slots */}
          {template.slots.map((slotDef) => {
            const slotInst = spread.slots[slotDef.id] ?? {
              slotId: slotDef.id,
              photoId: null,
              scale: 1,
              offsetX: 0,
              offsetY: 0,
              rotation: 0,
              filter: 'none' as const,
              fitMode: 'cover' as const,
              maskShape: slotDef.defaultMask ?? 'rect',
            };
            const photo = slotInst.photoId ? photoMap.get(slotInst.photoId) : undefined;
            const rect = computeSlotRect(slotDef, spread, sizeSpec);
            const isSelected = selectedSlotId === slotDef.id;
            const isDragOver = dragOverSlotId === slotDef.id;

            const leftPx = rect.left * displayW;
            const topPx = rect.top * displayH;
            const widthPx = rect.width * displayW;
            const heightPx = rect.height * displayH;
            const cornerRadiusPx = slotDef.fullBleed ? 0 : spread.cornerRadiusMm * pxPerMm;
            const borderPx = slotDef.fullBleed ? 0 : spread.borderWidthMm * pxPerMm;
            const effectiveMask = slotInst.maskShape ?? slotDef.defaultMask ?? 'rect';
            const borderRadiusCss = getSlotBorderRadius(
              effectiveMask,
              slotDef.fullBleed,
              cornerRadiusPx,
              widthPx
            );

            const dpiEval = photo
              ? evaluateSlotDpi(photo, slotDef, slotInst, spread, sizeSpec)
              : null;

            return (
              <div
                key={slotDef.id}
                draggable={Boolean(photo) && !isSelected}
                onDragStart={(e) => {
                  if (!photo || isSelected) return;
                  e.dataTransfer.setData('application/x-album-slot', slotDef.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'copy';
                  if (dragOverSlotId !== slotDef.id) setDragOverSlotId(slotDef.id);
                }}
                onDragLeave={() => {
                  if (dragOverSlotId === slotDef.id) setDragOverSlotId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverSlotId(null);

                  // Let Typo/Decor drops bubble to canvas handler!
                  if (
                    e.dataTransfer.getData('application/x-album-typo') ||
                    e.dataTransfer.getData('application/x-album-decor')
                  ) {
                    return;
                  }

                  e.stopPropagation();

                  const sourceSlotId = e.dataTransfer.getData('application/x-album-slot');
                  if (sourceSlotId && sourceSlotId !== slotDef.id) {
                    onSwapSlots(sourceSlotId, slotDef.id);
                    onSelectSlot(slotDef.id);
                    return;
                  }

                  const droppedPhotoId = e.dataTransfer.getData('application/x-album-photo');
                  if (droppedPhotoId) {
                    onDropPhotoToSlot(slotDef.id, droppedPhotoId);
                    onSelectSlot(slotDef.id);
                    return;
                  }

                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    onDropExternalFilesToSlot(slotDef.id, e.dataTransfer.files);
                    onSelectSlot(slotDef.id);
                  }
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectText(null);
                  onSelectDecor(null);
                  onSelectSlot(slotDef.id);
                }}
                onMouseDown={(e) => {
                  if (!photo || !isSelected || e.button !== 0) return;
                  e.stopPropagation();
                  panStateRef.current = {
                    slotId: slotDef.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origOffsetX: slotInst.offsetX,
                    origOffsetY: slotInst.offsetY,
                    slotWidthPx: widthPx,
                    slotHeightPx: heightPx,
                  };
                }}
                onWheel={(e) => {
                  if (!photo || !isSelected) return;
                  e.preventDefault();
                  e.stopPropagation();
                  const delta = e.deltaY < 0 ? 0.08 : -0.08;
                  const nextScale = Math.max(
                    1,
                    Math.min(3, Math.round((slotInst.scale + delta) * 100) / 100)
                  );
                  onUpdateSlot(slotDef.id, { scale: nextScale });
                }}
                style={{
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${widthPx}px`,
                  height: `${heightPx}px`,
                  borderRadius: borderRadiusCss,
                  border:
                    borderPx > 0 ? `${Math.max(1, borderPx)}px solid ${spread.borderColor}` : undefined,
                }}
                className={`absolute overflow-hidden transition-shadow ${
                  photo
                    ? isSelected
                      ? 'cursor-grab active:cursor-grabbing ring-2 ring-[#2563EB] z-20'
                      : 'cursor-pointer hover:ring-1 hover:ring-[#60A5FA]/80 z-10'
                    : 'bg-[#E5E7EB]/60 border border-dashed border-[#9CA3AF] flex items-center justify-center cursor-pointer z-10'
                } ${isDragOver ? 'ring-2 ring-[#3B82F6] bg-[#2563EB]/20 z-30' : ''}`}
              >
                {photo ? (
                  <>
                    <img
                      src={photo.src}
                      alt={photo.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: slotInst.fitMode,
                        objectPosition: `${50 - slotInst.offsetX}% ${50 - slotInst.offsetY}%`,
                        transform: `scale(${slotInst.scale}) rotate(${slotInst.rotation}deg)`,
                        filter: getCssFilter(slotInst.filter),
                      }}
                      className="pointer-events-none select-none transition-transform duration-75"
                    />

                    {guides.showDpiBadges && dpiEval && (
                      <div
                        className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums font-medium flex items-center gap-1 pointer-events-none ${
                          dpiEval.level === 'optimal'
                            ? 'bg-black/75 text-[#34D399]'
                            : dpiEval.level === 'good'
                              ? 'bg-black/75 text-[#FBBF24]'
                              : 'bg-[#7F1D1D]/90 text-[#FECACA]'
                        }`}
                      >
                        {dpiEval.level === 'low' && <AlertTriangle className="w-2.5 h-2.5" />}
                        <span>{dpiEval.effectiveDpi} DPI</span>
                      </div>
                    )}

                    {isSelected && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        className="absolute top-2 right-2 flex items-center gap-1 bg-[#14161B]/92 border border-[#323745] rounded-md p-1 shadow-lg z-30"
                      >
                        <div
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData('application/x-album-slot', slotDef.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          title="Kéo nút này sang khung khác để đổi chỗ hai ảnh"
                          className="p-1 text-[#C5CAD6] hover:text-white hover:bg-[#2A2E38] rounded cursor-grab"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </div>
                        <button
                          type="button"
                          title="Xoay ảnh 90°"
                          onClick={() =>
                            onUpdateSlot(slotDef.id, {
                              rotation: (((slotInst.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                            })
                          }
                          className="p-1 text-[#C5CAD6] hover:text-white hover:bg-[#2A2E38] rounded cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Xóa ảnh khỏi khung"
                          onClick={() => onClearSlot(slotDef.id)}
                          className="p-1 text-[#FCA5A5] hover:text-white hover:bg-red-600/80 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {isSelected && (
                      <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-[#E5E8EE] flex items-center gap-1 pointer-events-none">
                        <Move className="w-2.5 h-2.5" />
                        <span>Kéo để căn bố cục · Cuộn để zoom</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                    <ImageIcon className="w-5 h-5 text-[#6B7280] mb-1" />
                    <span className="text-[11px] font-medium text-[#4B5563]">
                      Kéo thả ảnh vào đây
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {/* Creative Decorative Vector Layers */}
          {(spread.decorLayers ?? []).map((decor) => {
            const isSelected = selectedDecorId === decor.id;
            return (
              <div
                key={decor.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSlot(null);
                  onSelectText(null);
                  onSelectDecor(decor.id);
                }}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onSelectSlot(null);
                  onSelectText(null);
                  onSelectDecor(decor.id);
                  decorDragRef.current = {
                    decorId: decor.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: decor.x,
                    origY: decor.y,
                  };
                }}
                style={{
                  left: `${decor.x}%`,
                  top: `${decor.y}%`,
                  width: `${decor.widthPct}%`,
                  height: `${decor.heightPct}%`,
                  transform: `translate(-50%, -50%) rotate(${decor.rotation}deg)`,
                  opacity: decor.opacity,
                }}
                className={`absolute z-25 cursor-move ${
                  isSelected
                    ? 'ring-1 ring-[#2563EB] bg-[#2563EB]/5'
                    : 'hover:ring-1 hover:ring-[#60A5FA]/50'
                }`}
              >
                <DecorSvg type={decor.type} color={decor.color} className="w-full h-full pointer-events-none" />
              </div>
            );
          })}

          {/* Editable Typography / Tizino Typo Lockups */}
          {spread.textLayers.map((layer) => {
            const isSelected = selectedTextId === layer.id;
            const fontSizePx = Math.max(11, (layer.fontSizePct / 100) * displayH);
            const subFontSizePx = Math.max(8, fontSizePx * 0.34);

            return (
              <div
                key={layer.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectSlot(null);
                  onSelectDecor(null);
                  onSelectText(layer.id);
                }}
                onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  onSelectSlot(null);
                  onSelectDecor(null);
                  onSelectText(layer.id);
                  textDragRef.current = {
                    textId: layer.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: layer.x,
                    origY: layer.y,
                  };
                }}
                style={{
                  left: `${layer.x}%`,
                  top: `${layer.y}%`,
                  transform: `${
                    layer.align === 'center'
                      ? 'translate(-50%, -50%)'
                      : layer.align === 'right'
                        ? 'translate(-100%, -50%)'
                        : 'translate(0, -50%)'
                  } rotate(${layer.rotation ?? 0}deg)`,
                  color: layer.color,
                  opacity: layer.opacity ?? 1,
                  textAlign: layer.align,
                }}
                className={`absolute z-30 whitespace-nowrap px-3 py-1.5 cursor-move transition-shadow ${
                  isSelected
                    ? 'ring-1 ring-[#2563EB] bg-[#2563EB]/10 rounded-sm'
                    : 'hover:ring-1 hover:ring-[#60A5FA]/60 rounded-sm'
                }`}
              >
                <div
                  style={{
                    fontFamily:
                      layer.fontFamily === 'script'
                        ? 'var(--font-script)'
                        : layer.fontFamily === 'serif'
                          ? 'var(--font-serif)'
                          : 'var(--font-sans)',
                    fontSize: `${fontSizePx}px`,
                    letterSpacing: `${layer.letterSpacing / 100}em`,
                    fontWeight: layer.weight,
                    fontStyle: layer.italic ? 'italic' : 'normal',
                    lineHeight: 1.15,
                  }}
                >
                  {layer.text || 'Chữ tiêu đề'}
                </div>

                {layer.dividerStyle && layer.dividerStyle !== 'none' && (
                  <div
                    className="my-1.5 flex items-center gap-2 opacity-75"
                    style={{
                      justifyContent:
                        layer.align === 'left'
                          ? 'flex-start'
                          : layer.align === 'right'
                            ? 'flex-end'
                            : 'center',
                    }}
                  >
                    <span
                      style={{ backgroundColor: layer.color, width: `${Math.max(18, fontSizePx * 0.9)}px` }}
                      className="h-px block"
                    />
                    {layer.dividerStyle === 'diamond' && (
                      <span
                        style={{ borderColor: layer.color }}
                        className="w-1.5 h-1.5 rotate-45 border block"
                      />
                    )}
                    <span
                      style={{ backgroundColor: layer.color, width: `${Math.max(18, fontSizePx * 0.9)}px` }}
                      className="h-px block"
                    />
                  </div>
                )}

                {layer.subText && (
                  <div
                    style={{
                      fontFamily:
                        layer.subFontFamily === 'serif'
                          ? 'var(--font-serif)'
                          : 'var(--font-sans)',
                      fontSize: `${subFontSizePx}px`,
                      letterSpacing: '0.22em',
                      opacity: 0.84,
                    }}
                    className="mt-1"
                  >
                    {layer.subText}
                  </div>
                )}
              </div>
            );
          })}

          {/* Center Book Spine Realistic Crease */}
          {guides.showSpine && (
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 pointer-events-none z-40 flex items-stretch justify-center">
              <div
                className="w-full h-full"
                style={{
                  background:
                    sizeSpec.binding === 'layflat'
                      ? 'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.06) 46%, rgba(0,0,0,0.18) 50%, rgba(0,0,0,0.06) 54%, transparent 100%)'
                      : 'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.12) 38%, rgba(0,0,0,0.34) 50%, rgba(0,0,0,0.12) 62%, transparent 100%)',
                }}
              />
              <div className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#60A5FA]/50" />
            </div>
          )}

          {/* Print Bleed & Safe Zone Guides */}
          {guides.showBleed && (
            <>
              <div
                style={{
                  top: `${-bleedPx}px`,
                  left: `${-bleedPx}px`,
                  right: `${-bleedPx}px`,
                  bottom: `${-bleedPx}px`,
                }}
                className="absolute border border-dashed border-rose-500/70 pointer-events-none z-40"
              >
                <span className="absolute -top-4 left-0 text-[10px] font-mono text-rose-400">
                  Tràn lề +{sizeSpec.bleedMm}mm
                </span>
              </div>

              {guides.showSafeZone && (
                <div
                  style={{
                    top: `${safeZonePx}px`,
                    left: `${safeZonePx}px`,
                    right: `${safeZonePx}px`,
                    bottom: `${safeZonePx}px`,
                  }}
                  className="absolute border border-dashed border-sky-400/50 pointer-events-none z-40"
                />
              )}
            </>
          )}

          <div className="absolute -bottom-6 inset-x-0 flex items-center justify-between text-[11px] text-[#7D8494] pointer-events-none font-mono">
            <span>{spread.isCover ? 'Bìa sau' : 'Trang trái'}</span>
            <span className="text-[#5C6373]">
              {sizeSpec.binding === 'layflat' ? 'Gáy mở phẳng 180°' : 'Gáy keo Photobook'}
            </span>
            <span>{spread.isCover ? 'Bìa trước' : 'Trang phải'}</span>
          </div>
        </div>
      </div>
    </main>
  );
};
