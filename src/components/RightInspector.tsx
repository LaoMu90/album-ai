import React from 'react';
import {
  RotateCw,
  Trash2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Type,
  AlertTriangle,
  CheckCircle2,
  Info,
  RefreshCcw,
} from 'lucide-react';
import {
  AlbumPhoto,
  AlbumSizeSpec,
  AlbumSpread,
  PhotoFilter,
  SlotInstance,
  TextLayer,
} from '../types/album';
import { getTemplateById, PAPER_COLOR_SWATCHES, PHOTO_FILTERS } from '../data/presets';
import { evaluateSlotDpi } from '../utils/printMetrics';

interface RightInspectorProps {
  spread: AlbumSpread;
  photos: AlbumPhoto[];
  sizeSpec: AlbumSizeSpec;
  selectedSlotId: string | null;
  selectedTextId: string | null;
  onUpdateSlot: (slotId: string, patch: Partial<SlotInstance>) => void;
  onClearSlot: (slotId: string) => void;
  onUpdateSpread: (patch: Partial<AlbumSpread>) => void;
  onUpdateTextLayer: (textId: string, patch: Partial<TextLayer>) => void;
  onDeleteTextLayer: (textId: string) => void;
  onAddTextLayer: () => void;
  onApplyStyleToAllSpreads: () => void;
}

