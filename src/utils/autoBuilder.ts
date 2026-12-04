import {
  AlbumPhoto,
  AlbumSizeSpec,
  AlbumSpread,
  AutoBuildOptions,
  LayoutTemplate,
  SlotInstance,
} from '../types/album';
import { createEmptySlot, getTemplateById, LAYOUT_TEMPLATES } from '../data/presets';

function getSpreadTemplatesByCount(count: number): LayoutTemplate[] {
  return LAYOUT_TEMPLATES.filter((t) => !t.isCover && t.slotCount === count);
}

/**
 * Scores how well a photo's aspect ratio matches a slot's physical aspect ratio.
 * Lower score = better match (0 = perfect match).
 */
function ratioMismatch(photo: AlbumPhoto, slotAspect: number): number {
  const photoAspect = photo.width / Math.max(1, photo.height);
  return Math.abs(Math.log(photoAspect / Math.max(0.1, slotAspect)));
}

/**
 * Finds the best assignment of `photos` into `template.slots` minimizing aspect ratio distortion.
 */
function assignPhotosToTemplate(
  photos: AlbumPhoto[],
  template: LayoutTemplate,
  spreadAspect: number
): { score: number; slots: Record<string, SlotInstance> } {
  const slotDefs = template.slots;
  const remainingPhotos = [...photos];
  const slots: Record<string, SlotInstance> = {};
  let totalScore = 0;

  // Sort slots by most extreme aspect ratio first so panoramas/portraits get matched first
  const orderedSlotIndices = slotDefs
    .map((s, idx) => {
      const physicalAspect = (s.w * spreadAspect) / Math.max(0.01, s.h);
      return { idx, s, physicalAspect, extremity: Math.abs(Math.log(physicalAspect)) };
    })
    .sort((a, b) => b.extremity - a.extremity);

  for (const item of orderedSlotIndices) {
    if (remainingPhotos.length === 0) {
      slots[item.s.id] = createEmptySlot(item.s.id, null);
      continue;
    }

    let bestPhotoIdx = 0;
    let bestCost = Infinity;
    for (let i = 0; i < remainingPhotos.length; i++) {
      const cost = ratioMismatch(remainingPhotos[i], item.physicalAspect);
      if (cost < bestCost) {
        bestCost = cost;
        bestPhotoIdx = i;
      }
    }

    const chosen = remainingPhotos.splice(bestPhotoIdx, 1)[0];
    slots[item.s.id] = createEmptySlot(item.s.id, chosen.id);
    totalScore += bestCost;
  }

  return { score: totalScore / Math.max(1, photos.length), slots };
}

/**
 * Picks the highest-scoring layout template for a group of photos, avoiding immediate repetition.
 */
function pickBestTemplateForGroup(
  photos: AlbumPhoto[],
  spreadAspect: number,
  lastTemplateId: string | null
): { template: LayoutTemplate; slots: Record<string, SlotInstance> } {
  const count = Math.min(6, Math.max(1, photos.length));
  const candidates = getSpreadTemplatesByCount(count);

  let bestTemplate = candidates[0] ?? LAYOUT_TEMPLATES[3];
  let bestSlots: Record<string, SlotInstance> = {};
  let bestScore = Infinity;

  for (const tpl of candidates) {
    const { score, slots } = assignPhotosToTemplate(photos, tpl, spreadAspect);
    const repeatPenalty = tpl.id === lastTemplateId ? 0.35 : 0;
    const total = score + repeatPenalty;
    if (total < bestScore) {
      bestScore = total;
      bestTemplate = tpl;
      bestSlots = slots;
    }
  }

  return { template: bestTemplate, slots: bestSlots };
}

/**
 * Automatically builds a full set of professionally designed album spreads from a photo list.
 */
