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
  Type,
  Layers,
  Sparkles,
  BookmarkPlus,
} from 'lucide-react';
import {
  AlbumPhoto,
  DecorPreset,
  LayoutCategory,
  LayoutTemplate,
  PaperTextureId,
  TypoLanguage,
  TypoPreset,
} from '../types/album';
import { LAYOUT_TEMPLATES, PAPER_COLOR_SWATCHES } from '../data/presets';
import {
  DECOR_PRESETS,
  PAPER_TEXTURE_PRESETS,
  TYPO_PRESETS,
} from '../data/creativeAssets';
import { DecorSvg } from './DecorSvg';

interface LeftSidebarProps {
  photos: AlbumPhoto[];
  usedPhotoCounts: Record<string, number>;
  activeTemplateId: string;
  activeTextureId?: PaperTextureId;
  activeBgColor: string;
  isActiveSpreadCover: boolean;
  customTemplates: LayoutTemplate[];
  onUploadFiles: (files: FileList | File[]) => void;
  onDeletePhoto: (photoId: string) => void;
  onQuickAddPhotoToSpread: (photoId: string) => void;
  onApplyTemplate: (templateId: string) => void;
  onSaveCurrentAsTemplate: () => void;
  onDeleteCustomTemplate: (templateId: string) => void;
  onAddTypoPreset: (preset: TypoPreset) => void;
  onApplyPaperTexture: (textureId: PaperTextureId, baseHex: string) => void;
  onUploadCustomBgImage: (file: File) => void;
  onClearCustomBgImage: () => void;
  hasCustomBgImage: boolean;
  onAddDecorPreset: (preset: DecorPreset) => void;
  onOpenAutoBuild: () => void;
  onLoadProjectFile: (file: File) => void;
}