export const RightInspector: React.FC<RightInspectorProps> = ({
  spread,
  photos,
  sizeSpec,
  selectedSlotId,
  selectedTextId,
  onUpdateSlot,
  onClearSlot,
  onUpdateSpread,
  onUpdateTextLayer,
  onDeleteTextLayer,
  onAddTextLayer,
  onApplyStyleToAllSpreads,
}) => {
  const template = getTemplateById(spread.templateId);
  const selectedSlotDef = selectedSlotId
    ? template.slots.find((s) => s.id === selectedSlotId)
    : undefined;
  const selectedSlot = selectedSlotId ? spread.slots[selectedSlotId] : undefined;
  const selectedPhoto = selectedSlot?.photoId
    ? photos.find((p) => p.id === selectedSlot.photoId)
    : undefined;

  const selectedText = selectedTextId
    ? spread.textLayers.find((t) => t.id === selectedTextId)
    : undefined;

  const dpiEval =
    selectedPhoto && selectedSlotDef && selectedSlot
      ? evaluateSlotDpi(selectedPhoto, selectedSlotDef, selectedSlot, spread, sizeSpec)
      : null;

  return (
    <aside className="w-[276px] shrink-0 bg-[#17191E] border-l border-[#262A33] flex flex-col h-full overflow-y-auto select-none">
      {/* MODE 1: SELECTED TEXT LAYER */}
      {selectedText ? (
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between border-b border-[#262A33] pb-3">
            <h2 className="text-[13px] font-semibold text-[#F4F5F7]">Chỉnh sửa chữ tiêu đề</h2>
            <button
              type="button"
              onClick={() => onDeleteTextLayer(selectedText.id)}
              className="p-1.5 rounded text-[#FCA5A5] hover:bg-red-600/20 transition-colors cursor-pointer"
              title="Xóa lớp chữ này"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11.5px] font-medium text-[#9BA1AE] block">Nội dung chữ</label>
            <input
              type="text"
              value={selectedText.text}
              onChange={(e) => onUpdateTextLayer(selectedText.id, { text: e.target.value })}
              className="w-full px-2.5 py-2 text-[13px] bg-[#111215] border border-[#2D323E] focus:border-[#2563EB] rounded-md text-[#F4F5F7] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11.5px] font-medium text-[#9BA1AE] block">Kiểu chữ</label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onUpdateTextLayer(selectedText.id, { fontFamily: 'serif' })}
                className={`py-2 px-2 text-[13px] font-serif rounded border cursor-pointer transition-colors ${
                  selectedText.fontFamily === 'serif'
                    ? 'bg-[#202736] border-[#2563EB] text-white'
                    : 'bg-[#111215] border-[#262A33] text-[#9BA1AE]'
                }`}
              >
                Nghệ thuật Serif
              </button>
              <button
                type="button"
                onClick={() => onUpdateTextLayer(selectedText.id, { fontFamily: 'sans' })}
                className={`py-2 px-2 text-[12px] font-sans rounded border cursor-pointer transition-colors ${
                  selectedText.fontFamily === 'sans'
                    ? 'bg-[#202736] border-[#2563EB] text-white'
                    : 'bg-[#111215] border-[#262A33] text-[#9BA1AE]'
                }`}
              >
                Hiện đại Sans
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[11.5px]">
              <span className="text-[#9BA1AE]">Cỡ chữ</span>
              <span className="font-mono tabular-nums text-[#D8DCE6]">
                {selectedText.fontSizePct.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={1.4}
              max={12}
              step={0.2}
              value={selectedText.fontSizePct}
              onChange={(e) =>
                onUpdateTextLayer(selectedText.id, { fontSizePct: parseFloat(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[11.5px]">
              <span className="text-[#9BA1AE]">Giãn chữ (Tracking)</span>
              <span className="font-mono tabular-nums text-[#D8DCE6]">
                {selectedText.letterSpacing}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={45}
              step={1}
              value={selectedText.letterSpacing}
              onChange={(e) =>
                onUpdateTextLayer(selectedText.id, { letterSpacing: parseInt(e.target.value, 10) })
              }
              className="w-full studio-slider"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[11.5px] text-[#9BA1AE] block">Căn lề</span>
              <div className="flex bg-[#111215] border border-[#262A33] rounded-md p-0.5">
                {(
                  [
                    { id: 'left', icon: AlignLeft },
                    { id: 'center', icon: AlignCenter },
                    { id: 'right', icon: AlignRight },
                  ] as const
                ).map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateTextLayer(selectedText.id, { align: id })}
                    className={`flex-1 py-1.5 flex justify-center rounded cursor-pointer ${
                      selectedText.align === id
                        ? 'bg-[#252A36] text-white'
                        : 'text-[#7F8696] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-[11.5px] text-[#9BA1AE] block">Định dạng</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTextLayer(selectedText.id, {
                      weight: selectedText.weight === 600 ? 400 : 600,
                    })
                  }
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded border cursor-pointer ${
                    selectedText.weight === 600
                      ? 'bg-[#202736] border-[#2563EB] text-white'
                      : 'bg-[#111215] border-[#262A33] text-[#9BA1AE]'
                  }`}
                >
                  Đậm
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateTextLayer(selectedText.id, { italic: !selectedText.italic })
                  }
                  className={`flex-1 py-1.5 text-[12px] italic rounded border cursor-pointer ${
                    selectedText.italic
                      ? 'bg-[#202736] border-[#2563EB] text-white'
                      : 'bg-[#111215] border-[#262A33] text-[#9BA1AE]'
                  }`}
                >
                  Nghiêng
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11.5px] text-[#9BA1AE] block">Màu chữ</span>
            <div className="flex items-center gap-2">
              {['#1C1D21', '#6B6760', '#FFFFFF', '#E6DFD3', '#B08D57'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdateTextLayer(selectedText.id, { color: hex })}
                  style={{ backgroundColor: hex }}
                  className={`w-6 h-6 rounded border cursor-pointer ${
                    selectedText.color.toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-[#2563EB] border-white'
                      : 'border-[#3A404E]'
                  }`}
                />
              ))}
              <input
                type="color"
                value={selectedText.color}
                onChange={(e) => onUpdateTextLayer(selectedText.id, { color: e.target.value })}
                className="w-7 h-6 rounded bg-transparent cursor-pointer border-0"
              />
            </div>
          </div>
        </div>
      ) : selectedSlot && selectedPhoto ? (
        /* MODE 2: SELECTED PHOTO FRAME */
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between border-b border-[#262A33] pb-3">
            <h2 className="text-[13px] font-semibold text-[#F4F5F7]">Thuộc tính khung ảnh</h2>
            <button
              type="button"
              onClick={() => onClearSlot(selectedSlot.slotId)}
              className="text-[11.5px] text-[#FCA5A5] hover:text-red-300 cursor-pointer"
            >
              Gỡ ảnh
            </button>
          </div>

          {/* Real-time Print DPI Quality Check */}
          {dpiEval && (
            <div className="p-3 rounded-lg bg-[#121419] border border-[#262A33] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11.5px] text-[#9BA1AE]">Chất lượng in thực tế</span>
                <span
                  className={`inline-flex items-center gap-1 text-[12px] font-mono tabular-nums font-semibold ${
                    dpiEval.level === 'optimal'
                      ? 'text-[#34D399]'
                      : dpiEval.level === 'good'
                        ? 'text-[#FBBF24]'
                        : 'text-[#F87171]'
                  }`}
                >
                  {dpiEval.level === 'optimal' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : dpiEval.level === 'good' ? (
                    <Info className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {dpiEval.effectiveDpi} DPI
                </span>
              </div>
              <div className="text-[11px] text-[#C5CAD6]">{dpiEval.label}</div>
              <div className="text-[11px] text-[#7D8494] font-mono tabular-nums pt-1 border-t border-[#222630]">
                Ảnh gốc: {selectedPhoto.width}×{selectedPhoto.height} px · Khung in:{' '}
                {dpiEval.slotWidthMm}×{dpiEval.slotHeightMm} mm
              </div>
            </div>
          )}

          {/* Scale / Crop Zoom */}
          <div className="space-y-2">
            <div className="flex justify-between text-[11.5px]">
              <span className="text-[#9BA1AE]">Phóng to cắt cúp</span>
              <span className="font-mono tabular-nums text-[#D8DCE6]">
                {Math.round(selectedSlot.scale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={3}
              step={0.02}
              value={selectedSlot.scale}
              onChange={(e) =>
                onUpdateSlot(selectedSlot.slotId, { scale: parseFloat(e.target.value) })
              }
              className="w-full studio-slider"
            />
          </div>

          {/* Pan X / Y */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9BA1AE]">Dịch ngang</span>
                <span className="font-mono tabular-nums text-[#D8DCE6]">
                  {selectedSlot.offsetX}%
                </span>
              </div>
              <input
                type="range"
                min={-50}
                max={50}
                step={1}
                value={selectedSlot.offsetX}
                onChange={(e) =>
                  onUpdateSlot(selectedSlot.slotId, { offsetX: parseInt(e.target.value, 10) })
                }
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#9BA1AE]">Dịch dọc</span>
                <span className="font-mono tabular-nums text-[#D8DCE6]">
                  {selectedSlot.offsetY}%
                </span>
              </div>
              <input
                type="range"
                min={-50}
                max={50}
                step={1}
                value={selectedSlot.offsetY}
                onChange={(e) =>
                  onUpdateSlot(selectedSlot.slotId, { offsetY: parseInt(e.target.value, 10) })
                }
                className="w-full studio-slider"
              />
            </div>
          </div>

          {/* Fit Mode & Rotate */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateSlot(selectedSlot.slotId, {
                  fitMode: selectedSlot.fitMode === 'cover' ? 'contain' : 'cover',
                })
              }
              className="py-1.5 px-2.5 text-[12px] font-medium bg-[#121418] hover:bg-[#222630] border border-[#2D323E] rounded-md text-[#E5E8EE] cursor-pointer transition-colors"
            >
              {selectedSlot.fitMode === 'cover' ? 'Lấp đầy khung' : 'Vừa trọn ảnh'}
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateSlot(selectedSlot.slotId, {
                  rotation: (((selectedSlot.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                })
              }
              className="inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[12px] font-medium bg-[#121418] hover:bg-[#222630] border border-[#2D323E] rounded-md text-[#E5E8EE] cursor-pointer transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Xoay {selectedSlot.rotation}°</span>
            </button>
          </div>

          {/* Color Grading Preset */}
          <div className="space-y-2">
            <span className="text-[11.5px] font-medium text-[#9BA1AE] block">
              Bộ lọc màu sắc (Color Grade)
            </span>
            <div className="space-y-1">
              {PHOTO_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    onUpdateSlot(selectedSlot.slotId, { filter: f.id as PhotoFilter })
                  }
                  className={`w-full text-left px-2.5 py-1.5 text-[12px] rounded-md transition-colors cursor-pointer ${
                    selectedSlot.filter === f.id
                      ? 'bg-[#202736] text-white border border-[#2563EB]'
                      : 'bg-[#121418] text-[#A3A9B6] border border-transparent hover:bg-[#1E222B]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateSlot(selectedSlot.slotId, {
                scale: 1,
                offsetX: 0,
                offsetY: 0,
                rotation: 0,
                filter: 'none',
                fitMode: 'cover',
              })
            }
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-[12px] text-[#9BA1AE] hover:text-white bg-[#121418] border border-[#262A33] rounded-md cursor-pointer transition-colors"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>Đặt lại căn chỉnh khung</span>
          </button>
        </div>
      ) : (
        /* MODE 3: SPREAD LAYOUT SETTINGS */
        <div className="p-4 space-y-5">
          <div className="border-b border-[#262A33] pb-3">
            <h2 className="text-[13px] font-semibold text-[#F4F5F7]">Thiết kế trang đôi</h2>
            <p className="text-[11.5px] text-[#7D8494] mt-0.5">
              {spread.title} · {template.name}
            </p>
          </div>

          {/* Paper Background Swatches */}
          <div className="space-y-2">
            <span className="text-[11.5px] font-medium text-[#9BA1AE] block">
              Màu nền giấy Album
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PAPER_COLOR_SWATCHES.map((sw) => {
                const active = spread.backgroundColor.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => onUpdateSpread({ backgroundColor: sw.hex })}
                    className={`p-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[#2563EB] bg-[#202736]'
                        : 'border-[#262A33] bg-[#121418] hover:border-[#3D4454]'
                    }`}
                  >
                    <div
                      style={{ backgroundColor: sw.hex }}
                      className="w-full h-5 rounded-sm border border-white/15 mb-1"
                    />
                    <div className="text-[10.5px] text-[#C5CAD6] truncate">{sw.name}</div>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11.5px] text-[#8B92A2]">Màu tùy chỉnh</span>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="text-[11px] font-mono text-[#A3A9B6]">
                  {spread.backgroundColor.toUpperCase()}
                </span>
                <input
                  type="color"
                  value={spread.backgroundColor}
                  onChange={(e) => onUpdateSpread({ backgroundColor: e.target.value })}
                  className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Margin & Gap Sliders (in physical millimeters) */}
          <div className="space-y-4 pt-2 border-t border-[#262A33]">
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-[#9BA1AE]">Lề ngoài trang (Margin)</span>
                <span className="font-mono tabular-nums text-[#D8DCE6]">{spread.marginMm} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={35}
                step={1}
                value={spread.marginMm}
                onChange={(e) => onUpdateSpread({ marginMm: parseInt(e.target.value, 10) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-[#9BA1AE]">Khoảng cách ảnh (Gap)</span>
                <span className="font-mono tabular-nums text-[#D8DCE6]">{spread.gapMm} mm</span>
              </div>
              <input
                type="range"
                min={0}
                max={20}
                step={1}
                value={spread.gapMm}
                onChange={(e) => onUpdateSpread({ gapMm: parseInt(e.target.value, 10) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-[#9BA1AE]">Bo góc khung ảnh</span>
                <span className="font-mono tabular-nums text-[#D8DCE6]">
                  {spread.cornerRadiusMm} mm
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.5}
                value={spread.cornerRadiusMm}
                onChange={(e) =>
                  onUpdateSpread({ cornerRadiusMm: parseFloat(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-[#9BA1AE]">Viền khung ảnh</span>
                <span className="font-mono tabular-nums text-[#D8DCE6]">
                  {spread.borderWidthMm} mm
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={spread.borderWidthMm}
                onChange={(e) =>
                  onUpdateSpread({ borderWidthMm: parseFloat(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>
          </div>

          {/* Typography & Batch Actions */}
          <div className="space-y-2 pt-3 border-t border-[#262A33]">
            <button
              type="button"
              onClick={onAddTextLayer}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-[12px] font-medium bg-[#222630] hover:bg-[#2B303C] text-[#E5E8EE] rounded-md transition-colors cursor-pointer"
            >
              <Type className="w-3.5 h-3.5" />
              <span>Thêm chữ tiêu đề lên trang</span>
            </button>
            <button
              type="button"
              onClick={onApplyStyleToAllSpreads}
              className="w-full py-2 px-3 text-[12px] font-medium text-[#A3A9B6] hover:text-white bg-[#121418] border border-[#262A33] hover:border-[#3A4152] rounded-md transition-colors cursor-pointer"
            >
              Đồng bộ nền &amp; lề cho cả Album
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
