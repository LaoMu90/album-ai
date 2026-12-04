import {
  AlbumPhoto,
  AlbumSizeSpec,
  AlbumSpread,
  LayoutSlotDef,
  MeasurementUnit,
  SlotInstance,
} from '../types/album';

const MM_PER_INCH = 25.4;

export interface SpreadPhysicalMetrics {
  spreadWidthMm: number;
  spreadHeightMm: number;
  bleedMm: number;
  fullWidthWithBleedMm: number;
  fullHeightWithBleedMm: number;
  trimPixelWidth: number;
  trimPixelHeight: number;
  bleedPixelWidth: number;
  bleedPixelHeight: number;
  aspectRatio: number;
}

export function getSpreadMetrics(spec: AlbumSizeSpec): SpreadPhysicalMetrics {
  const spreadWidthMm = spec.pageWidthMm * 2;
  const spreadHeightMm = spec.pageHeightMm;
  const bleedMm = spec.bleedMm;
  const fullWidthWithBleedMm = spreadWidthMm + bleedMm * 2;
  const fullHeightWithBleedMm = spreadHeightMm + bleedMm * 2;

  const trimPixelWidth = Math.round((spreadWidthMm / MM_PER_INCH) * spec.dpi);
  const trimPixelHeight = Math.round((spreadHeightMm / MM_PER_INCH) * spec.dpi);
  const bleedPixelWidth = Math.round((fullWidthWithBleedMm / MM_PER_INCH) * spec.dpi);
  const bleedPixelHeight = Math.round((fullHeightWithBleedMm / MM_PER_INCH) * spec.dpi);

  return {
    spreadWidthMm,
    spreadHeightMm,
    bleedMm,
    fullWidthWithBleedMm,
    fullHeightWithBleedMm,
    trimPixelWidth,
    trimPixelHeight,
    bleedPixelWidth,
    bleedPixelHeight,
    aspectRatio: spreadWidthMm / spreadHeightMm,
  };
}

export function formatLength(mm: number, unit: MeasurementUnit): string {
  if (unit === 'mm') return `${Math.round(mm)} mm`;
  if (unit === 'in') return `${(mm / MM_PER_INCH).toFixed(1)} in`;
  const cm = mm / 10;
  return `${Number.isInteger(cm) ? cm : cm.toFixed(1)} cm`;
}

export function convertToMm(value: number, unit: MeasurementUnit): number {
  if (unit === 'mm') return value;
  if (unit === 'in') return value * MM_PER_INCH;
  return value * 10;
}

export function convertFromMm(mm: number, unit: MeasurementUnit): number {
  if (unit === 'mm') return Math.round(mm * 10) / 10;
  if (unit === 'in') return Math.round((mm / MM_PER_INCH) * 100) / 100;
  return Math.round((mm / 10) * 100) / 100;
}

export interface ComputedSlotRect {
  /** Normalized 0..1 relative to spread trim area */
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes exact normalized geometry (0..1) of a slot within the spread trim box,
 * accounting for physical marginMm and gapMm relative to the spread's real mm size.
 */
export function computeSlotRect(
  slotDef: LayoutSlotDef,
  spread: AlbumSpread,
  spec: AlbumSizeSpec
): ComputedSlotRect {
  const spreadW = spec.pageWidthMm * 2;
  const spreadH = spec.pageHeightMm;

  if (slotDef.fullBleed) {
    return {
      left: slotDef.x,
      top: slotDef.y,
      width: slotDef.w,
      height: slotDef.h,
    };
  }

  const marginX = Math.min(spread.marginMm / spreadW, 0.25);
  const marginY = Math.min(spread.marginMm / spreadH, 0.25);
  const innerW = 1 - marginX * 2;
  const innerH = 1 - marginY * 2;

  const halfGapX = (spread.gapMm / 2) / spreadW;
  const halfGapY = (spread.gapMm / 2) / spreadH;

  let left = marginX + slotDef.x * innerW;
  let top = marginY + slotDef.y * innerH;
  let right = marginX + (slotDef.x + slotDef.w) * innerW;
  let bottom = marginY + (slotDef.y + slotDef.h) * innerH;

  // Apply half-gap inset only on interior edges (not touching outer margin 0 or 1)
  if (slotDef.x > 0.001) left += halfGapX;
  if (slotDef.x + slotDef.w < 0.999) right -= halfGapX;
  if (slotDef.y > 0.001) top += halfGapY;
  if (slotDef.y + slotDef.h < 0.999) bottom -= halfGapY;

  return {
    left,
    top,
    width: Math.max(0.02, right - left),
    height: Math.max(0.02, bottom - top),
  };
}

export type DpiQualityLevel = 'optimal' | 'good' | 'low';

export interface SlotDpiEvaluation {
  effectiveDpi: number;
  level: DpiQualityLevel;
  label: string;
  slotWidthMm: number;
  slotHeightMm: number;
}

/**
 * Evaluates effective print DPI of an image placed in a slot.
 */
export function evaluateSlotDpi(
  photo: AlbumPhoto,
  slotDef: LayoutSlotDef,
  slotInst: SlotInstance,
  spread: AlbumSpread,
  spec: AlbumSizeSpec
): SlotDpiEvaluation {
  const rect = computeSlotRect(slotDef, spread, spec);
  const spreadW = spec.pageWidthMm * 2;
  const spreadH = spec.pageHeightMm;

  const slotWidthMm = rect.width * spreadW;
  const slotHeightMm = rect.height * spreadH;

  const slotWidthIn = slotWidthMm / MM_PER_INCH;
  const slotHeightIn = slotHeightMm / MM_PER_INCH;

  const rotated = slotInst.rotation === 90 || slotInst.rotation === 270;
  const imgW = rotated ? photo.height : photo.width;
  const imgH = rotated ? photo.width : photo.height;

  const imgRatio = imgW / imgH;
  const slotRatio = slotWidthMm / slotHeightMm;

  // In cover mode, determine how many pixels of the source image span the slot
  let usedImgW = imgW;
  let usedImgH = imgH;
  if (slotInst.fitMode === 'cover') {
    if (imgRatio > slotRatio) {
      usedImgW = imgH * slotRatio;
    } else {
      usedImgH = imgW / slotRatio;
    }
  }

  // Account for user zoom scale (>1 crops further, lowering effective DPI)
  const effectivePixelsW = usedImgW / Math.max(1, slotInst.scale);
  const effectivePixelsH = usedImgH / Math.max(1, slotInst.scale);

  const dpiX = effectivePixelsW / Math.max(0.1, slotWidthIn);
  const dpiY = effectivePixelsH / Math.max(0.1, slotHeightIn);
  const effectiveDpi = Math.round(Math.min(dpiX, dpiY));

  let level: DpiQualityLevel = 'optimal';
  let label = 'Đạt chuẩn in nét';
  if (effectiveDpi < 150) {
    level = 'low';
    label = 'Độ phân giải thấp';
  } else if (effectiveDpi < 250) {
    level = 'good';
    label = 'Khá — chấp nhận được';
  }

  return {
    effectiveDpi,
    level,
    label,
    slotWidthMm: Math.round(slotWidthMm),
    slotHeightMm: Math.round(slotHeightMm),
  };
}
