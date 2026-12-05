import {
  AlbumPhoto,
  AlbumProject,
  AlbumSizeSpec,
  AlbumSpread,
  LayoutTemplate,
  PhotoFilter,
  SlotInstance,
} from '../types/album';

export const ALBUM_SIZE_PRESETS: AlbumSizeSpec[] = [
  {
    id: 'landscape-25x35',
    name: '25 × 35 cm — Chuẩn Studio Cưới VN',
    description: 'Khổ album cưới được các studio Việt Nam dùng nhiều nhất (Spread 70 × 25 cm)',
    pageWidthMm: 350,
    pageHeightMm: 250,
    dpi: 300,
    bleedMm: 3,
    binding: 'layflat',
    unit: 'cm',
  },
  {
    id: 'square-30',
    name: '30 × 30 cm — Vuông Cao Cấp',
    description: 'Khổ vuông mở phẳng sang trọng cho album cưới & phóng sự (Spread 60 × 30 cm)',
    pageWidthMm: 300,
    pageHeightMm: 300,
    dpi: 300,
    bleedMm: 3,
    binding: 'layflat',
    unit: 'cm',
  },
  {
    id: 'landscape-30x45',
    name: '30 × 45 cm — Ngang Cỡ Lớn Lab',
    description: 'Khổ ngang đại chuẩn phòng Lab rọi ảnh (Spread 90 × 30 cm)',
    pageWidthMm: 450,
    pageHeightMm: 300,
    dpi: 300,
    bleedMm: 3,
    binding: 'layflat',
    unit: 'cm',
  },
  {
    id: 'landscape-25x38',
    name: '25 × 38 cm — Ngang Photobook',
    description: 'Gọn nhẹ, tinh tế cho kỷ yếu, gia đình và du lịch (Spread 76 × 25 cm)',
    pageWidthMm: 380,
    pageHeightMm: 250,
    dpi: 300,
    bleedMm: 3,
    binding: 'layflat',
    unit: 'cm',
  },
  {
    id: 'portrait-20x30',
    name: '20 × 30 cm — Đứng Tạp Chí Fashion',
    description: 'Bố cục editorial thời trang và chân dung Hàn Quốc (Spread 40 × 30 cm)',
    pageWidthMm: 200,
    pageHeightMm: 300,
    dpi: 300,
    bleedMm: 3,
    binding: 'photobook',
    unit: 'cm',
  },
  {
    id: 'square-25',
    name: '25 × 25 cm — Vuông Tiêu Chuẩn',
    description: 'Tỷ lệ cân đối cho album gia đình và phóng sự nhẹ (Spread 50 × 25 cm)',
    pageWidthMm: 250,
    pageHeightMm: 250,
    dpi: 300,
    bleedMm: 3,
    binding: 'layflat',
    unit: 'cm',
  },
  {
    id: 'a4-landscape',
    name: '29.7 × 21 cm — A4 Ngang In Indigo',
    description: 'Chuẩn in nhanh kỹ thuật số HP Indigo / Offset (Spread 59.4 × 21 cm)',
    pageWidthMm: 297,
    pageHeightMm: 210,
    dpi: 300,
    bleedMm: 3,
    binding: 'photobook',
    unit: 'cm',
  },
];

export const PAPER_COLOR_SWATCHES = [
  { id: 'pure-white', name: 'Trắng tinh khiết', hex: '#FFFFFF' },
  { id: 'warm-ivory', name: 'Ngà mỹ thuật', hex: '#F6F3EC' },
  { id: 'gallery-stone', name: 'Xám giấy Cotton', hex: '#EAE7E1' },
  { id: 'studio-charcoal', name: 'Than chì Studio', hex: '#1C1D21' },
  { id: 'velvet-black', name: 'Đen nhung', hex: '#0E0F12' },
  { id: 'deep-slate', name: 'Xanh đá trầm', hex: '#1A232E' },
];

