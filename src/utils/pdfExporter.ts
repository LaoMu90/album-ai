import { jsPDF } from 'jspdf';
import {
  AlbumPhoto,
  AlbumProject,
  AlbumSizeSpec,
  AlbumSpread,
  DecorLayer,
  ExportOptions,
  LayoutTemplate,
  PaperTextureId,
  SlotMaskShape,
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

function traceSlotMaskPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  maskShape?: SlotMaskShape
) {
  ctx.beginPath();
  if (maskShape === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (maskShape === 'arch') {
    const r = Math.min(w / 2, h / 2);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arc(x + w / 2, y + r, r, Math.PI, 0, false);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    return;
  }

  const effRadius =
    maskShape === 'rounded'
      ? Math.max(radius, Math.min(w, h) * 0.08)
      : Math.max(0, Math.min(radius, w / 2, h / 2));

  ctx.moveTo(x + effRadius, y);
  ctx.arcTo(x + w, y, x + w, y + h, effRadius);
  ctx.arcTo(x + w, y + h, x, y + h, effRadius);
  ctx.arcTo(x, y + h, x, y, effRadius);
  ctx.arcTo(x, y, x + w, y, effRadius);
  ctx.closePath();
}

function drawPaperTextureBackground(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseColor: string,
  textureId?: PaperTextureId
) {
  ctx.fillStyle = baseColor;
  ctx.fillRect(x, y, w, h);

  if (!textureId || textureId === 'none') return;

  ctx.save();
  if (textureId === 'korean-silk' || textureId === 'travertine-light') {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (textureId === 'korean-silk') {
      grad.addColorStop(0, '#FBF9F4');
      grad.addColorStop(0.55, '#EFE9DE');
      grad.addColorStop(1, '#F6F2EA');
    } else {
      grad.addColorStop(0, '#EAE7E1');
      grad.addColorStop(0.5, '#DFDCD5');
      grad.addColorStop(1, '#E7E4DE');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  } else if (textureId === 'soft-champagne-glow') {
    const grad = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.35,
      w * 0.05,
      x + w * 0.5,
      y + h * 0.35,
      w * 0.65
    );
    grad.addColorStop(0, '#FFFDF9');
    grad.addColorStop(1, '#F1E6D6');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  } else if (textureId === 'studio-matte-dark') {
    const grad = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.4,
      w * 0.05,
      x + w * 0.5,
      y + h * 0.4,
      w * 0.65
    );
    grad.addColorStop(0, '#24262D');
    grad.addColorStop(1, '#16171B');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  } else if (textureId === 'linen-warm' || textureId === 'cotton-paper') {
    const step = Math.max(4, Math.round(w / 260));
    ctx.strokeStyle = 'rgba(135, 120, 96, 0.045)';
    ctx.lineWidth = Math.max(1, step * 0.25);
    for (let lx = x; lx < x + w; lx += step) {
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx, y + h);
      ctx.stroke();
    }
    if (textureId === 'linen-warm') {
      for (let ly = y; ly < y + h; ly += step) {
        ctx.beginPath();
        ctx.moveTo(x, ly);
        ctx.lineTo(x + w, ly);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawDecorOrnament(
  ctx: CanvasRenderingContext2D,
  decor: DecorLayer,
  trimOriginX: number,
  trimOriginY: number,
  trimWpx: number,
  trimHpx: number
) {
  const cx = trimOriginX + (decor.x / 100) * trimWpx;
  const cy = trimOriginY + (decor.y / 100) * trimHpx;
  const w = (decor.widthPct / 100) * trimWpx;
  const h = (decor.heightPct / 100) * trimHpx;
  const strokeUnit = Math.max(1, trimHpx / 700);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((decor.rotation * Math.PI) / 180);
  ctx.globalAlpha = decor.opacity;
  ctx.strokeStyle = decor.color;
  ctx.fillStyle = decor.color;

  const x = -w / 2;
  const y = -h / 2;

  switch (decor.type) {
    case 'double-frame': {
      ctx.lineWidth = strokeUnit * 1.4;
      ctx.strokeRect(x, y, w, h);
      const inset = Math.min(w, h) * 0.03;
      ctx.lineWidth = strokeUnit * 0.8;
      ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
      break;
    }
    case 'corner-brackets': {
      const len = Math.min(w, h) * 0.14;
      ctx.lineWidth = strokeUnit * 2;
      const pts: [number, number, number, number][] = [
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x, y + h, 1, -1],
        [x + w, y + h, -1, -1],
      ];
      for (const [px, py, dx, dy] of pts) {
        ctx.beginPath();
        ctx.moveTo(px, py + dy * len);
        ctx.lineTo(px, py);
        ctx.lineTo(px + dx * len, py);
        ctx.stroke();
      }
      break;
    }
    case 'arch-outline': {
      const r = Math.min(w / 2, h / 2);
      ctx.lineWidth = strokeUnit * 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.arc(0, y + r, r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'minimal-line': {
      ctx.lineWidth = strokeUnit * 1.2;
      const gap = strokeUnit * 10;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(-gap, 0);
      ctx.moveTo(gap, 0);
      ctx.lineTo(x + w, 0);
      ctx.stroke();
      ctx.save();
      ctx.rotate(Math.PI / 4);
      const d = strokeUnit * 5;
      ctx.strokeRect(-d / 2, -d / 2, d, d);
      ctx.restore();
      break;
    }
    case 'botanical-sprig': {
      ctx.lineWidth = strokeUnit * 1.3;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.1, y + h * 0.7);
      ctx.quadraticCurveTo(0, y + h * 0.3, x + w * 0.9, y + h * 0.38);
      ctx.stroke();
      const leaves: [number, number, number][] = [
        [-w * 0.2, -h * 0.02, -0.5],
        [-w * 0.02, -h * 0.1, -0.4],
        [w * 0.16, -h * 0.13, -0.3],
        [-w * 0.08, h * 0.08, 0.55],
        [w * 0.12, h * 0.02, 0.45],
      ];
      for (const [lx, ly, ang] of leaves) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.08, h * 0.08, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'seal-ring': {
      const r = Math.min(w, h) * 0.46;
      ctx.lineWidth = strokeUnit * 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([strokeUnit * 3, strokeUnit * 3]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `400 ${Math.round(r * 0.24)}px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText('FOREVER', 0, -r * 0.08);
      ctx.font = `400 ${Math.round(r * 0.16)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillText('EST · 2026', 0, r * 0.2);
      break;
    }
    case 'heart-minimal': {
      const s = Math.min(w, h) * 0.45;
      ctx.lineWidth = strokeUnit * 1.8;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.7);
      ctx.bezierCurveTo(-s * 1.1, s * 0.1, -s * 0.9, -s * 0.8, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 0.9, -s * 0.8, s * 1.1, s * 0.1, 0, s * 0.7);
      ctx.stroke();
      break;
    }
    case 'film-border': {
      ctx.lineWidth = strokeUnit * 2.4;
      ctx.strokeRect(x, y, w, h);
      const insetX = w * 0.08;
      const insetY = h * 0.04;
      ctx.lineWidth = strokeUnit * 1.1;
      ctx.strokeRect(x + insetX, y + insetY, w - insetX * 2, h - insetY * 2);
      const holeW = w * 0.036;
      const holeH = h * 0.055;
      for (let i = 0; i < 7; i++) {
        const hy = y + h * (0.08 + i * 0.128);
        ctx.fillRect(x + w * 0.022, hy, holeW, holeH);
        ctx.fillRect(x + w - w * 0.022 - holeW, hy, holeW, holeH);
      }
      break;
    }
  }

  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign,
  trackingPx: number
) {
  if (Math.abs(trackingPx) <= 0.2) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }

  const chars = Array.from(text);
  const charWidths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth =
    charWidths.reduce((sum, w) => sum + w, 0) + trackingPx * Math.max(0, chars.length - 1);

  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  if (align === 'right') cursorX = x - totalWidth;

  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += charWidths[idx] + trackingPx;
  });
}

export interface RenderSpreadCanvasOptions {
  targetDpi: number;
  includeBleed: boolean;
  includeCropMarks: boolean;
  includeSpineMarks: boolean;
  customTemplates?: LayoutTemplate[];
}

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

  ctx.save();
  ctx.beginPath();
  ctx.rect(bleedOriginX, bleedOriginY, bleedWpx, bleedHpx);
  ctx.clip();

  // Draw Background (Custom image OR Paper texture OR solid color)
  if (spread.backgroundImageSrc) {
    try {
      const bgImg = await loadImage(spread.backgroundImageSrc);
      const bgAspect = bgImg.naturalWidth / Math.max(1, bgImg.naturalHeight);
      const boxAspect = bleedWpx / Math.max(1, bleedHpx);
      let dw = bleedWpx;
      let dh = bleedHpx;
      if (bgAspect > boxAspect) {
        dw = bleedHpx * bgAspect;
      } else {
        dh = bleedWpx / bgAspect;
      }
      ctx.drawImage(
        bgImg,
        bleedOriginX + (bleedWpx - dw) / 2,
        bleedOriginY + (bleedHpx - dh) / 2,
        dw,
        dh
      );
    } catch {
      drawPaperTextureBackground(
        ctx,
        bleedOriginX,
        bleedOriginY,
        bleedWpx,
        bleedHpx,
        spread.backgroundColor,
        spread.backgroundTextureId
      );
    }
  } else {
    drawPaperTextureBackground(
      ctx,
      bleedOriginX,
      bleedOriginY,
      bleedWpx,
      bleedHpx,
      spread.backgroundColor,
      spread.backgroundTextureId
    );
  }

  const template = getTemplateById(spread.templateId, options.customTemplates ?? []);
  const photoMap = new Map(photos.map((p) => [p.id, p]));

  // Draw Photo Slots with Masks
  for (const slotDef of template.slots) {
    const slotInst = spread.slots[slotDef.id];
    const rect = computeSlotRect(slotDef, spread, sizeSpec);

    let sx = trimOriginX + rect.left * trimWpx;
    let sy = trimOriginY + rect.top * trimHpx;
    let sw = rect.width * trimWpx;
    let sh = rect.height * trimHpx;

    if (slotDef.fullBleed && bleedMm > 0) {
      const bleedPx = bleedMm * pxPerMm;
      if (slotDef.x <= 0.001) {
        sx -= bleedPx;
        sw += bleedPx;
      }
      if (slotDef.x + slotDef.w >= 0.999) sw += bleedPx;
      if (slotDef.y <= 0.001) {
        sy -= bleedPx;
        sh += bleedPx;
      }
      if (slotDef.y + slotDef.h >= 0.999) sh += bleedPx;
    }

    const radiusPx = slotDef.fullBleed ? 0 : spread.cornerRadiusMm * pxPerMm;
    const effectiveMask = slotInst?.maskShape ?? slotDef.defaultMask ?? 'rect';
    const photo = slotInst?.photoId ? photoMap.get(slotInst.photoId) : undefined;

    if (photo && slotInst) {
      try {
        const img = await loadImage(photo.src);
        ctx.save();
        traceSlotMaskPath(ctx, sx, sy, sw, sh, radiusPx, effectiveMask);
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

        if (!slotDef.fullBleed && spread.borderWidthMm > 0) {
          ctx.save();
          traceSlotMaskPath(ctx, sx, sy, sw, sh, radiusPx, effectiveMask);
          ctx.strokeStyle = spread.borderColor;
          ctx.lineWidth = spread.borderWidthMm * pxPerMm;
          ctx.stroke();
          ctx.restore();
        }
      } catch {
        ctx.fillStyle = '#E5E7EB';
        ctx.fillRect(sx, sy, sw, sh);
      }
    }
  }

  // Draw Decorative Vector Layers
  for (const decor of spread.decorLayers ?? []) {
    drawDecorOrnament(ctx, decor, trimOriginX, trimOriginY, trimWpx, trimHpx);
  }

  // Draw Typography / Typo Lockups
  for (const layer of spread.textLayers) {
    ctx.save();
    const tx = trimOriginX + (layer.x / 100) * trimWpx;
    const ty = trimOriginY + (layer.y / 100) * trimHpx;
    ctx.translate(tx, ty);
    ctx.rotate(((layer.rotation ?? 0) * Math.PI) / 180);
    ctx.globalAlpha = layer.opacity ?? 1;
    ctx.fillStyle = layer.color;
    ctx.strokeStyle = layer.color;
    ctx.textBaseline = 'middle';

    const fontSizePx = (layer.fontSizePct / 100) * trimHpx;
    const fontFace =
      layer.fontFamily === 'script'
        ? '"Dancing Script", cursive'
        : layer.fontFamily === 'serif'
          ? '"Cormorant Garamond", Georgia, serif'
          : '"Plus Jakarta Sans", sans-serif';
    const fontStyle = layer.italic ? 'italic' : 'normal';

    const hasSub = Boolean(layer.subText);
    const hasDiv = Boolean(layer.dividerStyle && layer.dividerStyle !== 'none');
    const mainY = hasSub ? -fontSizePx * 0.32 : 0;

    ctx.font = `${fontStyle} ${layer.weight} ${fontSizePx}px ${fontFace}`;
    const trackingPx = (layer.letterSpacing / 100) * fontSizePx;
    drawSpacedText(ctx, layer.text, 0, mainY, layer.align, trackingPx);

    if (hasDiv) {
      const divY = mainY + fontSizePx * 0.68;
      const lineLen = Math.max(fontSizePx * 0.9, trimWpx * 0.03);
      ctx.save();
      ctx.globalAlpha = (layer.opacity ?? 1) * 0.72;
      ctx.lineWidth = Math.max(1, fontSizePx * 0.03);

      let divCx = 0;
      if (layer.align === 'left') divCx = lineLen;
      if (layer.align === 'right') divCx = -lineLen;

      if (layer.dividerStyle === 'diamond') {
        const dSize = fontSizePx * 0.14;
        ctx.beginPath();
        ctx.moveTo(divCx - lineLen, divY);
        ctx.lineTo(divCx - dSize * 1.8, divY);
        ctx.moveTo(divCx + dSize * 1.8, divY);
        ctx.lineTo(divCx + lineLen, divY);
        ctx.stroke();

        ctx.translate(divCx, divY);
        ctx.rotate(Math.PI / 4);
        ctx.strokeRect(-dSize / 2, -dSize / 2, dSize, dSize);
      } else {
        ctx.beginPath();
        ctx.moveTo(divCx - lineLen, divY);
        ctx.lineTo(divCx + lineLen, divY);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (hasSub && layer.subText) {
      const subFontSizePx = fontSizePx * 0.34;
      const subFace =
        layer.subFontFamily === 'serif'
          ? '"Cormorant Garamond", Georgia, serif'
          : '"Plus Jakarta Sans", sans-serif';
      const subY = mainY + fontSizePx * (hasDiv ? 1.15 : 0.85);
      ctx.font = `400 ${subFontSizePx}px ${subFace}`;
      ctx.globalAlpha = (layer.opacity ?? 1) * 0.84;
      drawSpacedText(ctx, layer.subText, 0, subY, layer.align, subFontSizePx * 0.22);
    }

    ctx.restore();
  }

  ctx.restore(); // End bleed clip

  // Prepress Crop & Center Spine Marks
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
      ctx.beginPath();
      ctx.moveTo(c.x + c.dx * (bleedMm * pxPerMm + markOffset), c.y);
      ctx.lineTo(c.x + c.dx * (bleedMm * pxPerMm + markOffset + markLen), c.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(c.x, c.y + c.dy * (bleedMm * pxPerMm + markOffset));
      ctx.lineTo(c.x, c.y + c.dy * (bleedMm * pxPerMm + markOffset + markLen));
      ctx.stroke();
    }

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

export async function exportAlbumToPdf(
  project: AlbumProject,
  photos: AlbumPhoto[],
  options: ExportOptions,
  onProgress?: (current: number, total: number, label: string) => void
): Promise<void> {
  const { sizeSpec, spreads } = project;
  const isDemo = options.format === 'pdf-client-demo';
  const splitSinglePages = options.format === 'pdf-single';

  const effDpi = isDemo ? 150 : options.targetDpi;
  const effBleed = isDemo ? false : options.includeBleed;
  const effCrop = isDemo ? false : options.includeCropMarks && !splitSinglePages;
  const effSpine = isDemo ? false : options.includeSpineMarks && !splitSinglePages;
  const effQuality = isDemo ? 0.88 : options.jpegQuality;

  const bleedMm = effBleed ? sizeSpec.bleedMm : 0;
  const markPaddingMm = effCrop ? 8 : 0;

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
    onProgress?.(i + 1, totalSteps, `Đang kết xuất ${spread.title} (${effDpi} DPI)...`);

    const { canvas } = await renderSpreadToCanvas(spread, photos, sizeSpec, {
      targetDpi: effDpi,
      includeBleed: effBleed,
      includeCropMarks: effCrop,
      includeSpineMarks: effSpine,
      customTemplates: project.customTemplates,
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

        const dataUrl = subCanvas.toDataURL('image/jpeg', effQuality);
        if (!isFirstPdfPage) {
          pdf.addPage([pageWmm, pageHmm], orientation);
        }
        isFirstPdfPage = false;
        pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWmm, pageHmm, undefined, 'FAST');
      }
    } else {
      const dataUrl = canvas.toDataURL('image/jpeg', effQuality);
      if (!isFirstPdfPage) {
        pdf.addPage([pageWmm, pageHmm], orientation);
      }
      isFirstPdfPage = false;
      pdf.addImage(dataUrl, 'JPEG', 0, 0, pageWmm, pageHmm, undefined, 'FAST');
    }

    await new Promise((r) => setTimeout(r, 25));
  }

  const safeName = (options.fileName || project.name || 'Lumina_Album')
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '_');
  const suffix = isDemo ? 'Demo_DuyetKhach' : `${effDpi}DPI`;
  pdf.save(`${safeName}_${suffix}.pdf`);
}

export async function exportSpreadToImage(
  spread: AlbumSpread,
  photos: AlbumPhoto[],
  sizeSpec: AlbumSizeSpec,
  options: ExportOptions,
  customTemplates: LayoutTemplate[] = []
): Promise<void> {
  const { canvas } = await renderSpreadToCanvas(spread, photos, sizeSpec, {
    targetDpi: options.targetDpi,
    includeBleed: options.includeBleed,
    includeCropMarks: options.includeCropMarks,
    includeSpineMarks: options.includeSpineMarks,
    customTemplates,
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
