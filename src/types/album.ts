export type PhotoOrientation = 'landscape' | 'portrait' | 'square';

export type PhotoFilter =
  | 'none'
  | 'warm-film'
  | 'bw-silver'
  | 'editorial-fade'
  | 'crisp-contrast';

export type MeasurementUnit = 'cm' | 'mm' | 'in';

export type BindingType = 'layflat' | 'photobook';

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
}

export type LayoutCategory = 'cover' | 'minimal' | 'editorial' | 'collage' | 'panoramic';

export interface LayoutTemplate {
  id: string;
  name: string;
  category: LayoutCategory;
  isCover?: boolean;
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
}

export interface TextLayer {
  id: string;
  text: string;
  /** Percentage 0..100 across spread */
  x: number;
  /** Percentage 0..100 down spread */
  y: number;
  fontFamily: 'serif' | 'sans';
  /** Font size as percentage of spread height (e.g. 4.5 = 4.5% of spread height) */
  fontSizePct: number;
  color: string;
  align: 'left' | 'center' | 'right';
  letterSpacing: number; // em units * 100 (e.g., 12 -> 0.12em)
  weight: 400 | 600;
  italic: boolean;
}

export interface AlbumSpread {
  id: string;
  title: string;
  isCover?: boolean;
  templateId: string;
  backgroundColor: string;
  marginMm: number;
  gapMm: number;
  cornerRadiusMm: number;
  borderWidthMm: number;
  borderColor: string;
  slots: Record<string, SlotInstance>;
  textLayers: TextLayer[];
}

export interface AlbumProject {
  id: string;
  name: string;
  updatedAt: string;
  sizeSpec: AlbumSizeSpec;
  spreads: AlbumSpread[];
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
  density: AutoBuildDensity;
  includeCover: boolean;
  coverTitle: string;
  coverSubtitle: string;
  backgroundColor: string;
  marginMm: number;
  gapMm: number;
}

export interface ExportOptions {
  format: 'pdf-spread' | 'pdf-single' | 'jpg-current' | 'png-current';
  targetDpi: 150 | 250 | 300 | 350;
  includeBleed: boolean;
  includeCropMarks: boolean;
  includeSpineMarks: boolean;
  jpegQuality: number; // 0.85 to 0.98
  fileName: string;
}