export const PHOTO_FILTERS: { id: PhotoFilter; label: string; cssFilter: string }[] = [
  { id: 'none', label: 'Nguyên bản (Gốc)', cssFilter: 'none' },
  {
    id: 'korean-clean',
    label: 'Hàn Quốc trong trẻo',
    cssFilter: 'brightness(1.06) contrast(0.95) saturate(0.94)',
  },
  {
    id: 'warm-film',
    label: 'Film Portra ấm',
    cssFilter: 'sepia(0.14) saturate(1.08) contrast(1.03) brightness(1.02)',
  },
  {
    id: 'bw-silver',
    label: 'Đen trắng Phóng sự',
    cssFilter: 'grayscale(1) contrast(1.16) brightness(1.02)',
  },
  {
    id: 'editorial-fade',
    label: 'Tạp chí Fashion dịu',
    cssFilter: 'contrast(0.92) brightness(1.05) saturate(0.86)',
  },
  {
    id: 'crisp-contrast',
    label: 'Sắc nét Studio',
    cssFilter: 'contrast(1.12) saturate(1.1)',
  },
];

export function getCssFilter(filter: PhotoFilter): string {
  return PHOTO_FILTERS.find((f) => f.id === filter)?.cssFilter ?? 'none';
}

export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  // ===== BÌA COVER =====
  {
    id: 'cover-split-right',
    name: 'Bìa chia đôi Hàn Quốc',
    category: 'cover',
    isCover: true,
    slotCount: 1,
    slots: [
      { id: 's1', x: 0.5, y: 0, w: 0.5, h: 1, fullBleed: true, preferredOrientation: 'portrait' },
    ],
  },
  {
    id: 'cover-arch-korean',
    name: 'Bìa vòm Arch Seoul',
    category: 'cover',
    isCover: true,
    slotCount: 1,
    slots: [
      {
        id: 's1',
        x: 0.56,
        y: 0.1,
        w: 0.36,
        h: 0.8,
        preferredOrientation: 'portrait',
        defaultMask: 'arch',
      },
    ],
  },
  {
    id: 'cover-full-bleed',
    name: 'Bìa tràn lề toàn trang',
    category: 'cover',
    isCover: true,
    slotCount: 1,
    slots: [
      { id: 's1', x: 0, y: 0, w: 1, h: 1, fullBleed: true, preferredOrientation: 'landscape' },
    ],
  },
  {
    id: 'cover-framed-classic',
    name: 'Bìa khung mỹ thuật cổ điển',
    category: 'cover',
    isCover: true,
    slotCount: 1,
    slots: [
      { id: 's1', x: 0.56, y: 0.12, w: 0.36, h: 0.76, preferredOrientation: 'portrait' },
    ],
  },

  // ===== 1 PHOTO SPREADS =====
  {
    id: 'spread-1-panoramic',
    name: '1 Ảnh Tràn lề Toàn trang đôi',
    category: 'fashion',
    slotCount: 1,
    slots: [
      { id: 's1', x: 0, y: 0, w: 1, h: 1, fullBleed: true, preferredOrientation: 'landscape' },
    ],
  },
  {
    id: 'spread-1-gallery-center',
    name: '1 Ảnh Khung trắng Triển lãm',
    category: 'korean',
    slotCount: 1,
    slots: [
      { id: 's1', x: 0.08, y: 0.08, w: 0.84, h: 0.84, preferredOrientation: 'landscape' },
    ],
  },
  {
    id: 'spread-1-right-hero',
    name: '1 Ảnh Lệch phải Editorial',
    category: 'korean',
    slotCount: 1,
    slots: [
      { id: 's1', x: 0.44, y: 0.08, w: 0.5, h: 0.84, preferredOrientation: 'portrait' },
    ],
  },

  // ===== 2 PHOTO SPREADS =====
  {
    id: 'spread-2-symmetric',
    name: '2 Ảnh Đối xứng Hai trang',
    category: 'classic',
    slotCount: 2,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.5, h: 1, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.5, y: 0, w: 0.5, h: 1, preferredOrientation: 'portrait' },
    ],
  },
  {
    id: 'spread-2-korean-arch',
    name: '2 Ảnh Vòm Arch Hàn Quốc',
    category: 'korean',
    slotCount: 2,
    slots: [
      { id: 's1', x: 0.04, y: 0.06, w: 0.42, h: 0.88, preferredOrientation: 'portrait', defaultMask: 'arch' },
      { id: 's2', x: 0.54, y: 0.06, w: 0.42, h: 0.88, preferredOrientation: 'portrait', defaultMask: 'rect' },
    ],
  },
  {
    id: 'spread-2-full-bleed-split',
    name: '2 Ảnh Tràn lề Chẻ gáy',
    category: 'fashion',
    slotCount: 2,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.5, h: 1, fullBleed: true, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.5, y: 0, w: 0.5, h: 1, fullBleed: true, preferredOrientation: 'portrait' },
    ],
  },
  {
    id: 'spread-2-asymmetric-feature',
    name: '2 Ảnh Bất đối xứng Tạp chí',
    category: 'fashion',
    slotCount: 2,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.62, h: 1, preferredOrientation: 'landscape' },
      { id: 's2', x: 0.62, y: 0.12, w: 0.38, h: 0.76, preferredOrientation: 'portrait' },
    ],
  },
  {
    id: 'spread-2-left-full-right-frame',
    name: '2 Ảnh Tràn trái & Khung phải',
    category: 'korean',
    slotCount: 2,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.5, h: 1, fullBleed: true, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.58, y: 0.14, w: 0.34, h: 0.72, preferredOrientation: 'square' },
    ],
  },

  // ===== 3 PHOTO SPREADS =====
  {
    id: 'spread-3-hero-left',
    name: '3 Ảnh Chính trái & 2 Phụ phải',
    category: 'classic',
    slotCount: 3,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.56, h: 1, preferredOrientation: 'landscape' },
      { id: 's2', x: 0.56, y: 0, w: 0.44, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's3', x: 0.56, y: 0.5, w: 0.44, h: 0.5, preferredOrientation: 'landscape' },
    ],
  },
  {
    id: 'spread-3-hero-right',
    name: '3 Ảnh 2 Phụ trái & Chính phải',
    category: 'fashion',
    slotCount: 3,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.44, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's2', x: 0, y: 0.5, w: 0.44, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's3', x: 0.44, y: 0, w: 0.56, h: 1, preferredOrientation: 'portrait' },
    ],
  },
  {
    id: 'spread-3-triptych',
    name: '3 Ảnh Bộ ba Triptych Hàn Quốc',
    category: 'korean',
    slotCount: 3,
    slots: [
      { id: 's1', x: 0, y: 0.04, w: 0.3333, h: 0.92, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.3333, y: 0.04, w: 0.3334, h: 0.92, preferredOrientation: 'portrait' },
      { id: 's3', x: 0.6667, y: 0.04, w: 0.3333, h: 0.92, preferredOrientation: 'portrait' },
    ],
  },
  {
    id: 'spread-3-bleed-and-duo',
    name: '3 Ảnh Tràn trái & Hai khung ngang',
    category: 'fashion',
    slotCount: 3,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.5, h: 1, fullBleed: true, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.54, y: 0.08, w: 0.41, h: 0.4, preferredOrientation: 'landscape' },
      { id: 's3', x: 0.54, y: 0.52, w: 0.41, h: 0.4, preferredOrientation: 'landscape' },
    ],
  },

  // ===== 4 PHOTO SPREADS =====
  {
    id: 'spread-4-classic-grid',
    name: '4 Ảnh Lưới 2×2 Phóng sự',
    category: 'documentary',
    slotCount: 4,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.5, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's2', x: 0.5, y: 0, w: 0.5, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's3', x: 0, y: 0.5, w: 0.5, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's4', x: 0.5, y: 0.5, w: 0.5, h: 0.5, preferredOrientation: 'landscape' },
    ],
  },
  {
    id: 'spread-4-editorial-mix',
    name: '4 Ảnh Tạp chí Đa tỷ lệ',
    category: 'fashion',
    slotCount: 4,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.46, h: 1, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.46, y: 0, w: 0.54, h: 0.52, preferredOrientation: 'landscape' },
      { id: 's3', x: 0.46, y: 0.52, w: 0.27, h: 0.48, preferredOrientation: 'square' },
      { id: 's4', x: 0.73, y: 0.52, w: 0.27, h: 0.48, preferredOrientation: 'square' },
    ],
  },
  {
    id: 'spread-4-filmstrip-quartet',
    name: '4 Ảnh Dải điện ảnh Bốn cột',
    category: 'documentary',
    slotCount: 4,
    slots: [
      { id: 's1', x: 0, y: 0.08, w: 0.25, h: 0.84, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.25, y: 0.08, w: 0.25, h: 0.84, preferredOrientation: 'portrait' },
      { id: 's3', x: 0.5, y: 0.08, w: 0.25, h: 0.84, preferredOrientation: 'portrait' },
      { id: 's4', x: 0.75, y: 0.08, w: 0.25, h: 0.84, preferredOrientation: 'portrait' },
    ],
  },

  // ===== 5 & 6 PHOTO SPREADS =====
  {
    id: 'spread-5-story-mosaic',
    name: '5 Ảnh Kể chuyện Phóng sự',
    category: 'documentary',
    slotCount: 5,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.45, h: 1, preferredOrientation: 'portrait' },
      { id: 's2', x: 0.45, y: 0, w: 0.275, h: 0.5, preferredOrientation: 'square' },
      { id: 's3', x: 0.725, y: 0, w: 0.275, h: 0.5, preferredOrientation: 'square' },
      { id: 's4', x: 0.45, y: 0.5, w: 0.275, h: 0.5, preferredOrientation: 'square' },
      { id: 's5', x: 0.725, y: 0.5, w: 0.275, h: 0.5, preferredOrientation: 'square' },
    ],
  },
  {
    id: 'spread-6-gallery-grid',
    name: '6 Ảnh Lưới 3×2 Phóng sự cưới',
    category: 'documentary',
    slotCount: 6,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.3333, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's2', x: 0.3333, y: 0, w: 0.3334, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's3', x: 0.6667, y: 0, w: 0.3333, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's4', x: 0, y: 0.5, w: 0.3333, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's5', x: 0.3333, y: 0.5, w: 0.3334, h: 0.5, preferredOrientation: 'landscape' },
      { id: 's6', x: 0.6667, y: 0.5, w: 0.3333, h: 0.5, preferredOrientation: 'landscape' },
    ],
  },
  {
    id: 'spread-6-feature-strip',
    name: '6 Ảnh Điểm nhấn & Dải chi tiết',
    category: 'classic',
    slotCount: 6,
    slots: [
      { id: 's1', x: 0, y: 0, w: 0.5, h: 0.62, preferredOrientation: 'landscape' },
      { id: 's2', x: 0.5, y: 0, w: 0.5, h: 0.62, preferredOrientation: 'landscape' },
      { id: 's3', x: 0, y: 0.62, w: 0.25, h: 0.38, preferredOrientation: 'landscape' },
      { id: 's4', x: 0.25, y: 0.62, w: 0.25, h: 0.38, preferredOrientation: 'landscape' },
      { id: 's5', x: 0.5, y: 0.62, w: 0.25, h: 0.38, preferredOrientation: 'landscape' },
      { id: 's6', x: 0.75, y: 0.62, w: 0.25, h: 0.38, preferredOrientation: 'landscape' },
    ],
  },
];

