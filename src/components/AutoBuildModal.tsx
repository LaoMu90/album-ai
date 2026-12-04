import React, { useState } from 'react';
import { X, Wand2 } from 'lucide-react';
import { AutoBuildDensity, AutoBuildOptions } from '../types/album';
import { PAPER_COLOR_SWATCHES } from '../data/presets';

interface AutoBuildModalProps {
  totalPhotoCount: number;
  unusedPhotoCount: number;
  defaultTitle: string;
  onGenerate: (options: AutoBuildOptions) => void;
  onClose: () => void;
}

export const AutoBuildModal: React.FC<AutoBuildModalProps> = ({
  totalPhotoCount,
  unusedPhotoCount,
  defaultTitle,
  onGenerate,
  onClose,
}) => {
  const [source, setSource] = useState<'all' | 'unused'>('all');
  const [density, setDensity] = useState<AutoBuildDensity>('balanced');
  const [includeCover, setIncludeCover] = useState(true);
  const [coverTitle, setCoverTitle] = useState(defaultTitle || 'MINH ANH & QUỐC BẢO');
  const [coverSubtitle, setCoverSubtitle] = useState('KỶ NIỆM 2026');
  const [backgroundColor, setBackgroundColor] = useState('#FFFFFF');
  const [marginMm, setMarginMm] = useState(12);
  const [gapMm, setGapMm] = useState(5);

  const selectedCount = source === 'unused' ? unusedPhotoCount : totalPhotoCount;
  const estSpreads =
    selectedCount === 0
      ? 0
      : Math.max(
          1,
          Math.ceil(selectedCount / (density === 'minimal' ? 1.6 : density === 'balanced' ? 2.6 : 4.2))
        ) + (includeCover ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[560px] bg-[#181A20] border border-[#2C313D] rounded-xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#262A33] flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#F4F5F7]">
              Tự động tạo Album thông minh
            </h2>
            <p className="text-[12.5px] text-[#8B92A2] mt-0.5">
              Hệ thống tự nhận diện tỷ lệ ảnh ngang, dọc, vuông để chọn bố cục tối ưu nhất.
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

        <div className="p-6 space-y-5 overflow-y-auto max-h-[72vh]">
          {/* Source Photo Selection */}
          <div className="space-y-2">
            <label className="text-[12px] font-semibold text-[#C5CAD6] block">
              Nguồn ảnh dàn trang
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSource('all')}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                  source === 'all'
                    ? 'bg-[#1D2536] border-[#2563EB]'
                    : 'bg-[#13151A] border-[#262A33] hover:border-[#3D4454]'
                }`}
              >
                <div className="text-[13px] font-semibold text-[#F4F5F7]">
                  Tất cả ảnh trong thư viện
                </div>
                <div className="text-[11.5px] text-[#8B92A2] font-mono tabular-nums mt-0.5">
                  {totalPhotoCount} ảnh · Tạo lại toàn bộ album
                </div>
              </button>
              <button
                type="button"
                disabled={unusedPhotoCount === 0}
                onClick={() => setSource('unused')}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  source === 'unused'
                    ? 'bg-[#1D2536] border-[#2563EB]'
                    : 'bg-[#13151A] border-[#262A33] hover:border-[#3D4454]'
                }`}
              >
                <div className="text-[13px] font-semibold text-[#F4F5F7]">
                  Chỉ ảnh chưa sử dụng
                </div>
                <div className="text-[11.5px] text-[#8B92A2] font-mono tabular-nums mt-0.5">
                  {unusedPhotoCount} ảnh · Thêm tiếp vào cuối album
                </div>
              </button>
            </div>
          </div>

          {/* Layout Style / Density */}
          <div className="space-y-2">
            <label className="text-[12px] font-semibold text-[#C5CAD6] block">
              Phong cách &amp; Mật độ bố cục
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: 'minimal',
                    title: 'Tối giản Fine-Art',
                    desc: '1–2 ảnh / trang đôi, rộng thoáng',
                  },
                  {
                    id: 'balanced',
                    title: 'Tạp chí Cân bằng',
                    desc: '2–4 ảnh / trang đôi, đa dạng nhịp',
                  },
                  {
                    id: 'dense',
                    title: 'Đa khung Kỷ niệm',
                    desc: '3–6 ảnh / trang đôi, tối ưu số trang',
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDensity(item.id)}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-colors ${
                    density === item.id
                      ? 'bg-[#1D2536] border-[#2563EB]'
                      : 'bg-[#13151A] border-[#262A33] hover:border-[#3D4454]'
                  }`}
                >
                  <div className="text-[12.5px] font-semibold text-[#F4F5F7]">{item.title}</div>
                  <div className="text-[11px] text-[#8B92A2] mt-1 leading-snug">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Cover Generation */}
          <div className="p-3.5 rounded-lg bg-[#13151A] border border-[#262A33] space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[12.5px] font-semibold text-[#F4F5F7]">
                Tự động thiết kế trang Bìa mở đầu
              </span>
              <input
                type="checkbox"
                checked={includeCover}
                onChange={(e) => setIncludeCover(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] cursor-pointer"
              />
            </label>

            {includeCover && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-[11px] text-[#8B92A2] block mb-1">Tiêu đề bìa</label>
                  <input
                    type="text"
                    value={coverTitle}
                    onChange={(e) => setCoverTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[12.5px] bg-[#111215] border border-[#2E3340] focus:border-[#2563EB] rounded text-white outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#8B92A2] block mb-1">Phụ đề / Ngày</label>
                  <input
                    type="text"
                    value={coverSubtitle}
                    onChange={(e) => setCoverSubtitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[12.5px] bg-[#111215] border border-[#2E3340] focus:border-[#2563EB] rounded text-white outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Paper Tone & Spacing */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-[12px] font-medium text-[#C5CAD6] block">Màu nền giấy</span>
              <div className="flex items-center gap-2 pt-1">
                {PAPER_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    title={sw.name}
                    onClick={() => setBackgroundColor(sw.hex)}
                    style={{ backgroundColor: sw.hex }}
                    className={`w-7 h-7 rounded border cursor-pointer ${
                      backgroundColor === sw.hex
                        ? 'ring-2 ring-[#2563EB] border-white'
                        : 'border-[#3A404E]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1">Lề (mm)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={marginMm}
                  onChange={(e) => setMarginMm(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-[12.5px] font-mono tabular-nums bg-[#111215] border border-[#2E3340] rounded text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1">Khe ảnh (mm)</label>
                <input
                  type="number"
                  min={0}
                  max={16}
                  value={gapMm}
                  onChange={(e) => setGapMm(Math.max(0, Number(e.target.value)))}
                  className="w-full px-2.5 py-1.5 text-[12.5px] font-mono tabular-nums bg-[#111215] border border-[#2E3340] rounded text-white outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#262A33] bg-[#14161B] flex items-center justify-between gap-4">
          <div className="text-[12px] text-[#8B92A2] font-mono tabular-nums">
            Dự kiến: ~{estSpreads} trang đôi từ {selectedCount} ảnh
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-[13px] font-medium text-[#A3A9B6] hover:text-white rounded-md cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={() => {
                onGenerate({
                  source,
                  density,
                  includeCover,
                  coverTitle,
                  coverSubtitle,
                  backgroundColor,
                  marginMm,
                  gapMm,
                });
                onClose();
              }}
              className="inline-flex items-center gap-2 px-5 py-2 text-[13px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 rounded-md transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Tạo Album ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