export function autoBuildAlbum(
  allPhotos: AlbumPhoto[],
  usedPhotoIds: Set<string>,
  sizeSpec: AlbumSizeSpec,
  options: AutoBuildOptions
): AlbumSpread[] {
  const pool =
    options.source === 'unused'
      ? allPhotos.filter((p) => !usedPhotoIds.has(p.id))
      : [...allPhotos];

  if (pool.length === 0) return [];

  const spreadAspect = (sizeSpec.pageWidthMm * 2) / sizeSpec.pageHeightMm;
  const spreads: AlbumSpread[] = [];
  const queue = [...pool];

  // 1. Optional Cover Spread
  if (options.includeCover && queue.length > 0) {
    // Prefer a portrait/square photo for cover-split-right or landscape for cover-full-bleed
    const landscapeIdx = queue.findIndex((p) => p.orientation === 'landscape');
    const portraitIdx = queue.findIndex((p) => p.orientation === 'portrait');
    const coverPhoto =
      portraitIdx >= 0
        ? queue[portraitIdx]
        : landscapeIdx >= 0
          ? queue[landscapeIdx]
          : queue[0];

    const isDarkBg =
      options.backgroundColor === '#1C1D21' ||
      options.backgroundColor === '#0E0F12' ||
      options.backgroundColor === '#1A232E';

    const useFullBleedCover = coverPhoto.orientation === 'landscape' && portraitIdx < 0;
    const coverTemplateId = useFullBleedCover ? 'cover-full-bleed' : 'cover-split-right';

    spreads.push({
      id: `spread-auto-cover-${Date.now()}`,
      title: 'Bìa Album',
      isCover: true,
      templateId: coverTemplateId,
      backgroundColor: options.backgroundColor,
      marginMm: options.marginMm,
      gapMm: options.gapMm,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: isDarkBg ? '#2B2F38' : '#E5E2DC',
      slots: {
        s1: createEmptySlot('s1', coverPhoto.id),
      },
      textLayers: [
        {
          id: `txt-auto-title-${Date.now()}`,
          text: options.coverTitle || 'ALBUM KỶ NIỆM',
          x: useFullBleedCover ? 50 : 25,
          y: useFullBleedCover ? 80 : 45,
          fontFamily: 'serif',
          fontSizePct: 5.4,
          color: useFullBleedCover ? '#FFFFFF' : isDarkBg ? '#F4F5F7' : '#1C1D21',
          align: 'center',
          letterSpacing: 16,
          weight: 400,
          italic: false,
        },
        ...(options.coverSubtitle
          ? [
              {
                id: `txt-auto-sub-${Date.now()}`,
                text: options.coverSubtitle,
                x: useFullBleedCover ? 50 : 25,
                y: useFullBleedCover ? 89 : 55,
                fontFamily: 'sans' as const,
                fontSizePct: 2.0,
                color: useFullBleedCover ? '#E8E6E1' : isDarkBg ? '#A1A6B3' : '#6B6760',
                align: 'center' as const,
                letterSpacing: 22,
                weight: 400 as const,
                italic: false,
              },
            ]
          : []),
      ],
    });
  }

  // 2. Determine chunking pattern by selected density
  const pattern =
    options.density === 'minimal'
      ? [1, 2, 1, 2, 2]
      : options.density === 'balanced'
        ? [1, 2, 3, 2, 4, 3]
        : [3, 4, 5, 4, 6, 3];

  let patternIdx = 0;
  let lastTemplateId: string | null = null;
  let spreadCounter = 1;

  while (queue.length > 0) {
    let take = pattern[patternIdx % pattern.length];
    patternIdx++;

    // If next photo is a very wide landscape (panoramic) and density isn't dense, spotlight it solo
    if (
      options.density !== 'dense' &&
      queue[0].width / Math.max(1, queue[0].height) > 1.65 &&
      spreadCounter === 1
    ) {
      take = 1;
    }

    if (take > queue.length) {
      take = queue.length;
    }

    const chunk = queue.splice(0, take);
    const { template, slots } = pickBestTemplateForGroup(chunk, spreadAspect, lastTemplateId);
    lastTemplateId = template.id;

    const pageStart = String((spreadCounter - 1) * 2 + 1).padStart(2, '0');
    const pageEnd = String(spreadCounter * 2).padStart(2, '0');

    spreads.push({
      id: `spread-auto-${Date.now()}-${spreadCounter}`,
      title: `Trang ${pageStart}–${pageEnd}`,
      templateId: template.id,
      backgroundColor: options.backgroundColor,
      marginMm: options.marginMm,
      gapMm: options.gapMm,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: '#E5E2DC',
      slots,
      textLayers: [],
    });

    spreadCounter++;
  }

  return spreads;
}

/**
 * Cycles or smartly switches the active spread to the next layout template matching its current photo count,
 * preserving all placed photos and their custom filters/crops where possible.
 */
export function cycleSpreadLayout(
  spread: AlbumSpread,
  allPhotos: AlbumPhoto[],
  sizeSpec: AlbumSizeSpec
): AlbumSpread {
  const placedPhotos: AlbumPhoto[] = Object.values(spread.slots)
    .map((s) => allPhotos.find((p) => p.id === s.photoId))
    .filter((p): p is AlbumPhoto => Boolean(p));

  const currentTpl = getTemplateById(spread.templateId);
  const targetCount = placedPhotos.length > 0 ? Math.min(6, placedPhotos.length) : currentTpl.slotCount;

  const candidates = spread.isCover
    ? LAYOUT_TEMPLATES.filter((t) => t.isCover)
    : LAYOUT_TEMPLATES.filter((t) => !t.isCover && t.slotCount === targetCount);

  if (candidates.length === 0) return spread;

  const currentIdx = candidates.findIndex((t) => t.id === spread.templateId);
  const nextTemplate = candidates[(currentIdx + 1) % candidates.length];
  const spreadAspect = (sizeSpec.pageWidthMm * 2) / sizeSpec.pageHeightMm;

  const { slots } = assignPhotosToTemplate(placedPhotos, nextTemplate, spreadAspect);

  return {
    ...spread,
    templateId: nextTemplate.id,
    slots,
  };
}

/**
 * Applies a specifically chosen layout template to an existing spread, preserving existing photos.
 */
export function applyTemplateToSpread(
  spread: AlbumSpread,
  templateId: string
): AlbumSpread {
  const template = getTemplateById(templateId);
  const existingInstances = Object.values(spread.slots).filter((s) => s.photoId !== null);

  const newSlots: Record<string, SlotInstance> = {};
  template.slots.forEach((slotDef, idx) => {
    const prev = existingInstances[idx];
    if (prev) {
      newSlots[slotDef.id] = {
        ...prev,
        slotId: slotDef.id,
      };
    } else {
      newSlots[slotDef.id] = createEmptySlot(slotDef.id, null);
    }
  });

  return {
    ...spread,
    templateId: template.id,
    slots: newSlots,
  };
}
