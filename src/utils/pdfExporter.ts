import { jsPDF } from 'jspdf';
import {
  AlbumPhoto,
  AlbumProject,
  AlbumSizeSpec,
  AlbumSpread,
  ExportOptions,
} from '../types/album';
import { getCssFilter, getTemplateById } from '../data/presets';
import { computeSlotRect } from './printMetrics';

const MM_PER_INCH = 25.4;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export interface RenderSpreadCanvasOptions {
  targetDpi: number;
  includeBleed: boolean;
  includeCropMarks: boolean;
  includeSpineMarks: boolean;
}

/**
 * Renders an AlbumSpread to an offscreen high-resolution HTMLCanvasElement
 * suitable for print-ready PDF or Lab JPG/PNG export.
 */
export async function renderSpreadToCanvas(
  spread: AlbumSpread,
  photos: AlbumPhoto[],
  sizeSpec: AlbumSizeSpec,
  options: RenderSpreadCanvasOptions
): Promise<{
  canvas: HTMLCanvasElement;
  physicalWidthMm: number;
  physicalHeightMm: number;
}> {
  const trimWmm = sizeSpec.pageWidthMm * 2;
  const trimHmm = sizeSpec.pageHeightMm;
  const bleedMm = options.includeBleed ? sizeSpec.bleedMm : 0;
  const markPaddingMm = options.includeCropMarks ? 8 : 0;

  const totalWmm = trimWmm + bleedMm * 2 + markPaddingMm * 2;
  const totalHmm = trimHmm + bleedMm * 2 + markPaddingMm * 2;

  // Cap max canvas dimension safely for browser memory while preserving crisp print quality
  const rawPxPerMm = options.targetDpi / MM_PER_INCH;
  const maxCanvasEdge = 7600;
  const scaleFactor = Math.min(
    1,
    maxCanvasEdge / Math.max(totalWmm * rawPxPerMm, totalHmm * rawPxPerMm)
  );
  const pxPerMm = rawPxPerMm * scaleFactor;

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(totalWmm * pxPerMm));
  canvas.height = Math.max(1, Math.round(totalHmm * pxPerMm));

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo ngữ cảnh đồ họa Canvas 2D.');
  }

  // Outer sheet background (white for crop-mark margin)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bleedOriginX = markPaddingMm * pxPerMm;
  const bleedOriginY = markPaddingMm * pxPerMm;
  const bleedWpx = (trimWmm + bleedMm * 2) * pxPerMm;
  const bleedHpx = (trimHmm + bleedMm * 2) * pxPerMm;

  const trimOriginX = (markPaddingMm + bleedMm) * pxPerMm;
  const trimOriginY = (markPaddingMm + bleedMm) * pxPerMm;
  const trimWpx = trimWmm * pxPerMm;
  const trimHpx = trimHmm * pxPerMm;

  // Clip artwork inside bleed box
  ctx.save();
  ctx.beginPath();
  ctx.rect(bleedOriginX, bleedOriginY, bleedWpx, bleedHpx);
  ctx.clip();

  // Paper background color fills full bleed area
  ctx.fillStyle = spread.backgroundColor;
  ctx.fillRect(bleedOriginX, bleedOriginY, bleedWpx, bleedHpx);

  const template = getTemplateById(spread.templateId);
  const photoMap = new Map(photos.map((p) => [p.id, p]));

  // Draw each photo slot
  for (const slotDef of template.slots) {
    const slotInst = spread.slots[slotDef.id];
    const rect = computeSlotRect(slotDef, spread, sizeSpec);

    let sx = trimOriginX + rect.left * trimWpx;
    let sy = trimOriginY + rect.top * trimHpx;
    let sw = rect.width * trimWpx;
    let sh = rect.height * trimHpx;

    // Extend full-bleed edges into physical bleed area for print shop trimming
    if (slotDef.fullBleed && bleedMm > 0) {
      const bleedPx = bleedMm * pxPerMm;
      if (slotDef.x <= 0.001) {
        sx -= bleedPx;
        sw += bleedPx;
      }
      if (slotDef.x + slotDef.w >= 0.999) {
        sw += bleedPx;
      }
      if (slotDef.y <= 0.001) {
        sy -= bleedPx;
        sh += bleedPx;
      }
      if (slotDef.y + slotDef.h >= 0.999) {
        sh += bleedPx;
      }
    }

    const radiusPx = slotDef.fullBleed ? 0 : spread.cornerRadiusMm * pxPerMm;
    const photo = slotInst?.photoId ? photoMap.get(slotInst.photoId) : undefined;

    if (photo && slotInst) {
      try {
        const img = await loadImage(photo.src);
        ctx.save();
        drawRoundedRectPath(ctx, sx, sy, sw, sh, radiusPx);
        ctx.clip();

        ctx.filter = getCssFilter(slotInst.filter);

        const cx = sx + sw / 2;
        const cy = sy + sh / 2;
        ctx.translate(cx, cy);
        ctx.rotate((slotInst.rotation * Math.PI) / 180);

        const isQuarterTurn = slotInst.rotation === 90 || slotInst.rotation === 270;
        const boxW = isQuarterTurn ? sh : sw;
        const boxH = isQuarterTurn ? sw : sh;

        const imgAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const boxAspect = boxW / Math.max(1, boxH);

        let drawW: number;
        let drawH: number;
        if (slotInst.fitMode === 'contain') {
          if (imgAspect > boxAspect) {
            drawW = boxW;
            drawH = boxW / imgAspect;
          } else {
            drawH = boxH;
            drawW = boxH * imgAspect;
          }
        } else {
          if (imgAspect > boxAspect) {
            drawH = boxH;
            drawW = boxH * imgAspect;
          } else {
            drawW = boxW;
            drawH = boxW / imgAspect;
          }
        }

        drawW *= slotInst.scale;
        drawH *= slotInst.scale;

        const maxPanX = Math.max(0, (drawW - boxW) / 2);
        const maxPanY = Math.max(0, (drawH - boxH) / 2);
        const panPxX = (slotInst.offsetX / 50) * maxPanX;
        const panPxY = (slotInst.offsetY / 50) * maxPanY;

        ctx.drawImage(img, -drawW / 2 + panPxX, -drawH / 2 + panPxY, drawW, drawH);
        ctx.restore();

        // Optional frame border
        if (!slotDef.fullBleed && spread.borderWidthMm > 0) {
          ctx.save();
          drawRoundedRectPath(ctx, sx, sy, sw, sh, radiusPx);
          ctx.strokeStyle = spread.borderColor;
          ctx.lineWidth = spread.borderWidthMm * pxPerMm;
          ctx.stroke();
          ctx.restore();
        }
      } catch {
        // Fallback neutral rectangle if image fails
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(sx, sy, sw, sh);
      }
    }
  }

  // Draw Text Layers
  for (const layer of spread.textLayers) {
    ctx.save();
    const fontSizePx = (layer.fontSizePct / 100) * trimHpx;
    const fontFace =
      layer.fontFamily === 'serif'
        ? '"Cormorant Garamond", Georgia, serif'
        : '"Plus Jakarta Sans", sans-serif';
    const fontStyle = layer.italic ? 'italic' : 'normal';
    ctx.font = `${fontStyle} ${layer.weight} ${fontSizePx}px ${fontFace}`;
    ctx.fillStyle = layer.color;
    ctx.textAlign = layer.align;
    ctx.textBaseline = 'middle';

    const tx = trimOriginX + (layer.x / 100) * trimWpx;
    const ty = trimOriginY + (layer.y / 100) * trimHpx;

    // Apply letter spacing manually for consistent PDF output across browsers
    const trackingPx = (layer.letterSpacing / 100) * fontSizePx;
    if (Math.abs(trackingPx) > 0.2) {
      const chars = Array.from(layer.text);
      const charWidths = chars.map((c) => ctx.measureText(c).width);
      const totalWidth =
        charWidths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);

      let cursorX = tx;
      if (layer.align === 'center') cursorX = tx - totalWidth / 2;
      if (layer.align === 'right') cursorX = tx - totalWidth;

      ctx.textAlign = 'left';
      chars.forEach((ch, idx) => {
        ctx.fillText(ch, cursorX, ty);
        cursorX += charWidths[idx] + trackingPx;
      });
    } else {
      ctx.fillText(layer.text, tx, ty);
    }
    ctx.restore();
  }

  ctx.restore(); // End bleed clip

  // Draw Print Shop Crop Marks & Center Spine Registration Marks outside the bleed box
  if (options.includeCropMarks) {
    ctx.save();
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = Math.max(1, 0.25 * pxPerMm);

    const markLen = 5 * pxPerMm;
    const markOffset = 2 * pxPerMm;

    const corners = [
      { x: trimOriginX, y: trimOriginY, dx: -1, dy: -1 },
      { x: trimOriginX + trimWpx, y: trimOriginY, dx: 1, dy: -1 },
      { x: trimOriginX, y: trimOriginY + trimHpx, dx: -1, dy: 1 },
      { x: trimOriginX + trimWpx, y: trimOriginY + trimHpx, dx: 1, dy: 1 },
    ];

    for (const c of corners) {
      // Horizontal mark
      ctx.beginPath();
      ctx.moveTo(c.x + c.dx * (bleedMm * pxPerMm + markOffset), c.y);
      ctx.lineTo(c.x + c.dx * (bleedMm * pxPerMm + markOffset + markLen), c.y);
      ctx.stroke();

      // Vertical mark
      ctx.beginPath();
      ctx.moveTo(c.x, c.y + c.dy * (bleedMm * pxPerMm + markOffset));
      ctx.lineTo(c.x, c.y + c.dy * (bleedMm * pxPerMm + markOffset + markLen));
      ctx.stroke();
    }

    // Center fold / spine mark
    if (options.includeSpineMarks) {
      const centerX = trimOriginX + trimWpx / 2;
      ctx.setLineDash([2 * pxPerMm, 1.5 * pxPerMm]);
      ctx.beginPath();
      ctx.moveTo(centerX, trimOriginY - bleedMm * pxPerMm - markOffset);
      ctx.lineTo(centerX, trimOriginY - bleedMm * pxPerMm - markOffset - markLen);
      ctx.moveTo(centerX, trimOriginY + trimHpx + bleedMm * pxPerMm + markOffset);
      ctx.lineTo(centerX, trimOriginY + trimHpx + bleedMm * pxPerMm + markOffset + markLen);
      ctx.stroke();
    }

    ctx.restore();
  }

  return {
    canvas,
    physicalWidthMm: totalWmm,
    physicalHeightMm: totalHmm,
  };
}

