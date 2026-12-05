import {
  AlbumConceptStyle,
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

function ratioMismatch(photo: AlbumPhoto, slotAspect: number): number {
  const photoAspect = photo.width / Math.max(1, photo.height);
  return Math.abs(Math.log(photoAspect / Math.max(0.1, slotAspect)));
}

function assignPhotosToTemplate(
  photos: AlbumPhoto[],
  template: LayoutTemplate,
  spreadAspect: number
): { score: number; slots: Record<string, SlotInstance> } {
  const slotDefs = template.slots;
  const remainingPhotos = [...photos];
  const slots: Record<string, SlotInstance> = {};
  let totalScore = 0;

  const orderedSlotIndices = slotDefs
    .map((s, idx) => {
      const physicalAspect = (s.w * spreadAspect) / Math.max(0.01, s.h);
      return { idx, s, physicalAspect, extremity: Math.abs(Math.log(physicalAspect)) };
    })
    .sort((a, b) => b.extremity - a.extremity);

  for (const item of orderedSlotIndices) {
    if (remainingPhotos.length === 0) {
      slots[item.s.id] = createEmptySlot(item.s.id, null, item.s.defaultMask);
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
    slots[item.s.id] = createEmptySlot(item.s.id, chosen.id, item.s.defaultMask);
    totalScore += bestCost;
  }

  return { score: totalScore / Math.max(1, photos.length), slots };
}

function pickBestTemplateForGroup(
  photos: AlbumPhoto[],
  spreadAspect: number,
  concept: AlbumConceptStyle,
  lastTemplateId: string | null
): { template: LayoutTemplate; slots: Record<string, SlotInstance> } {
  const count = Math.min(6, Math.max(1, photos.length));
  const candidates = getSpreadTemplatesByCount(count);

  let bestTemplate = candidates[0] ?? LAYOUT_TEMPLATES[4];
  let bestSlots: Record<string, SlotInstance> = {};
  let bestScore = Infinity;

  for (const tpl of candidates) {
    const { score, slots } = assignPhotosToTemplate(photos, tpl, spreadAspect);
    const repeatPenalty = tpl.id === lastTemplateId ? 0.35 : 0;
    const conceptBonus = tpl.category === concept ? -0.22 : 0;
    const total = score + repeatPenalty + conceptBonus;
    if (total < bestScore) {
      bestScore = total;
      bestTemplate = tpl;
      bestSlots = slots;
    }
  }

  return { template: bestTemplate, slots: bestSlots };
}

/**
 * Tizino-style Smart Auto-Design Album engine:
 * Matches photo orientations + wedding concept style + cover & optional typo accents.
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

  const isDarkBg =
    options.backgroundTextureId === 'studio-matte-dark' ||
    options.backgroundColor === '#1C1D21' ||
    options.backgroundColor === '#0E0F12' ||
    options.backgroundColor === '#1A232E';

  const defaultTextColor = isDarkBg ? '#F4F5F7' : '#2B2825';

  // 1. Auto Cover Spread tailored to selected Concept
  if (options.includeCover && queue.length > 0) {
    const landscapeIdx = queue.findIndex((p) => p.orientation === 'landscape');
    const portraitIdx = queue.findIndex((p) => p.orientation === 'portrait');
    const coverPhoto =
      options.concept === 'fashion' && landscapeIdx >= 0
        ? queue[landscapeIdx]
        : portraitIdx >= 0
          ? queue[portraitIdx]
          : queue[0];

    const coverTemplateId =
      options.concept === 'korean'
        ? 'cover-arch-korean'
        : options.concept === 'fashion' && coverPhoto.orientation === 'landscape'
          ? 'cover-full-bleed'
          : options.concept === 'classic'
            ? 'cover-framed-classic'
            : 'cover-split-right';

    const useFullBleedCover = coverTemplateId === 'cover-full-bleed';
    const coverMask = coverTemplateId === 'cover-arch-korean' ? 'arch' : 'rect';

    spreads.push({
      id: `spread-auto-cover-${Date.now()}`,
      title: 'Bìa Album',
      isCover: true,
      templateId: coverTemplateId,
      backgroundColor: options.backgroundColor,
      backgroundTextureId: options.backgroundTextureId,
      marginMm: options.marginMm,
      gapMm: options.gapMm,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: isDarkBg ? '#2B2F38' : '#E5E2DC',
      slots: {
        s1: createEmptySlot('s1', coverPhoto.id, coverMask),
      },
      textLayers: [
        {
          id: `txt-auto-title-${Date.now()}`,
          text: options.coverTitle || 'Trăm Năm Hạnh Phúc',
          subText: options.coverSubtitle || 'KỶ NIỆM NGÀY CHUNG ĐÔI · 2026',
          x: useFullBleedCover ? 50 : 27,
          y: useFullBleedCover ? 82 : 50,
          fontFamily: options.concept === 'korean' ? 'script' : 'serif',
          subFontFamily: 'sans',
          fontSizePct: options.concept === 'korean' ? 6.4 : 5.4,
          color: useFullBleedCover ? '#FFFFFF' : defaultTextColor,
          align: 'center',
          letterSpacing: options.concept === 'korean' ? 3 : 16,
          weight: 400,
          italic: false,
          opacity: 1,
          rotation: 0,
          dividerStyle: options.concept === 'fashion' ? 'diamond' : 'line',
        },
      ],
      decorLayers:
        options.concept === 'korean'
          ? [
              {
                id: `dec-auto-cover-${Date.now()}`,
                type: 'botanical-sprig',
                x: 27,
                y: 28,
                widthPct: 12,
                heightPct: 10,
                color: isDarkBg ? '#C2A676' : '#9B9483',
                opacity: 0.72,
                rotation: 0,
              },
            ]
          : [],
    });
  }

  // 2. Interior Spreads chunking by density & concept
  const pattern =
    options.density === 'minimal'
      ? [1, 2, 1, 2, 2]
      : options.density === 'balanced'
        ? [1, 2, 3, 2, 4, 3]
        : [3, 4, 5, 4, 6, 3];

  let patternIdx = 0;
  let lastTemplateId: string | null = null;
  let spreadCounter = 1;

  const accentPhrases = [
    { main: 'THE WEDDING STORY', sub: 'FOREVER BEGINS TODAY' },
    { main: 'Ngày Chung Đôi', sub: 'NẮM TAY NHAU ĐI QUA NĂM THÁNG' },
    { main: '우리의 이야기', sub: 'OUR LOVE STORY' },
  ];

  while (queue.length > 0) {
    let take = pattern[patternIdx % pattern.length];
    patternIdx++;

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
    const { template, slots } = pickBestTemplateForGroup(
      chunk,
      spreadAspect,
      options.concept,
      lastTemplateId
    );
    lastTemplateId = template.id;

    // Optional concept filter on korean concept
    if (options.concept === 'korean') {
      Object.values(slots).forEach((s) => {
        s.filter = 'korean-clean';
      });
    }

    const pageStart = String((spreadCounter - 1) * 2 + 1).padStart(2, '0');
    const pageEnd = String(spreadCounter * 2).padStart(2, '0');

    const addAccentTypo =
      options.includeAccentTypos &&
      template.slotCount === 1 &&
      spreadCounter <= 3;

    const phrase = accentPhrases[(spreadCounter - 1) % accentPhrases.length];

    spreads.push({
      id: `spread-auto-${Date.now()}-${spreadCounter}`,
      title: `Trang ${pageStart}–${pageEnd}`,
      templateId: template.id,
      backgroundColor: options.backgroundColor,
      backgroundTextureId: options.backgroundTextureId,
      marginMm: options.marginMm,
      gapMm: options.gapMm,
      cornerRadiusMm: 0,
      borderWidthMm: 0,
      borderColor: '#E5E2DC',
      slots,
      textLayers: addAccentTypo
        ? [
            {
              id: `txt-auto-sp-${Date.now()}-${spreadCounter}`,
              text: phrase.main,
              subText: phrase.sub,
              x: template.id === 'spread-1-right-hero' ? 22 : 22,
              y: template.id === 'spread-1-right-hero' ? 50 : 84,
              fontFamily: options.concept === 'korean' ? 'script' : 'serif',
              subFontFamily: 'sans',
              fontSizePct: 4.4,
              color:
                template.id === 'spread-1-panoramic' ? '#FFFFFF' : defaultTextColor,
              align: 'center',
              letterSpacing: options.concept === 'korean' ? 4 : 16,
              weight: 400,
              italic: false,
              opacity: 0.92,
              rotation: 0,
              dividerStyle: 'line',
            },
          ]
        : [],
      decorLayers: [],
    });

    spreadCounter++;
  }

  return spreads;
}

export function cycleSpreadLayout(
  spread: AlbumSpread,
  allPhotos: AlbumPhoto[],
  sizeSpec: AlbumSizeSpec,
  customTemplates: LayoutTemplate[] = []
): AlbumSpread {
  const placedPhotos: AlbumPhoto[] = Object.values(spread.slots)
    .map((s) => allPhotos.find((p) => p.id === s.photoId))
    .filter((p): p is AlbumPhoto => Boolean(p));

  const currentTpl = getTemplateById(spread.templateId, customTemplates);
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

export function applyTemplateToSpread(
  spread: AlbumSpread,
  templateId: string,
  customTemplates: LayoutTemplate[] = []
): AlbumSpread {
  const template = getTemplateById(templateId, customTemplates);
  const existingInstances = Object.values(spread.slots).filter((s) => s.photoId !== null);

  const newSlots: Record<string, SlotInstance> = {};
  template.slots.forEach((slotDef, idx) => {
    const prev = existingInstances[idx];
    if (prev) {
      newSlots[slotDef.id] = {
        ...prev,
        slotId: slotDef.id,
        maskShape: slotDef.defaultMask ?? prev.maskShape ?? 'rect',
      };
    } else {
      newSlots[slotDef.id] = createEmptySlot(slotDef.id, null, slotDef.defaultMask);
    }
  });

  return {
    ...spread,
    templateId: template.id,
    slots: newSlots,
  };
}