export function getTemplateById(
  id: string,
  customTemplates: LayoutTemplate[] = []
): LayoutTemplate {
  return (
    customTemplates.find((t) => t.id === id) ??
    LAYOUT_TEMPLATES.find((t) => t.id === id) ??
    LAYOUT_TEMPLATES[0]
  );
}

export function createEmptySlot(
  slotId: string,
  photoId: string | null = null,
  maskShape?: SlotInstance['maskShape']
): SlotInstance {
  return {
    slotId,
    photoId,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    filter: 'none',
    fitMode: 'cover',
    maskShape: maskShape ?? 'rect',
  };
}

export const SAMPLE_PHOTOS: AlbumPhoto[] = [
  {
    id: 'sample-sunset',
    name: 'HoangHon_DoiThong_01.jpg',
    src: '/src/assets/images/album_couple_sunset_1796371618417.jpg',
    width: 1408,
    height: 768,
    orientation: 'landscape',
    fileSizeKB: 420,
    isSample: true,
  },
  {
    id: 'sample-bride',
    name: 'CoDau_CuaSoPhap_02.jpg',
    src: '/src/assets/images/album_bride_portrait_1796371619826.jpg',
    width: 896,
    height: 1152,
    orientation: 'portrait',
    fileSizeKB: 380,
    isSample: true,
  },
  {
    id: 'sample-groom',
    name: 'ChuRe_SanDa_03.jpg',
    src: '/src/assets/images/album_groom_detail_1796371621153.jpg',
    width: 896,
    height: 1152,
    orientation: 'portrait',
    fileSizeKB: 390,
    isSample: true,
  },
  {
    id: 'sample-table',
    name: 'TiecCuoi_LanTrang_04.jpg',
    src: '/src/assets/images/album_floral_table_1796371622712.jpg',
    width: 1152,
    height: 896,
    orientation: 'landscape',
    fileSizeKB: 410,
    isSample: true,
  },
  {
    id: 'sample-rings',
    name: 'NhanCuoi_GiayCotton_05.jpg',
    src: '/src/assets/images/album_rings_stilllife_1796371622660.jpg',
    width: 1024,
    height: 1024,
    orientation: 'square',
    fileSizeKB: 340,
    isSample: true,
  },
  {
    id: 'sample-dance',
    name: 'KhieuVu_DemTiec_06.jpg',
    src: '/src/assets/images/album_first_dance_1796371624793.jpg',
    width: 1152,
    height: 896,
    orientation: 'landscape',
    fileSizeKB: 365,
    isSample: true,
  },
];