/**
 * Exports the entire album project to a print-ready high-resolution PDF file.
 */
export async function exportAlbumToPdf(
  project: AlbumProject,
  photos: AlbumPhoto[],
  options: ExportOptions,
  onProgress?: (current: number, total: number, label: string) => void
): Promise<void> {
  const { sizeSpec, spreads } = project;
  const splitSinglePages = options.format === 'pdf-single';

  const bleedMm = options.includeBleed ? sizeSpec.bleedMm : 0;
  const markPaddingMm = options.includeCropMarks ? 8 : 0;

  const pageWmm = splitSinglePages
    ? sizeSpec.pageWidthMm + bleedMm + markPaddingMm
    : sizeSpec.pageWidthMm * 2 + bleedMm * 2 + markPaddingMm * 2;
  const pageHmm = sizeSpec.pageHeightMm + bleedMm * 2 + markPaddingMm * 2;

  const orientation = pageWmm >= pageHmm ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: [pageWmm, pageHmm],
    compress: true,
  });

  const totalSteps = spreads.length;
  let isFirstPdfPage = true;

  for (let i = 0; i < spreads.length; i++) {
    const spread = spreads[i];
    onProgress?.(i + 1, totalSteps, `Đang kết xuất ${spread.title} (${options.targetDpi} DPI)...`);

    const { canvas } = await renderSpreadToCanvas(spread, photos, sizeSpec, {
      targetDpi: options.targetDpi,
      includeBleed: options.includeBleed,
      includeCropMarks: options.includeCropMarks && !splitSinglePages,
      includeSpineMarks: options.includeSpineMarks && !splitSinglePages,
    });

    if (splitSinglePages) {
      const halfW = Math.floor(canvas.width / 2);
      const fullH = canvas.height;

      for (let side = 0; side < 2; side++) {
        const subCanvas = document.createElement('canvas');
        subCanvas.width = halfW;
        subCanvas.height = fullH;
        const subCtx = subCanvas.getContext('2d');
        if (subCtx) {
          subCtx.drawImage(canvas, side * halfW, 0, halfW, fullH, 0, 0, halfW, fullH);
        }

        const dataUrl = subCanvas.toDataURL('image/jpeg', options.jpegQuality);
        if (!isFirstPdfPage) {
          pdf.addPage([pageWmm, pageHmm], orientation);
        }
        isFirstPdfPage = false;
        pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWmm, pageHmm, undefined, 'FAST');
      }
    } else {
      const dataUrl = canvas.toDataURL('image/jpeg', options.jpegQuality);
      if (!isFirstPdfPage) {
        pdf.addPage([pageWmm, pageHmm], orientation);
      }
      isFirstPdfPage = false;
      pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWmm, pageHmm, undefined, 'FAST');
    }

    // Yield briefly so UI progress bar updates smoothly
    await new Promise((r) => setTimeout(r, 30));
  }

  const safeName = (options.fileName || project.name || 'Lumina_Album')
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '_');
  pdf.save(`${safeName}_${options.targetDpi}DPI.pdf`);
}

/**
 * Exports the currently active spread as a single high-resolution JPG or PNG image file.
 */
export async function exportSpreadToImage(
  spread: AlbumSpread,
  photos: AlbumPhoto[],
  sizeSpec: AlbumSizeSpec,
  options: ExportOptions
): Promise<void> {
  const { canvas } = await renderSpreadToCanvas(spread, photos, sizeSpec, {
    targetDpi: options.targetDpi,
    includeBleed: options.includeBleed,
    includeCropMarks: options.includeCropMarks,
    includeSpineMarks: options.includeSpineMarks,
  });

  const isPng = options.format === 'png-current';
  const mime = isPng ? 'image/png' : 'image/jpeg';
  const ext = isPng ? 'png' : 'jpg';
  const dataUrl = canvas.toDataURL(mime, isPng ? undefined : options.jpegQuality);

  const link = document.createElement('a');
  const safeName = (options.fileName || spread.title || 'Spread')
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '_');
  link.download = `${safeName}_${options.targetDpi}DPI.${ext}`;
  link.href = dataUrl;
  link.click();
}
