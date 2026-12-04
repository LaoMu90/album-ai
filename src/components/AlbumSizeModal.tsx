import React, { useState } from 'react';
import { X, Check, Ruler } from 'lucide-react';
import { AlbumSizeSpec, BindingType, MeasurementUnit } from '../types/album';
import { ALBUM_SIZE_PRESETS } from '../data/presets';
import {
  convertFromMm,
  convertToMm,
  formatLength,
  getSpreadMetrics,
} from '../utils/printMetrics';

interface AlbumSizeModalProps {
  currentSpec: AlbumSizeSpec;
  onApply: (nextSpec: AlbumSizeSpec) => void;
  onClose: () => void;
}

export const AlbumSizeModal: React.FC<AlbumSizeModalProps> = ({
  currentSpec,
  onApply,
  onClose,
}) => {
  const [unit, setUnit] = useState<MeasurementUnit>(currentSpec.unit);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(currentSpec.id);
  const [pageWidthVal, setPageWidthVal] = useState<string>(
    String(convertFromMm(currentSpec.pageWidthMm, currentSpec.unit))
  );
  const [pageHeightVal, setPageHeightVal] = useState<string>(
    String(convertFromMm(currentSpec.pageHeightMm, currentSpec.unit))
  );
  const [dpi, setDpi] = useState<number>(currentSpec.dpi);
  const [bleedMm, setBleedMm] = useState<number>(currentSpec.bleedMm);
  const [binding, setBinding] = useState<BindingType>(currentSpec.binding);

  const parsedWmm = Math.max(100, Math.min(600, convertToMm(parseFloat(pageWidthVal) || 30, unit)));
  const parsedHmm = Math.max(100, Math.min(600, convertToMm(parseFloat(pageHeightVal) || 30, unit)));

  const draftSpec: AlbumSizeSpec = {
    id: selectedPresetId,
    name:
      selectedPresetId === 'custom'
        ? `Tùy chỉnh ${formatLength(parsedWmm, unit)} × ${formatLength(parsedHmm, unit)}`
        : ALBUM_SIZE_PRESETS.find((p) => p.id === selectedPresetId)?.name ?? currentSpec.name,
    description: 'Cấu hình khổ in độ phân giải cao',
    pageWidthMm: Math.round(parsedWmm * 10) / 10,
    pageHeightMm: Math.round(parsedHmm * 10) / 10,
    dpi,
    bleedMm,
    binding,
    unit,
  };

  const metrics = getSpreadMetrics(draftSpec);

  const handleSelectPreset = (preset: AlbumSizeSpec) => {
    setSelectedPresetId(preset.id);
    setPageWidthVal(String(convertFromMm(preset.pageWidthMm, unit)));
    setPageHeightVal(String(convertFromMm(preset.pageHeightMm, unit)));
    setBinding(preset.binding);
    setBleedMm(preset.bleedMm);
  };

  const handleUnitChange = (nextUnit: MeasurementUnit) => {
    setPageWidthVal(String(convertFromMm(parsedWmm, nextUnit)));
    setPageHeightVal(String(convertFromMm(parsedHmm, nextUnit)));
    setUnit(nextUnit);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[780px] bg-[#181A20] border border-[#2C313D] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#262A33] flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#F4F5F7]">
              Cấu hình khổ Album &amp; Độ phân giải in ấn
            </h2>
            <p className="text-[12.5px] text-[#8B92A2] mt-0.5">
              Chọn kích thước tiêu chuẩn nhà in hoặc nhập kích thước tùy chỉnh độ phân giải cao.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#8B92A2] hover:text-white hover:bg-[#262A33] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Standard Presets */}
          <div className="md:col-span-7 space-y-2.5">
            <div className="text-[12px] font-semibold text-[#C5CAD6] mb-2">
              Kích thước chuẩn Phòng Lab &amp; Photobook
            </div>
            <div className="space-y-2">
              {ALBUM_SIZE_PRESETS.map((preset) => {
                const isSelected = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#1D2536] border-[#2563EB]'
                        : 'bg-[#13151A] border-[#262A33] hover:border-[#3D4454]'
                    }`}
                  >
                    <div>
                      <div className="text-[13px] font-semibold text-[#F4F5F7]">{preset.name}</div>
                      <div className="text-[11.5px] text-[#8B92A2] mt-0.5">
                        {preset.description}
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Custom Dimensions & Print Parameters */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#C5CAD6] flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-[#60A5FA]" />
                Thông số tùy chỉnh (1 trang đơn)
              </span>
              <div className="flex bg-[#111215] p-0.5 rounded border border-[#262A33]">
                {(['cm', 'mm', 'in'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitChange(u)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded cursor-pointer ${
                      unit === u ? 'bg-[#2563EB] text-white' : 'text-[#8B92A2] hover:text-white'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1">
                  Rộng 1 trang ({unit})
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={pageWidthVal}
                  onChange={(e) => {
                    setSelectedPresetId('custom');
                    setPageWidthVal(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-[13px] font-mono tabular-nums bg-[#111215] border border-[#2E3340] focus:border-[#2563EB] rounded-md text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1">
                  Cao trang ({unit})
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={pageHeightVal}
                  onChange={(e) => {
                    setSelectedPresetId('custom');
                    setPageHeightVal(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-[13px] font-mono tabular-nums bg-[#111215] border border-[#2E3340] focus:border-[#2563EB] rounded-md text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11.5px] text-[#9BA1AE] block mb-1.5">
                Độ phân giải in ấn (DPI)
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { val: 300, sub: 'Lab chuẩn' },
                  { val: 350, sub: 'Cao cấp' },
                  { val: 600, sub: 'Siêu nét' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setDpi(opt.val)}
                    className={`py-2 px-2 rounded-md border text-center cursor-pointer transition-colors ${
                      dpi === opt.val
                        ? 'bg-[#1D2536] border-[#2563EB] text-white'
                        : 'bg-[#111215] border-[#262A33] text-[#9BA1AE] hover:text-white'
                    }`}
                  >
                    <div className="text-[12.5px] font-mono font-semibold tabular-nums">
                      {opt.val}
                    </div>
                    <div className="text-[10px] text-[#8B92A2]">{opt.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1.5">
                  Vùng tràn lề (Bleed)
                </label>
                <select
                  value={bleedMm}
                  onChange={(e) => setBleedMm(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-[12.5px] bg-[#111215] border border-[#2E3340] rounded-md text-white outline-none cursor-pointer"
                >
                  <option value={0}>0 mm (Không xén)</option>
                  <option value={3}>3 mm (Chuẩn nhà in)</option>
                  <option value={5}>5 mm (Bìa bồi cứng)</option>
                </select>
              </div>
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1.5">Kiểu đóng gáy</label>
                <select
                  value={binding}
                  onChange={(e) => setBinding(e.target.value as BindingType)}
                  className="w-full px-2.5 py-2 text-[12.5px] bg-[#111215] border border-[#2E3340] rounded-md text-white outline-none cursor-pointer"
                >
                  <option value="layflat">Mở phẳng 180°</option>
                  <option value="photobook">Đóng gáy keo</option>
                </select>
              </div>
            </div>

            {/* Live Technical Output Preview */}
            <div className="p-3.5 rounded-lg bg-[#111215] border border-[#262A33] space-y-1.5">
              <div className="text-[11.5px] font-medium text-[#9BA1AE]">
                Thông số trang đôi xuất file in
              </div>
              <div className="flex justify-between text-[12px] font-mono tabular-nums">
                <span className="text-[#8B92A2]">Khổ thành phẩm:</span>
                <span className="text-[#F4F5F7]">
                  {formatLength(metrics.spreadWidthMm, unit)} ×{' '}
                  {formatLength(metrics.spreadHeightMm, unit)}
                </span>
              </div>
              <div className="flex justify-between text-[12px] font-mono tabular-nums">
                <span className="text-[#8B92A2]">Độ phân giải (Trim):</span>
                <span className="text-[#60A5FA] font-semibold">
                  {metrics.trimPixelWidth} × {metrics.trimPixelHeight} px
                </span>
              </div>
              <div className="flex justify-between text-[12px] font-mono tabular-nums">
                <span className="text-[#8B92A2]">Có tràn lề (+{bleedMm}mm):</span>
                <span className="text-[#C5CAD6]">
                  {metrics.bleedPixelWidth} × {metrics.bleedPixelHeight} px
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#262A33] bg-[#14161B] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-[#A3A9B6] hover:text-white rounded-md cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draftSpec);
              onClose();
            }}
            className="px-5 py-2 text-[13px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-md transition-colors cursor-pointer"
          >
            Áp dụng khổ in
          </button>
        </div>
      </div>
    </div>
  );
};