type SidebarTab = 'photos' | 'templates' | 'typo' | 'textures' | 'decor';
type PhotoFilterTab = 'all' | 'unused' | 'used';
type TemplateCategoryFilter = 'all' | LayoutCategory;

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  photos,
  usedPhotoCounts,
  activeTemplateId,
  activeTextureId,
  activeBgColor,
  isActiveSpreadCover,
  customTemplates,
  onUploadFiles,
  onDeletePhoto,
  onQuickAddPhotoToSpread,
  onApplyTemplate,
  onSaveCurrentAsTemplate,
  onDeleteCustomTemplate,
  onAddTypoPreset,
  onApplyPaperTexture,
  onUploadCustomBgImage,
  onClearCustomBgImage,
  hasCustomBgImage,
  onAddDecorPreset,
  onOpenAutoBuild,
  onLoadProjectFile,
}) => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('photos');
  const [photoFilter, setPhotoFilter] = useState<PhotoFilterTab>('all');
  const [templateCategory, setTemplateCategory] = useState<TemplateCategoryFilter>('all');
  const [templateSlotCount, setTemplateSlotCount] = useState<'all' | 1 | 2 | 3 | 4 | '5+'>('all');
  const [typoLang, setTypoLang] = useState<'all' | TypoLanguage>('all');
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const bgImageInputRef = useRef<HTMLInputElement>(null);

  const allTemplates = useMemo(
    () => [...customTemplates, ...LAYOUT_TEMPLATES],
    [customTemplates]
  );

  const filteredPhotos = useMemo(() => {
    return photos.filter((p) => {
      const count = usedPhotoCounts[p.id] ?? 0;
      if (photoFilter === 'unused') return count === 0;
      if (photoFilter === 'used') return count > 0;
      return true;
    });
  }, [photos, usedPhotoCounts, photoFilter]);

  const filteredTemplates = useMemo(() => {
    return allTemplates.filter((t) => {
      const matchCat =
        templateCategory === 'all' ? true : t.category === templateCategory;
      const matchCount =
        templateSlotCount === 'all'
          ? true
          : templateSlotCount === '5+'
            ? t.slotCount >= 5
            : t.slotCount === templateSlotCount;
      return matchCat && matchCount;
    });
  }, [allTemplates, templateCategory, templateSlotCount]);

  const filteredTypos = useMemo(() => {
    if (typoLang === 'all') return TYPO_PRESETS;
    return TYPO_PRESETS.filter((t) => t.language === typoLang);
  }, [typoLang]);

  const unusedCount = useMemo(
    () => photos.filter((p) => (usedPhotoCounts[p.id] ?? 0) === 0).length,
    [photos, usedPhotoCounts]
  );

  const handleDragStartPhoto = (e: React.DragEvent, photoId: string) => {
    e.dataTransfer.setData('application/x-album-photo', photoId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragStartTypo = (e: React.DragEvent, presetId: string) => {
    e.dataTransfer.setData('application/x-album-typo', presetId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDragStartDecor = (e: React.DragEvent, presetId: string) => {
    e.dataTransfer.setData('application/x-album-decor', presetId);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleDropZone = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOverUpload(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onUploadFiles(e.dataTransfer.files);
    }
  };

  const railTabs: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'photos', label: 'Ảnh', icon: Images },
    { id: 'templates', label: 'Mẫu', icon: LayoutGrid },
    { id: 'typo', label: 'Typo', icon: Type },
    { id: 'textures', label: 'Nền', icon: Layers },
    { id: 'decor', label: 'Creative', icon: Sparkles },
  ];

  return (
    <aside className="w-[336px] shrink-0 bg-[#17191E] border-r border-[#262A33] flex h-full select-none">
      {/* Vertical Tool Rail (Tizino Studio style) */}
      <div className="w-[62px] shrink-0 bg-[#121418] border-r border-[#242832] flex flex-col items-center py-2.5 gap-1.5">
        {railTabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`w-[50px] py-2.5 rounded-lg flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#2563EB]/18 text-[#93C5FD] ring-1 ring-[#2563EB]/50'
                  : 'text-[#8B92A2] hover:text-[#E5E8EE] hover:bg-[#1D2028]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10.5px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Resource Drawer Content */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        {/* TAB 1: PHOTO LIBRARY */}
        {activeTab === 'photos' && (
          <>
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
                  Kéo thả JPG, PNG, WebP · Xử lý tại máy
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
                  <span>Auto Design AI</span>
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
                    className={`flex-1 px-1.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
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
          </>
        )}

        {/* TAB 2: TEMPLATES BY CONCEPT + CUSTOM TEMPLATES */}
        {activeTab === 'templates' && (
          <>
            <div className="p-3 border-b border-[#262A33] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[#F4F5F7]">
                  Kho Mẫu Layout
                </span>
                <button
                  type="button"
                  onClick={onSaveCurrentAsTemplate}
                  title="Lưu bố cục trang hiện tại vào bộ mẫu riêng của Studio"
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#93C5FD] bg-[#1D2536] hover:bg-[#253047] border border-[#2D3E5E] rounded cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3 h-3" />
                  <span>Lưu mẫu riêng</span>
                </button>
              </div>

              {/* Concept Filter */}
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'cover', label: 'Bìa Cover' },
                    { id: 'korean', label: 'Hàn Quốc' },
                    { id: 'fashion', label: 'Fashion' },
                    { id: 'documentary', label: 'Phóng sự' },
                    { id: 'classic', label: 'Cổ điển' },
                    ...(customTemplates.length > 0
                      ? [{ id: 'custom' as const, label: `Của tôi (${customTemplates.length})` }]
                      : []),
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTemplateCategory(cat.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      templateCategory === cat.id
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#111215] text-[#8B92A2] hover:text-[#E5E8EE]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Photo Count Filter */}
              <div className="flex items-center gap-1 bg-[#111215] p-0.5 rounded-md">
                {(['all', 1, 2, 3, 4, '5+'] as const).map((cnt) => (
                  <button
                    key={String(cnt)}
                    type="button"
                    onClick={() => setTemplateSlotCount(cnt)}
                    className={`flex-1 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                      templateSlotCount === cnt
                        ? 'bg-[#252932] text-[#F4F5F7]'
                        : 'text-[#7F8696] hover:text-[#D5D9E2]'
                    }`}
                  >
                    {cnt === 'all' ? 'All' : cnt}
                  </button>
                ))}
              </div>
              {isActiveSpreadCover && (
                <div className="text-[11px] text-[#8B92A2]">
                  Đang chọn Bìa Album · Có thể áp dụng mọi mẫu Bìa hoặc trang đôi.
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {filteredTemplates.map((tpl) => {
                const isActive = tpl.id === activeTemplateId;
                return (
                  <div
                    key={tpl.id}
                    onClick={() => onApplyTemplate(tpl.id)}
                    className={`group w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer relative ${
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-[#7D8494] font-mono tabular-nums">
                          {tpl.slotCount} khung
                        </span>
                        {tpl.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteCustomTemplate(tpl.id);
                            }}
                            className="p-0.5 text-[#FCA5A5] hover:text-red-300 cursor-pointer"
                            title="Xóa mẫu riêng"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* TAB 3: MULTILINGUAL WEDDING TYPOGRAPHY (SIGNATURE TIZINO FEATURE) */}
        {activeTab === 'typo' && (
          <>
            <div className="p-3 border-b border-[#262A33] space-y-2.5">
              <div>
                <div className="text-[12.5px] font-semibold text-[#F4F5F7]">
                  Kho Typography Nghệ Thuật
                </div>
                <div className="text-[11px] text-[#8B92A2] mt-0.5">
                  Nhấn hoặc kéo thả trực tiếp bộ chữ vào trang album.
                </div>
              </div>

              <div className="flex items-center gap-1 bg-[#111215] p-0.5 rounded-md">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'vi', label: 'Việt' },
                    { id: 'en', label: 'Anh' },
                    { id: 'kr', label: 'Hàn' },
                    { id: 'cn', label: 'Trung' },
                  ] as const
                ).map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => setTypoLang(lang.id)}
                    className={`flex-1 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      typoLang === lang.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#8B92A2] hover:text-[#E5E8EE]'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {filteredTypos.map((preset) => (
                <div
                  key={preset.id}
                  draggable
                  onDragStart={(e) => handleDragStartTypo(e, preset.id)}
                  onClick={() => onAddTypoPreset(preset)}
                  className="p-3.5 rounded-lg bg-[#121418] hover:bg-[#1A1E27] border border-[#262A33] hover:border-[#3E4960] transition-colors cursor-grab active:cursor-grabbing text-center group"
                >
                  <div
                    style={{
                      fontFamily:
                        preset.fontFamily === 'script'
                          ? 'var(--font-script)'
                          : preset.fontFamily === 'serif'
                            ? 'var(--font-serif)'
                            : 'var(--font-sans)',
                      fontStyle: preset.italic ? 'italic' : 'normal',
                      letterSpacing: `${Math.min(0.18, preset.letterSpacing / 100)}em`,
                    }}
                    className="text-[18px] text-[#F4F5F7] leading-snug"
                  >
                    {preset.mainText}
                  </div>
                  {preset.dividerStyle && preset.dividerStyle !== 'none' && (
                    <div className="my-1.5 flex items-center justify-center gap-2 opacity-60">
                      <span className="h-px w-8 bg-[#C2A676]" />
                      {preset.dividerStyle === 'diamond' && (
                        <span className="w-1.5 h-1.5 rotate-45 border border-[#C2A676]" />
                      )}
                      <span className="h-px w-8 bg-[#C2A676]" />
                    </div>
                  )}
                  {preset.subText && (
                    <div className="text-[9.5px] tracking-[0.18em] text-[#9BA1AE] mt-1">
                      {preset.subText}
                    </div>
                  )}
                  <div className="mt-2 pt-1.5 border-t border-[#1F232C] flex items-center justify-between text-[10.5px] text-[#7D8494]">
                    <span>{preset.name}</span>
                    <span className="text-[#60A5FA] opacity-0 group-hover:opacity-100 transition-opacity">
                      + Thêm
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* TAB 4: PAPER TEXTURES & BACKGROUNDS */}
        {activeTab === 'textures' && (
          <>
            <div className="p-3 border-b border-[#262A33] space-y-2.5">
              <div>
                <div className="text-[12.5px] font-semibold text-[#F4F5F7]">
                  Chất liệu nền &amp; Giấy Mỹ Thuật
                </div>
                <div className="text-[11px] text-[#8B92A2] mt-0.5">
                  Chọn vân giấy cao cấp hoặc tải ảnh nền riêng của Studio.
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => bgImageInputRef.current?.click()}
                  className="flex-1 py-1.5 px-2.5 text-[11.5px] font-medium bg-[#222630] hover:bg-[#2C313E] border border-[#323847] rounded-md text-[#E5E8EE] cursor-pointer"
                >
                  Tải ảnh nền riêng
                </button>
                {hasCustomBgImage && (
                  <button
                    type="button"
                    onClick={onClearCustomBgImage}
                    className="px-2.5 py-1.5 text-[11.5px] text-[#FCA5A5] bg-[#121418] border border-[#2E3340] rounded-md cursor-pointer"
                  >
                    Gỡ nền
                  </button>
                )}
                <input
                  ref={bgImageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onUploadCustomBgImage(f);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="space-y-2">
                {PAPER_TEXTURE_PRESETS.map((tex) => {
                  const isActive =
                    !hasCustomBgImage &&
                    (activeTextureId ?? 'none') === tex.id &&
                    activeBgColor.toLowerCase() === tex.baseHex.toLowerCase();
                  return (
                    <button
                      key={tex.id}
                      type="button"
                      onClick={() => onApplyPaperTexture(tex.id, tex.baseHex)}
                      className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? 'bg-[#1F2533] border-[#2563EB]'
                          : 'bg-[#121418] border-[#262A33] hover:border-[#3D4454]'
                      }`}
                    >
                      <div
                        style={{ background: tex.cssBackground }}
                        className="w-12 h-9 rounded border border-white/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[12px] font-medium text-[#E5E8EE] truncate">
                          {tex.name}
                        </div>
                        <div className="text-[10.5px] text-[#8B92A2] truncate">
                          {tex.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#262A33] space-y-2">
                <div className="text-[11.5px] font-medium text-[#9BA1AE]">Màu đơn sắc nhanh</div>
                <div className="grid grid-cols-6 gap-1.5">
                  {PAPER_COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.name}
                      onClick={() => onApplyPaperTexture('none', sw.hex)}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-7 rounded border cursor-pointer ${
                        activeBgColor.toLowerCase() === sw.hex.toLowerCase()
                          ? 'ring-2 ring-[#2563EB] border-white'
                          : 'border-[#3A404E]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* TAB 5: CREATIVE DECORATIVE OVERLAYS & FRAMES */}
        {activeTab === 'decor' && (
          <>
            <div className="p-3 border-b border-[#262A33]">
              <div className="text-[12.5px] font-semibold text-[#F4F5F7]">
                Khung &amp; Họa tiết Creative
              </div>
              <div className="text-[11px] text-[#8B92A2] mt-0.5">
                Kéo thả hoặc nhấn để trang trí viền ảnh, vòm Arch và chi tiết cưới.
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 gap-2.5 content-start">
              {DECOR_PRESETS.map((dec) => (
                <div
                  key={dec.id}
                  draggable
                  onDragStart={(e) => handleDragStartDecor(e, dec.id)}
                  onClick={() => onAddDecorPreset(dec)}
                  className="p-2.5 rounded-lg bg-[#121418] hover:bg-[#1B1F29] border border-[#262A33] hover:border-[#3F4A62] transition-colors cursor-grab active:cursor-grabbing flex flex-col items-center text-center"
                >
                  <div className="w-full h-16 flex items-center justify-center p-1.5 bg-[#181B22] rounded mb-2">
                    <DecorSvg type={dec.type} color={dec.defaultColor} className="max-h-full max-w-full" />
                  </div>
                  <div className="text-[11px] font-medium text-[#D8DCE6] leading-snug">
                    {dec.name}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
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
          const w = Math.max(4, right - x);
          const h = Math.max(4, bottom - y);

          if (slot.defaultMask === 'arch') {
            const r = w / 2;
            const d = `M ${x} ${y + h} L ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + w} ${y + r} L ${x + w} ${y + h} Z`;
            return (
              <path
                key={slot.id}
                d={d}
                fill={isActive ? '#3B82F6' : '#4C5466'}
                fillOpacity={isActive ? 0.5 : 0.45}
                stroke={isActive ? '#93C5FD' : '#6D768B'}
                strokeWidth="0.9"
              />
            );
          }

          return (
            <rect
              key={slot.id}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={slot.fullBleed ? 0 : 1.5}
              fill={isActive ? '#3B82F6' : '#4C5466'}
              fillOpacity={isActive ? 0.5 : 0.45}
              stroke={isActive ? '#93C5FD' : '#6D768B'}
              strokeWidth="0.9"
            />
          );
        })}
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
