import React, { useState } from 'react';
import { X, Wand2 } from 'lucide-react';
import {
  AlbumConceptStyle,
  AutoBuildDensity,
  AutoBuildOptions,
  PaperTextureId,
} from '../types/album';
import { PAPER_TEXTURE_PRESETS } from '../data/creativeAssets';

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
  const [concept, setConcept] = useState<AlbumConceptStyle>('korean');
  const [density, setDensity] = useState<AutoBuildDensity>('balanced');
  const [includeCover, setIncludeCover] = useState(true);
  const [includeAccentTypos, setIncludeAccentTypos] = useState(true);
  const [coverTitle, setCoverTitle] = useState(defaultTitle || 'Trăm Năm Hạnh Phúc');
  const [coverSubtitle, setCoverSubtitle] = useState('MINH ANH & QUỐC BẢO · 2026');
  const [backgroundTextureId, setBackgroundTextureId] = useState<PaperTextureId>('korean-silk');
  const [marginMm, setMarginMm] = useState(12);
  const [gapMm, setGapMm] = useState(5);

  const selectedTexture =
    PAPER_TEXTURE_PRESETS.find((t) => t.id === backgroundTextureId) ?? PAPER_TEXTURE_PRESETS[0];

  const selectedCount = source === 'unused' ? unusedPhotoCount : totalPhotoCount;
  const estSpreads =
    selectedCount === 0
      ? 0
      : Math.max(
          1,
          Math.ceil(selectedCount / (density === 'minimal' ? 1.6 : density === 'balanced' ? 2.6 : 4.2))
        ) + (includeCover ? 1 : 0);

  const handleSelectConcept = (next: AlbumConceptStyle) => {
    setConcept(next);
    if (next === 'korean') {
      setBackgroundTextureId('korean-silk');
      setDensity('minimal');
    } else if (next === 'fashion') {
      setBackgroundTextureId('travertine-light');
      setDensity('balanced');
    } else if (next === 'documentary') {
      setBackgroundTextureId('none');
      setDensity('dense');
    } else {
      setBackgroundTextureId('cotton-paper');
      setDensity('balanced');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[620px] bg-[#181A20] border border-[#2C313D] rounded-xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 border-b border-[#262A33] flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold text-[#F4F5F7]">
              Auto Design AI — Tự động dàn trang theo Concept
            </h2>
            <p className="text-[12.5px] text-[#8B92A2] mt-0.5">
              Phân tích tự động tỷ lệ ảnh ngang/dọc, phân bổ bìa Cover, tờ ruột và bộ Typo đồng bộ.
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

        <div className="p-6 space-y-5 overflow-y-auto max-h-[74vh]">
          {/* Concept Selection (Tizino Wedding Concepts) */}
          <div className="space-y-2">
            <label className="text-[12px] font-semibold text-[#C5CAD6] block">
              Chọn Concept Album cưới
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'korean', title: 'Hàn Quốc', desc: 'Vòm Arch, tone kem sáng' },
                  { id: 'fashion', title: 'Fashion Tạp chí', desc: 'Tràn lề, bố cục lệch' },
                  { id: 'documentary', title: 'Phóng sự cưới', desc: 'Đa khung kể chuyện' },
                  { id: 'classic', title: 'Cổ điển Studio', desc: 'Cân đối, giấy Cotton' },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectConcept(c.id)}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                    concept === c.id
                      ? 'bg-[#1D2536] border-[#2563EB]'
                      : 'bg-[#13151A] border-[#262A33] hover:border-[#3D4454]'
                  }`}
                >
                  <div className="text-[12.5px] font-semibold text-[#F4F5F7]">{c.title}</div>
                  <div className="text-[10.5px] text-[#8B92A2] mt-0.5 leading-snug">{c.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Photo Source */}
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
                <div className="text-[12.5px] font-semibold text-[#F4F5F7]">
                  Tất cả ảnh trong thư viện
                </div>
                <div className="text-[11px] text-[#8B92A2] font-mono tabular-nums mt-0.5">
                  {totalPhotoCount} ảnh · Dàn mới toàn bộ album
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
                <div className="text-[12.5px] font-semibold text-[#F4F5F7]">
                  Chỉ ảnh chưa sử dụng
                </div>
                <div className="text-[11px] text-[#8B92A2] font-mono tabular-nums mt-0.5">
                  {unusedPhotoCount} ảnh · Nối tiếp vào cuối album
                </div>
              </button>
            </div>
          </div>

          {/* Density */}
          <div className="space-y-2">
            <label className="text-[12px] font-semibold text-[#C5CAD6] block">
              Mật độ ảnh mỗi tờ đôi
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'minimal', title: 'Tối giản (1–2 ảnh)' },
                  { id: 'balanced', title: 'Cân bằng (2–4 ảnh)' },
                  { id: 'dense', title: 'Đa khung (3–6 ảnh)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDensity(item.id)}
                  className={`py-2 px-3 rounded-md border text-[12px] font-medium cursor-pointer transition-colors ${
                    density === item.id
                      ? 'bg-[#1D2536] border-[#2563EB] text-white'
                      : 'bg-[#13151A] border-[#262A33] text-[#A3A9B6] hover:text-white'
                  }`}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          {/* Cover & Typography Options */}
          <div className="p-3.5 rounded-lg bg-[#13151A] border border-[#262A33] space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[12.5px] font-semibold text-[#F4F5F7]">
                Tự động thiết kế trang Bìa (Cover) + Typo nghệ thuật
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
                  <label className="text-[11px] text-[#8B92A2] block mb-1">Tên cặp đôi / Ngày</label>
                  <input
                    type="text"
                    value={coverSubtitle}
                    onChange={(e) => setCoverSubtitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-[12.5px] bg-[#111215] border border-[#2E3340] focus:border-[#2563EB] rounded text-white outline-none"
                  />
                </div>
              </div>
            )}

            <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-[#222630]">
              <span className="text-[12px] text-[#C5CAD6]">
                Tự động chèn Typo điểm nhấn vào các trang ảnh đơn lớn
              </span>
              <input
                type="checkbox"
                checked={includeAccentTypos}
                onChange={(e) => setIncludeAccentTypos(e.target.checked)}
                className="w-4 h-4 accent-[#2563EB] cursor-pointer"
              />
            </label>
          </div>

          {/* Paper Texture & Margins */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#C5CAD6] block">
                Chất liệu nền giấy
              </label>
              <select
                value={backgroundTextureId}
                onChange={(e) => setBackgroundTextureId(e.target.value as PaperTextureId)}
                className="w-full px-2.5 py-2 text-[12.5px] bg-[#111215] border border-[#2E3340] rounded-md text-white outline-none cursor-pointer"
              >
                {PAPER_TEXTURE_PRESETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11.5px] text-[#9BA1AE] block mb-1">Lề ngoài (mm)</label>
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

        <div className="px-6 py-3.5 border-t border-[#262A33] bg-[#14161B] flex items-center justify-between gap-4">
          <div className="text-[12px] text-[#8B92A2] font-mono tabular-nums">
            Dự kiến: ~{estSpreads} tờ đôi từ {selectedCount} ảnh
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
                  concept,
                  density,
                  includeCover,
                  includeAccentTypos,
                  coverTitle,
                  coverSubtitle,
                  backgroundColor: selectedTexture.baseHex,
                  backgroundTextureId,
                  marginMm,
                  gapMm,
                });
                onClose();
              }}
              className="inline-flex items-center gap-2 px-5 py-2 text-[13px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-45 rounded-md transition-colors cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Dàn Album tự động</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
