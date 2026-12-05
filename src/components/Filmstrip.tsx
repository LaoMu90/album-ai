import React, { useState } from 'react';
import { Plus, Copy, Trash2 } from 'lucide-react';
import { AlbumPhoto, AlbumSizeSpec, AlbumSpread, LayoutTemplate } from '../types/album';
import { getCssFilter, getTemplateById } from '../data/presets';
import { getTexturePreset } from '../data/creativeAssets';
import { computeSlotRect, getSpreadMetrics } from '../utils/printMetrics';

interface FilmstripProps {
  spreads: AlbumSpread[];
  activeSpreadId: string;
  photos: AlbumPhoto[];
  sizeSpec: AlbumSizeSpec;
  customTemplates: LayoutTemplate[];
  onSelectSpread: (spreadId: string) => void;
  onAddSpread: () => void;
  onDuplicateSpread: (spreadId: string) => void;
  onDeleteSpread: (spreadId: string) => void;
  onReorderSpreads: (fromIndex: number, toIndex: number) => void;
}

export const Filmstrip: React.FC<FilmstripProps> = ({
  spreads,
  activeSpreadId,
  photos,
  sizeSpec,
  customTemplates,
  onSelectSpread,
  onAddSpread,
  onDuplicateSpread,
  onDeleteSpread,
  onReorderSpreads,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const metrics = getSpreadMetrics(sizeSpec);
  const photoMap = new Map(photos.map((p) => [p.id, p]));
  const thumbHeight = 56;
  const thumbWidth = Math.round(thumbHeight * metrics.aspectRatio);

  return (
    <section
      aria-label="Danh sách trang Album"
      className="h-[112px] shrink-0 bg-[#15171C] border-t border-[#262A33] px-4 flex items-center gap-3 overflow-x-auto select-none"
    >
      {spreads.map((spread, index) => {
        const isActive = spread.id === activeSpreadId;
        const template = getTemplateById(spread.templateId, customTemplates);
        const texturePreset = getTexturePreset(spread.backgroundTextureId);
        const isDropTarget = overIndex === index && dragIndex !== null && dragIndex !== index;

        return (
          <div
            key={spread.id}
            draggable
            onDragStart={(e) => {
              setDragIndex(index);
              e.dataTransfer.setData('application/x-album-spread-index', String(index));
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (dragIndex !== null && overIndex !== index) {
                setOverIndex(index);
              }
            }}
            onDragLeave={() => {
              if (overIndex === index) setOverIndex(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const fromStr = e.dataTransfer.getData('application/x-album-spread-index');
              if (fromStr !== '') {
                const fromIdx = parseInt(fromStr, 10);
                if (!Number.isNaN(fromIdx) && fromIdx !== index) {
                  onReorderSpreads(fromIdx, index);
                }
              }
              setDragIndex(null);
              setOverIndex(null);
            }}
            onDragEnd={() => {
              setDragIndex(null);
              setOverIndex(null);
            }}
            onClick={() => onSelectSpread(spread.id)}
            className={`group relative shrink-0 flex flex-col items-center cursor-pointer transition-transform ${
              isDropTarget ? 'translate-x-1' : ''
            }`}
          >
            <div
              style={{
                width: `${thumbWidth}px`,
                height: `${thumbHeight}px`,
                background: spread.backgroundImageSrc
                  ? `url(${spread.backgroundImageSrc}) center / cover no-repeat`
                  : spread.backgroundTextureId && spread.backgroundTextureId !== 'none'
                    ? texturePreset.cssBackground
                    : spread.backgroundColor,
              }}
              className={`relative rounded-sm overflow-hidden transition-all ${
                isActive
                  ? 'ring-2 ring-[#2563EB] shadow-[0_0_0_3px_rgba(37,99,235,0.22)]'
                  : 'ring-1 ring-[#323744] hover:ring-[#586178]'
              } ${isDropTarget ? 'ring-2 ring-[#60A5FA]' : ''}`}
            >
              {template.slots.map((slotDef) => {
                const slotInst = spread.slots[slotDef.id];
                const photo = slotInst?.photoId ? photoMap.get(slotInst.photoId) : undefined;
                const rect = computeSlotRect(slotDef, spread, sizeSpec);
                const mask = slotInst?.maskShape ?? slotDef.defaultMask ?? 'rect';

                return (
                  <div
                    key={slotDef.id}
                    style={{
                      left: `${rect.left * 100}%`,
                      top: `${rect.top * 100}%`,
                      width: `${rect.width * 100}%`,
                      height: `${rect.height * 100}%`,
                      borderRadius:
                        mask === 'oval'
                          ? '50%'
                          : mask === 'arch'
                            ? '999px 999px 0 0'
                            : undefined,
                    }}
                    className={`absolute overflow-hidden ${photo ? '' : 'bg-black/15'}`}
                  >
                    {photo && slotInst && (
                      <img
                        src={photo.src}
                        alt=""
                        referrerPolicy="no-referrer"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: slotInst.fitMode,
                          objectPosition: `${50 - slotInst.offsetX}% ${50 - slotInst.offsetY}%`,
                          transform: `scale(${slotInst.scale}) rotate(${slotInst.rotation}deg)`,
                          filter: getCssFilter(slotInst.filter),
                        }}
                      />
                    )}
                  </div>
                );
              })}

              <div className="absolute inset-y-0 left-1/2 w-px bg-black/25 pointer-events-none" />

              <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  title="Nhân bản trang"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateSpread(spread.id);
                  }}
                  className="p-0.5 rounded bg-black/75 hover:bg-[#2563EB] text-white cursor-pointer"
                >
                  <Copy className="w-2.5 h-2.5" />
                </button>
                {spreads.length > 1 && (
                  <button
                    type="button"
                    title="Xóa trang"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSpread(spread.id);
                    }}
                    className="p-0.5 rounded bg-black/75 hover:bg-red-600 text-white cursor-pointer"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>

            <span
              className={`mt-1.5 text-[11px] font-medium tabular-nums whitespace-nowrap ${
                isActive ? 'text-[#F4F5F7]' : 'text-[#8B92A2] group-hover:text-[#D5D9E2]'
              }`}
            >
              {spread.title}
            </span>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onAddSpread}
        style={{ width: `${Math.max(88, Math.round(thumbWidth * 0.85))}px`, height: `${thumbHeight}px` }}
        className="shrink-0 mb-5 flex flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-[#363C4B] hover:border-[#2563EB] bg-[#111215] hover:bg-[#191D26] text-[#9BA1AE] hover:text-white transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span className="text-[11px] font-medium whitespace-nowrap">Thêm trang đôi</span>
      </button>
    </section>
  );
};
