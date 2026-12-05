export type PhotoOrientation = 'landscape' | 'portrait' | 'square';

export type PhotoFilter =
  | 'none'
  | 'korean-clean'
  | 'warm-film'
  | 'bw-silver'
  | 'editorial-fade'
  | 'crisp-contrast';

export type SlotMaskShape = 'rect' | 'rounded' | 'arch' | 'oval';

export type MeasurementUnit = 'cm' | 'mm' | 'in';

export type BindingType = 'layflat' | 'photobook';

export type AlbumConceptStyle = 'korean' | 'fashion' | 'documentary' | 'classic';

export interface AlbumPhoto {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  orientation: PhotoOrientation;
  fileSizeKB?: number;
  isSample?: boolean;
}

export interface AlbumSizeSpec {
  id: string;
  name: string;
  description: string;
  /** Single page width in millimeters (full double spread = pageWidthMm * 2) */
  pageWidthMm: number;
  /** Page height in millimeters */
  pageHeightMm: number;
  /** Target print DPI */
  dpi: number;
  /** Bleed margin per outer edge in mm */
  bleedMm: number;
  /** Binding construction */
  binding: BindingType;
  /** Preferred display unit */
  unit: MeasurementUnit;
}

export interface LayoutSlotDef {
  id: string;
  /** Normalized 0..1 position inside spread width */
  x: number;
  /** Normalized 0..1 position inside spread height */
  y: number;
  /** Normalized 0..1 width */
  w: number;
  /** Normalized 0..1 height */
  h: number;
  /** If true, ignores outer spread margin to reach full edge/bleed */
  fullBleed?: boolean;
  preferredOrientation?: PhotoOrientation | 'any';
  defaultMask?: SlotMaskShape;
}

export type LayoutCategory = 'cover' | 'korean' | 'fashion' | 'documentary' | 'classic' | 'custom';

export interface LayoutTemplate {
  id: string;
  name: string;
  category: LayoutCategory;
  isCover?: boolean;
  isCustom?: boolean;
  slotCount: number;
  slots: LayoutSlotDef[];
}

export interface SlotInstance {
  slotId: string;
  photoId: string | null;
  scale: number; // 1.0 to 3.0
  offsetX: number; // -50 to 50 (%)
  offsetY: number; // -50 to 50 (%)
  rotation: 0 | 90 | 180 | 270;
  filter: PhotoFilter;
  fitMode: 'cover' | 'contain';
  maskShape?: SlotMaskShape;
}

export type TypographyFontFamily = 'serif' | 'sans' | 'script';

export type TypoLanguage = 'vi' | 'en' | 'kr' | 'cn';

export interface TypoPreset {
  id: string;
  name: string;
  language: TypoLanguage;
  category: 'cover' | 'romantic' | 'minimal' | 'date';
  mainText: string;
  subText?: string;
  fontFamily: TypographyFontFamily;
  subFontFamily?: TypographyFontFamily;
  fontSizePct: number;
  letterSpacing: number;
  italic?: boolean;
  dividerStyle?: 'none' | 'line' | 'diamond' | 'bracket';
}

export interface TextLayer {
  id: string;
  text: string;
  subText?: string;
  /** Percentage 0..100 across spread */
  x: number;
  /** Percentage 0..100 down spread */
  y: number;
  fontFamily: TypographyFontFamily;
  subFontFamily?: TypographyFontFamily;
  /** Font size as percentage of spread height */
  fontSizePct: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing: number; // em units * 100
  weight: 400 | 600;
  italic: boolean;
  opacity?: number; // 0.1 to 1
  rotation?: number; // -45 to 45 deg
  dividerStyle?: 'none' | 'line' | 'diamond' | 'bracket';
}

export type DecorOrnamentType =
  | 'double-frame'
  | 'corner-brackets'
  | 'arch-outline'
  | 'minimal-line'
  | 'botanical-sprig'
  | 'seal-ring'
  | 'heart-minimal'
  | 'film-border';

export interface DecorPreset {
  id: string;
  name: string;
  type: DecorOrnamentType;
  defaultWidthPct: number;
  defaultHeightPct: number;
  defaultColor: string;
}

export interface DecorLayer {
  id: string;
  type: DecorOrnamentType;
  x: number; // 0..100%
  y: number; // 0..100%
  widthPct: number; // % of spread width
  heightPct: number; // % of spread height
  color: string;
  opacity: number; // 0.1 to 1
  rotation: number; // -180 to 180
}

export type PaperTextureId =
  | 'none'
  | 'cotton-paper'
  | 'korean-silk'
  | 'linen-warm'
  | 'travertine-light'
  | 'studio-matte-dark'
  | 'soft-champagne-glow';

export interface PaperTexturePreset {
  id: PaperTextureId;
  name: string;
  description: string;
  baseHex: string;
  cssBackground: string;
  isDark: boolean;
}

export interface AlbumSpread {
  id: string;
  title: string;
  isCover?: boolean;
  templateId: string;
  backgroundColor: string;
  backgroundTextureId?: PaperTextureId;
  backgroundImageSrc?: string | null;
  marginMm: number;
  gapMm: number;
  cornerRadiusMm: number;
  borderWidthMm: number;
  borderColor: string;
  slots: Record<string, SlotInstance>;
  textLayers: TextLayer[];
  decorLayers?: DecorLayer[];
}

export interface AlbumProject {
  id: string;
  name: string;
  updatedAt: string;
  sizeSpec: AlbumSizeSpec;
  spreads: AlbumSpread[];
  customTemplates?: LayoutTemplate[];
}

export interface CanvasGuideOptions {
  showBleed: boolean;
  showSafeZone: boolean;
  showSpine: boolean;
  showDpiBadges: boolean;
}

export type AutoBuildDensity = 'minimal' | 'balanced' | 'dense';

export interface AutoBuildOptions {
  source: 'all' | 'unused';
  concept: AlbumConceptStyle;
  density: AutoBuildDensity;
  includeCover: boolean;
  includeAccentTypos: boolean;
  coverTitle: string;
  coverSubtitle: string;
  backgroundColor: string;
  backgroundTextureId: PaperTextureId;
  marginMm: number;
  gapMm: number;
}

export interface ExportOptions {
  format: 'pdf-spread' | 'pdf-single' | 'pdf-client-demo' | 'jpg-current' | 'png-current';
  targetDpi: 150 | 250 | 300 | 350;
  includeBleed: boolean;
  includeCropMarks: boolean;
  includeSpineMarks: boolean;
  jpegQuality: number; // 0.85 to 0.98
  fileName: string;
}
