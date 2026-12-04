import React, { useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  ImagePlus,
  LayoutGrid,
  Images,
  Plus,
  Trash2,
  Check,
  Wand2,
} from 'lucide-react';
import { AlbumPhoto, LayoutTemplate } from '../types/album';
import { LAYOUT_TEMPLATES } from '../data/presets';

interface LeftSidebarProps {
  photos: AlbumPhoto[];
  usedPhotoCounts: Record<string, number>;
  activeTemplateId: string;
  isActiveSpreadCover: boolean;
  onUploadFiles: (files: FileList | File[]) => void;
  onDeletePhoto: (photoId: string) => void;
  onQuickAddPhotoToSpread: (photoId: string) => void;
  onApplyTemplate: (templateId: string) => void;
  onOpenAutoBuild: () => void;
  onLoadProjectFile: (file: File) => void;
}

type SidebarTab = 'photos' | 'templates';
type PhotoFilterTab = 'all' | 'unused' | 'used';
type TemplateCountFilter = 'all' | 'cover' | 1 | 2 | 3 | 4 | '5+';

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  photos,
  usedPhotoCounts,
  activeTemplateId,
  isActiveSpreadCover,
  onUploadFiles,
  onDeletePhoto,
  onQuickAddPhotoToSpread,
  onApplyTemplate,
  onOpenAutoBuild,
  onLoadProjectFile,
}) => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('photos');
  const [photoFilter, setPhotoFilter] = useState<PhotoFilterTab>('all');
  const [templateFilter, setTemplateFilter] = useState<TemplateCountFilter>('all');
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  const filteredPhotos = useMemo(() => {
    return photos.filter((p) => {
      const count = usedPhotoCounts[p.id] ?? 0;
      if (photoFilter === 'unused') return count === 0;
      if (photoFilter === 'used') return count > 0;
      return true;
    });
  }, [photos, usedPhotoCounts, photoFilter]);

  const filteredTemplates = useMemo(() => {
    return LAYOUT_TEMPLATES.filter((t) => {
      if (templateFilter === 'all') return true;
      if (templateFilter === 'cover') return Boolean(t.isCover);
      if (templateFilter === '5+') return !t.isCover && t.slotCount >= 5;
      return !t.isCover && t.slotCount === templateFilter;
    });
  }, [templateFilter]);

  const unusedCount = useMemo(
    () => photos.filter((p) => (usedPhotoCounts[p.id] ?? 0) === 0).length,
    [photos, usedPhotoCounts]
  );

  const handleDragStartPhoto = (e: React.DragEvent, photoId: string) => {
    e.dataTransfer.setData('application/x-album-photo', photoId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDropZone = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverUpload(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  return (
    <aside className="w-[286px] shrink-0 bg-[#17191E] border-r border-[#262A33] flex flex-col h-full select-none">
      {/* Primary Panel Tabs */}
      <div className="p-2.5 border-b border-[#262A33]">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#111215] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('photos')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-[12.5px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'photos'
                ? 'bg-[#252932] text-[#F4F5F7]'
                : 'text-[#8B92A2] hover:text-[#D5D9E2]'
            }`}
          >
            <Images className="w-3.5 h-3.5 shrink-0" />
            <span>Thư viện ảnh</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 text-[12.5px] font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-[#252932] text-[#F4F5F7]'
                : 'text-[#8B92A2] hover:text-[#D5D9E2]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
            <span>Mẫu Layout</span>
          </button>
        </div>
      </div>

      {/* PHOTO LIBRARY TAB */}
      {activeTab === 'photos' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Import & Auto-build Controls */}
          <div className="p-3 border-b border-[#262A33] space-y-2.5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOverUpload(true);
              }}
              onDragLeave={() => setIsDragOverUpload(false)}
              onDrop={handleDropZone}
              onClick={() => fileInputRef.current?.click()}
              className={`border border-dashed rounded-lg p-3 text-center transition-colors cursor-pointer ${
                isDragOverUpload
                  ? 'border-[#2563EB] bg-[#2563EB]/10'
                  : 'border-[#333845] bg-[#131519] hover:border-[#4A5164]'
              }`}
            >
              <ImagePlus className="w-4 h-4 text-[#8B92A2] mx-auto mb-1" />
              <div className="text-[12.5px] font-medium text-[#E5E8EE]">
                Thêm ảnh từ máy tính
              </div>
              <div className="text-[11px] text-[#7D8494] mt-0.5">
                Kéo thả JPG, PNG, WebP hoặc nhấn chọn
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onUploadFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAutoBuild}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-[12px] font-medium text-[#E5E8EE] bg-[#232730] hover:bg-[#2C313D] border border-[#323744] rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                <span>Tự động dàn Album</span>
              </button>
              <button
                type="button"
                title="Mở tệp dự án .album đã lưu"
                onClick={() => projectInputRef.current?.click()}
                className="inline-flex items-center justify-center p-1.5 text-[#9BA1AE] hover:text-[#F4F5F7] bg-[#1E2128] hover:bg-[#272B34] border border-[#2E3340] rounded-md transition-colors cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
              </button>
              <input
                ref={projectInputRef}
                type="file"
                accept=".json,.album"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onLoadProjectFile(file);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            {/* Filter Segmented Bar */}
            <div className="flex items-center justify-between pt-0.5">
              <div className="flex items-center gap-1 bg-[#111215] p-0.5 rounded-md">
                {(
                  [
                    { id: 'all', label: `Tất cả (${photos.length})` },
                    { id: 'unused', label: `Chưa dùng (${unusedCount})` },
                    { id: 'used', label: 'Đã dùng' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPhotoFilter(item.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                      photoFilter === item.id
                        ? 'bg-[#252932] text-[#F4F5F7]'
                        : 'text-[#7F8696] hover:text-[#C5CAD6]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Draggable Photo Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            {filteredPhotos.length === 0 ? (
              <div className="py-10 text-center text-[12px] text-[#7D8494]">
                Không có ảnh nào trong mục này.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {filteredPhotos.map((photo) => {
                  const usedCount = usedPhotoCounts[photo.id] ?? 0;
                  return (
                    <div
                      key={photo.id}
                      draggable
                      onDragStart={(e) => handleDragStartPhoto(e, photo.id)}
                      className="group relative bg-[#111215] border border-[#262A33] hover:border-[#4A5366] rounded-md overflow-hidden cursor-grab active:cursor-grabbing transition-colors"
                    >
                      <div className="aspect-[4/3] w-full bg-[#0D0E11] relative overflow-hidden">
                        <img
                          src={photo.src}
                          alt={photo.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />

                        {/* Hover Actions */}
                        <div className="absolute inset-x-0 top-0 p-1.5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-b from-black/75 to-transparent">
                          <button
                            type="button"
                            title="Thêm nhanh vào trang hiện tại"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickAddPhotoToSpread(photo.id);
                            }}
                            className="p-1 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            title="Xóa ảnh khỏi thư viện"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeletePhoto(photo.id);
                            }}
                            className="p-1 rounded bg-black/70 hover:bg-red-600/90 text-[#E5E8EE] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Clean Unboxed Metadata */}
                      <div className="px-2 py-1.5">
                        <div className="text-[11px] font-medium text-[#D8DCE6] truncate" title={photo.name}>
                          {photo.name}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#7D8494] font-mono tabular-nums mt-0.5">
                          <span>
                            {photo.width}×{photo.height}
                          </span>
                          {usedCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[#34D399] font-sans font-medium">
                              <Check className="w-2.5 h-2.5" />
                              {usedCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-3 py-2 border-t border-[#262A33] text-[11px] text-[#7D8494]">
            Mẹo: Kéo ảnh thả trực tiếp vào khung trên trang đôi để dàn trang.
          </div>
        </div>
      )}

      {/* TEMPLATES TAB */}
      {activeTab === 'templates' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="p-3 border-b border-[#262A33] space-y-2">
            <div className="text-[12px] text-[#9BA1AE]">
              {isActiveSpreadCover
                ? 'Đang chọn Bìa Album — nhấn mẫu để áp dụng'
                : 'Chọn mẫu bố cục chuyên nghiệp (giữ nguyên ảnh hiện có)'}
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'cover', label: 'Bìa' },
                  { id: 1, label: '1 ảnh' },
                  { id: 2, label: '2 ảnh' },
                  { id: 3, label: '3 ảnh' },
                  { id: 4, label: '4 ảnh' },
                  { id: '5+', label: '5–6 ảnh' },
                ] as const
              ).map((f) => (
                <button
                  key={String(f.id)}
                  type="button"
                  onClick={() => setTemplateFilter(f.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    templateFilter === f.id
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#111215] text-[#8B92A2] hover:text-[#E5E8EE]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {filteredTemplates.map((tpl) => {
              const isActive = tpl.id === activeTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onApplyTemplate(tpl.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1F2533] border-[#2563EB]'
                      : 'bg-[#121418] border-[#262A33] hover:border-[#3E4554]'
                  }`}
                >
                  <TemplateWireframe template={tpl} isActive={isActive} />
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#E5E8EE] truncate">
                      {tpl.name}
                    </span>
                    <span className="text-[11px] text-[#7D8494] font-mono tabular-nums shrink-0">
                      {tpl.slotCount} khung
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};

const TemplateWireframe: React.FC<{ template: LayoutTemplate; isActive: boolean }> = ({
  template,
  isActive,
}) => {
  return (
    <div className="w-full aspect-[2/1] bg-[#1E2128] rounded overflow-hidden relative border border-[#2D323E]">
      <svg viewBox="0 0 200 100" className="w-full h-full block">
        <rect x="0" y="0" width="200" height="100" fill={isActive ? '#222836' : '#1B1E24'} />
        {template.slots.map((slot) => {
          const pad = slot.fullBleed ? 0 : 8;
          const gap = slot.fullBleed ? 0 : 3;
          const innerW = 200 - pad * 2;
          const innerH = 100 - pad * 2;
          const x = pad + slot.x * innerW + (slot.x > 0.01 ? gap / 2 : 0);
          const y = pad + slot.y * innerH + (slot.y > 0.01 ? gap / 2 : 0);
          const right = pad + (slot.x + slot.w) * innerW - (slot.x + slot.w < 0.99 ? gap / 2 : 0);
          const bottom = pad + (slot.y + slot.h) * innerH - (slot.y + slot.h < 0.99 ? gap / 2 : 0);
          return (
            <rect
              key={slot.id}
              x={x}
              y={y}
              width={Math.max(4, right - x)}
              height={Math.max(4, bottom - y)}
              rx={slot.fullBleed ? 0 : 1.5}
              fill={isActive ? '#3B82F6' : '#4C5466'}
              fillOpacity={isActive ? 0.5 : 0.45}
              stroke={isActive ? '#93C5FD' : '#6D768B'}
              strokeWidth="0.9"
            />
          );
        })}
        {/* Center spine indicator */}
        <line
          x1="100"
          y1="0"
          x2="100"
          y2="100"
          stroke="#0E1014"
          strokeWidth="1"
          strokeDasharray="3 2"
        />
      </svg>
    </div>
  );
};
