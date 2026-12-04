import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { AlbumPhoto, AlbumSizeSpec, AlbumSpread } from '../types/album';
import { getCssFilter, getTemplateById } from '../data/presets';
import { computeSlotRect, formatLength, getSpreadMetrics } from '../utils/printMetrics';

interface FlipbookPreviewModalProps {
  projectName: string;
  spreads: AlbumSpread[];
  initialIndex: number;
  photos: AlbumPhoto[];
  sizeSpec: AlbumSizeSpec;
  onClose: () => void;
}

export const FlipbookPreviewModal: React.FC<FlipbookPreviewModalProps> = ({
  projectName,
  spreads,
  initialIndex,
  photos,
  sizeSpec,
  onClose,
}) => {
  const [index, setIndex] = useState(Math.max(0, Math.min(initialIndex, spreads.length - 1)));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(spreads.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spreads.length, onClose]);

  const spread = spreads[index];
  if (!spread) return null;

  const metrics = getSpreadMetrics(sizeSpec);
  const template = getTemplateById(spread.templateId);
  const photoMap = new Map(photos.map((p) => [p.id, p]));

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0B0D]/95 flex flex-col select-none">
      {/* Minimal Header */}
      <div className="h-14 px-6 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3 text-[13px]">
          <span className="font-semibold text-white">{projectName}</span>
          <span className="text-[#6B7280]" aria-hidden="true">·</span>
          <span className="text-[#9BA1AE] font-mono tabular-nums">
            {spread.title} ({index + 1}/{spreads.length})
          </span>
          <span className="text-[#6B7280]" aria-hidden="true">·</span>
          <span className="text-[#7D8494] font-mono tabular-nums">
            {formatLength(metrics.spreadWidthMm, sizeSpec.unit)} ×{' '}
            {formatLength(metrics.spreadHeightMm, sizeSpec.unit)}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12.5px] font-medium text-[#D5D9E2] hover:text-white bg-white/10 hover:bg-white/15 rounded-md transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Đóng xem trước</span>
        </button>
      </div>

      {/* Main Spread Book View */}
      <div className="flex-1 flex items-center justify-center px-16 py-8 relative overflow-hidden">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="absolute left-5 p-3 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 text-white transition-colors cursor-pointer"
          aria-label="Trang trước"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          style={{
            aspectRatio: `${metrics.aspectRatio}`,
            backgroundColor: spread.backgroundColor,
          }}
          className="relative max-w-[82vw] max-h-[72vh] w-full shadow-[0_32px_90px_rgba(0,0,0,0.85)] ring-1 ring-white/15 overflow-hidden"
        >
          {template.slots.map((slotDef) => {
            const slotInst = spread.slots[slotDef.id];
            const photo = slotInst?.photoId ? photoMap.get(slotInst.photoId) : undefined;
            const rect = computeSlotRect(slotDef, spread, sizeSpec);

            return (
              <div
                key={slotDef.id}
                style={{
                  left: `${rect.left * 100}%`,
                  top: `${rect.top * 100}%`,
                  width: `${rect.width * 100}%`,
                  height: `${rect.height * 100}%`,
                  borderRadius: slotDef.fullBleed
                    ? '0px'
                    : `${(spread.cornerRadiusMm / metrics.spreadHeightMm) * 100}%`,
                }}
                className="absolute overflow-hidden"
              >
                {photo && slotInst && (
                  <img
                    src={photo.src}
                    alt={photo.name}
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

          {spread.textLayers.map((layer) => (
            <div
              key={layer.id}
              style={{
                left: `${layer.x}%`,
                top: `${layer.y}%`,
                transform:
                  layer.align === 'center'
                    ? 'translate(-50%, -50%)'
                    : layer.align === 'right'
                      ? 'translate(-100%, -50%)'
                      : 'translate(0, -50%)',
                fontFamily:
                  layer.fontFamily === 'serif' ? 'var(--font-serif)' : 'var(--font-sans)',
                fontSize: `clamp(12px, ${(layer.fontSizePct * 0.65).toFixed(2)}vh, 52px)`,
                color: layer.color,
                letterSpacing: `${layer.letterSpacing / 100}em`,
                fontWeight: layer.weight,
                fontStyle: layer.italic ? 'italic' : 'normal',
                textAlign: layer.align,
              }}
              className="absolute whitespace-nowrap"
            >
              {layer.text}
            </div>
          ))}

          {/* Realistic Book Spine Shadow */}
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-12 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.08) 42%, rgba(0,0,0,0.28) 50%, rgba(0,0,0,0.08) 58%, transparent 100%)',
            }}
          />
        </div>

        <button
          type="button"
          disabled={index === spreads.length - 1}
          onClick={() => setIndex((i) => Math.min(spreads.length - 1, i + 1))}
          className="absolute right-5 p-3 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-25 text-white transition-colors cursor-pointer"
          aria-label="Trang tiếp theo"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Page Indicator Strip */}
      <div className="h-14 px-6 flex items-center justify-center gap-2 border-t border-white/10">
        {spreads.map((sp, i) => (
          <button
            key={sp.id}
            type="button"
            onClick={() => setIndex(i)}
            className={`px-3 py-1 text-[12px] rounded transition-colors cursor-pointer whitespace-nowrap ${
              i === index
                ? 'bg-[#2563EB] text-white font-medium'
                : 'text-[#8B92A2] hover:text-white hover:bg-white/10'
            }`}
          >
            {sp.title}
          </button>
        ))}
      </div>
    </div>
  );
};