export function createInitialProject(): AlbumProject {
  const spreads: AlbumSpread[] = [
    {
      id: 'spread-cover',
      title: 'Bìa Album',
      isCover: true,
      templateId: 'cover-arch-korean',
      backgroundColor: '#F3EFE7',
      backgroundTextureId: 'korean-silk',
      marginMm: 12,
      gapMm: 4,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: '#D4CFC5',
      slots: {
        s1: createEmptySlot('s1', 'sample-bride', 'arch'),
      },
      textLayers: [
        {
          id: 'txt-cover-title',
          text: 'Trăm Năm Hạnh Phúc',
          subText: 'MINH ANH & QUỐC BẢO  ·  12 . 10 . 2026',
          x: 28,
          y: 50,
          fontFamily: 'script',
          subFontFamily: 'sans',
          fontSizePct: 6.4,
          color: '#2B2825',
          align: 'center',
          letterSpacing: 3,
          weight: 400,
          italic: false,
          opacity: 1,
          rotation: 0,
          dividerStyle: 'line',
        },
      ],
      decorLayers: [
        {
          id: 'dec-cover-1',
          type: 'botanical-sprig',
          x: 28,
          y: 28,
          widthPct: 12,
          heightPct: 10,
          color: '#9B9483',
          opacity: 0.75,
          rotation: 0,
        },
      ],
    },
    {
      id: 'spread-1',
      title: 'Trang 01–02',
      templateId: 'spread-1-panoramic',
      backgroundColor: '#FFFFFF',
      backgroundTextureId: 'none',
      marginMm: 10,
      gapMm: 4,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: '#FFFFFF',
      slots: {
        s1: createEmptySlot('s1', 'sample-sunset'),
      },
      textLayers: [
        {
          id: 'txt-sp1',
          text: 'THE WEDDING STORY',
          subText: 'FOREVER BEGINS TODAY',
          x: 22,
          y: 84,
          fontFamily: 'serif',
          subFontFamily: 'sans',
          fontSizePct: 4.2,
          color: '#FFFFFF',
          align: 'center',
          letterSpacing: 18,
          weight: 400,
          italic: false,
          opacity: 0.92,
          rotation: 0,
          dividerStyle: 'line',
        },
      ],
      decorLayers: [],
    },
    {
      id: 'spread-2',
      title: 'Trang 03–04',
      templateId: 'spread-2-korean-arch',
      backgroundColor: '#F7F4EE',
      backgroundTextureId: 'cotton-paper',
      marginMm: 14,
      gapMm: 6,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: '#E5E2DC',
      slots: {
        s1: createEmptySlot('s1', 'sample-bride', 'arch'),
        s2: createEmptySlot('s2', 'sample-groom', 'rect'),
      },
      textLayers: [],
      decorLayers: [],
    },
    {
      id: 'spread-3',
      title: 'Trang 05–06',
      templateId: 'spread-3-hero-left',
      backgroundColor: '#F6F3EC',
      backgroundTextureId: 'cotton-paper',
      marginMm: 12,
      gapMm: 5,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: '#E5E2DC',
      slots: {
        s1: createEmptySlot('s1', 'sample-table'),
        s2: createEmptySlot('s2', 'sample-rings'),
        s3: createEmptySlot('s3', 'sample-dance'),
      },
      textLayers: [],
      decorLayers: [],
    },
  ];

  return {
    id: 'project-default',
    name: 'Album Cưới Đà Lạt 2026',
    updatedAt: new Date().toISOString(),
    sizeSpec: { ...ALBUM_SIZE_PRESETS[0] }, // 25 x 35 cm Vietnamese studio standard
    spreads,
    customTemplates: [],
  };
}
