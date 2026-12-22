/**
 * Hakimi Christmas Polaroid Card Renderer & Offline Sticker Loader.
 * Renders 1024x1244 cozy vintage-ivory Polaroids featuring official
 * transparent Hakimi stickers against rich, deep winter-night & festive
 * studio backdrops with warm golden bokeh, stars, and translucent washi tape.
 */

export const POLAROID_WIDTH = 1024;
export const POLAROID_HEIGHT = 1244;

const CARD_SPECS = [
  {
    id: 'gift-box',
    stickerId: '01',
    title: 'GIFT BOX HAKIMI',
    caption: '拆箱啦！圣诞猫猫报到',
    sub: 'DEC 24 · 2026',
    bgTop: '#1f0b18',
    bgBottom: '#42152e',
    glowColor: 'rgba(255, 212, 154, 0.46)',
    bokehColor: '#ffd98e',
    snowHillTop: 'rgba(248, 224, 218, 0.22)',
    snowHillBot: 'rgba(222, 186, 182, 0.32)',
    starColor: '#ffe59c',
    washiColor: 'rgba(206, 86, 108, 0.85)',
    washiPattern: 'dots',
    washiAngle: -6,
    tiltDeg: -3.2,
  },
  {
    id: 'star-trophy',
    stickerId: '02',
    title: 'STAR AWARD',
    caption: '今年的满分星星送给你',
    sub: 'DEC 25 · 2026',
    bgTop: '#0b2220',
    bgBottom: '#16453c',
    glowColor: 'rgba(255, 224, 142, 0.46)',
    bokehColor: '#ffde88',
    snowHillTop: 'rgba(216, 240, 232, 0.22)',
    snowHillBot: 'rgba(176, 214, 204, 0.32)',
    starColor: '#ffe7a2',
    washiColor: 'rgba(214, 158, 72, 0.86)',
    washiPattern: 'stripes',
    washiAngle: 5,
    tiltDeg: 2.8,
  },
  {
    id: 'cozy-blanket',
    stickerId: '03',
    title: 'COZY WINTER NAP',
    caption: '降温啦，钻进暖暖小被窝',
    sub: 'WINTER TALE',
    bgTop: '#0a1630',
    bgBottom: '#16305c',
    glowColor: 'rgba(196, 226, 255, 0.44)',
    bokehColor: '#ffe0a4',
    snowHillTop: 'rgba(212, 232, 252, 0.22)',
    snowHillBot: 'rgba(174, 204, 236, 0.32)',
    starColor: '#ffe7ac',
    washiColor: 'rgba(84, 158, 178, 0.84)',
    washiPattern: 'dots',
    washiAngle: -5.5,
    tiltDeg: -2.4,
  },
  {
    id: 'golden-luck',
    stickerId: '04',
    title: 'GOLDEN LUCK',
    caption: '本喵抱住全年黄金好运',
    sub: 'MEOW · XMAS',
    bgTop: '#241236',
    bgBottom: '#45215e',
    glowColor: 'rgba(255, 216, 132, 0.40)',
    bokehColor: '#ffda84',
    snowHillTop: 'rgba(238, 218, 248, 0.22)',
    snowHillBot: 'rgba(204, 178, 226, 0.32)',
    starColor: '#ffe296',
    washiColor: 'rgba(154, 108, 196, 0.78)',
    washiPattern: 'stripes',
    washiAngle: -6.5,
    tiltDeg: 3.4,
  },
  {
    id: 'holiday-cheers',
    stickerId: '05',
    title: 'HOLIDAY CHEERS',
    caption: '干杯！敬平安与小确幸',
    sub: 'NOEL · 2026',
    bgTop: '#2b1714',
    bgBottom: '#4f281f',
    glowColor: 'rgba(255, 204, 134, 0.38)',
    bokehColor: '#ffcf80',
    snowHillTop: 'rgba(246, 226, 204, 0.22)',
    snowHillBot: 'rgba(214, 184, 158, 0.32)',
    starColor: '#ffe099',
    washiColor: 'rgba(196, 114, 92, 0.78)',
    washiPattern: 'dots',
    washiAngle: 4.5,
    tiltDeg: -3.6,
  },
  {
    id: 'magic-storybook',
    stickerId: '06',
    title: 'WINTER STORYBOOK',
    caption: '翻开冬夜里的童话星光',
    sub: 'SILENT NIGHT',
    bgTop: '#181533',
    bgBottom: '#2c2157',
    glowColor: 'rgba(220, 194, 255, 0.36)',
    bokehColor: '#ffd994',
    snowHillTop: 'rgba(224, 222, 252, 0.22)',
    snowHillBot: 'rgba(186, 186, 230, 0.32)',
    starColor: '#ffe3a2',
    washiColor: 'rgba(198, 112, 146, 0.78)',
    washiPattern: 'stripes',
    washiAngle: -6,
    tiltDeg: 2.1,
  },
  {
    id: 'surprise-egg',
    stickerId: '07',
    title: 'SURPRISE GIFT',
    caption: '猜猜圣诞盲盒藏着什么',
    sub: 'MERRY WISH',
    bgTop: '#1d1438',
    bgBottom: '#3c2466',
    glowColor: 'rgba(255, 204, 232, 0.34)',
    bokehColor: '#ffe0a2',
    snowHillTop: 'rgba(234, 220, 250, 0.22)',
    snowHillBot: 'rgba(196, 180, 228, 0.32)',
    starColor: '#ffe4a8',
    washiColor: 'rgba(98, 144, 196, 0.78)',
    washiPattern: 'dots',
    washiAngle: 5.5,
    tiltDeg: -1.9,
  },
  {
    id: 'lucky-wink',
    stickerId: '08',
    title: 'LUCKY WINK',
    caption: '就决定是你啦，好运加满',
    sub: 'STARDUST',
    bgTop: '#102636',
    bgBottom: '#1c465c',
    glowColor: 'rgba(190, 232, 255, 0.34)',
    bokehColor: '#ffda8e',
    snowHillTop: 'rgba(210, 238, 248, 0.22)',
    snowHillBot: 'rgba(170, 212, 228, 0.32)',
    starColor: '#ffe3a0',
    washiColor: 'rgba(84, 158, 134, 0.78)',
    washiPattern: 'stripes',
    washiAngle: -5,
    tiltDeg: 3.1,
  },
  {
    id: 'crafting-joy',
    stickerId: '09',
    title: 'CRAFTING JOY',
    caption: '亲手拼出闪闪发光的新年',
    sub: 'WISH · 2027',
    bgTop: '#2c191a',
    bgBottom: '#532c2d',
    glowColor: 'rgba(255, 214, 152, 0.36)',
    bokehColor: '#ffd98a',
    snowHillTop: 'rgba(246, 228, 218, 0.22)',
    snowHillBot: 'rgba(216, 190, 178, 0.32)',
    starColor: '#ffe29c',
    washiColor: 'rgba(200, 118, 138, 0.78)',
    washiPattern: 'dots',
    washiAngle: -6,
    tiltDeg: -2.9,
  },
  {
    id: 'wish-list',
    stickerId: '10',
    title: 'SMART WISHLIST',
    caption: '推推眼镜，愿望全安排上',
    sub: 'HAPPY HOLIDAYS',
    bgTop: '#122b24',
    bgBottom: '#214d40',
    glowColor: 'rgba(255, 222, 156, 0.34)',
    bokehColor: '#ffd988',
    snowHillTop: 'rgba(218, 240, 230, 0.22)',
    snowHillBot: 'rgba(178, 212, 198, 0.32)',
    starColor: '#ffe198',
    washiColor: 'rgba(196, 154, 82, 0.80)',
    washiPattern: 'stripes',
    washiAngle: 5,
    tiltDeg: 2.5,
  },
  {
    id: 'winter-find',
    stickerId: '11',
    title: 'SWEET DISCOVERY',
    caption: '放大镜发现一枚可爱人类',
    sub: 'STAY WARM',
    bgTop: '#2c1428',
    bgBottom: '#542347',
    glowColor: 'rgba(255, 210, 182, 0.36)',
    bokehColor: '#ffd894',
    snowHillTop: 'rgba(244, 222, 236, 0.22)',
    snowHillBot: 'rgba(212, 184, 206, 0.32)',
    starColor: '#ffe29c',
    washiColor: 'rgba(148, 114, 196, 0.78)',
    washiPattern: 'dots',
    washiAngle: -6.5,
    tiltDeg: -3.5,
  },
  {
    id: 'dear-santa',
    stickerId: '12',
    title: 'DEAR SANTA',
    caption: '偷偷记下你的圣诞心愿',
    sub: 'MERRY XMAS',
    bgTop: '#151e38',
    bgBottom: '#263864',
    glowColor: 'rgba(255, 220, 146, 0.36)',
    bokehColor: '#ffdb8a',
    snowHillTop: 'rgba(218, 232, 252, 0.22)',
    snowHillBot: 'rgba(180, 204, 236, 0.32)',
    starColor: '#ffe39e',
    washiColor: 'rgba(198, 108, 126, 0.78)',
    washiPattern: 'stripes',
    washiAngle: 4.5,
    tiltDeg: 2.2,
  },
];

const imageCache = new Map();
const pendingHydrations = [];

function normalizeStickerKey(idOrPath) {
  const match = String(idOrPath || '01').match(/(\d{2})/);
  return match ? match[1] : '01';
}

/**
 * Resolves a sticker ID ('01'..'12') or relative path to either the
 * base64 data URI embedded in standalone HTML or the lightweight asset path.
 */
export function getStickerUrl(idOrPath) {
  const key = normalizeStickerKey(idOrPath);
  const embedded = globalThis.__HAKIMI_STICKERS__?.[key];
  if (embedded) return embedded;
  return `assets/stickers/${key}.png`;
}

/**
 * Loads and decodes a transparent Hakimi sticker image once, caching the promise.
 * Safe to share across Mode 2 Polaroids and Mode 4 Crystal Snow Globe.
 */
export function loadStickerImage(idOrPath) {
  const key = normalizeStickerKey(idOrPath);
  if (imageCache.has(key)) return imageCache.get(key);

  const promise = new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') await img.decode();
      } catch {
        // Already loaded via onload; safe to draw
      }
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = getStickerUrl(key);
  });

  imageCache.set(key, promise);
  return promise;
}

/**
 * Preloads all 12 Hakimi stickers in parallel.
 */
export function preloadAllStickers() {
  return Promise.all(CARD_SPECS.map((s) => loadStickerImage(s.stickerId)));
}

/**
 * Resolves once every sticker load & Polaroid canvas hydration has completed.
 */
export async function whenPolaroidsReady() {
  await preloadAllStickers();
  if (pendingHydrations.length > 0) {
    await Promise.allSettled(pendingHydrations);
  }
}

function makePolaroidRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawPolaroidStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawCozyStudioBackdrop(ctx, spec, x, y, w, h, idx) {
  const rand = makePolaroidRand(317 + idx * 131);

  // Rich deep winter night / warm festive studio gradient
  const bg = ctx.createLinearGradient(x, y, x + w * 0.2, y + h);
  bg.addColorStop(0, spec.bgTop);
  bg.addColorStop(1, spec.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Subtle warm radial studio backlight behind Hakimi so pastel lilac-pink pops
  const cx = x + w * 0.5;
  const cy = y + h * 0.50;
  const halo = ctx.createRadialGradient(cx, cy, w * 0.06, cx, cy, w * 0.52);
  halo.addColorStop(0, spec.glowColor);
  halo.addColorStop(0.58, 'rgba(255, 224, 178, 0.10)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);

  // Warm golden Christmas fairy bokeh orbs
  for (let i = 0; i < 14; i += 1) {
    const bx = x + 36 + rand() * (w - 72);
    const by = y + 36 + rand() * (h * 0.78);
    const br = 20 + rand() * 54;
    const alpha = 0.08 + rand() * 0.14;
    ctx.save();
    ctx.globalAlpha = alpha;
    const orb = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    orb.addColorStop(0, spec.bokehColor);
    orb.addColorStop(0.65, spec.bokehColor);
    orb.addColorStop(1, 'rgba(255, 214, 138, 0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Crisp twinkling golden four-point stars & gentle winter snow dots
  for (let i = 0; i < 32; i += 1) {
    const sx = x + 30 + rand() * (w - 60);
    const sy = y + 28 + rand() * (h * 0.76);
    const sr = 5 + rand() * 11;
    ctx.save();
    if (i % 3 === 0) {
      ctx.globalAlpha = 0.42 + rand() * 0.36;
      ctx.fillStyle = spec.starColor;
      drawPolaroidStar(ctx, sx, sy, sr, sr * 0.32);
    } else {
      ctx.globalAlpha = 0.32 + rand() * 0.38;
      ctx.fillStyle = '#fff8eb';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.0 + rand() * 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft moonlit dusk snow hills at bottom (low glare, anchors Hakimi naturally)
  ctx.save();
  ctx.fillStyle = spec.snowHillTop;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h);
  ctx.lineTo(x - 10, y + h * 0.82);
  ctx.quadraticCurveTo(x + w * 0.32, y + h * 0.73, x + w * 0.68, y + h * 0.81);
  ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.85, x + w + 10, y + h * 0.79);
  ctx.lineTo(x + w + 10, y + h + 10);
  ctx.closePath();
  ctx.fill();

  const frontSnow = ctx.createLinearGradient(0, y + h * 0.79, 0, y + h);
  frontSnow.addColorStop(0, spec.snowHillTop);
  frontSnow.addColorStop(1, spec.snowHillBot);
  ctx.fillStyle = frontSnow;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h + 10);
  ctx.lineTo(x - 10, y + h * 0.87);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.77, x + w + 10, y + h * 0.87);
  ctx.lineTo(x + w + 10, y + h + 10);
  ctx.closePath();
  ctx.fill();

  // Gentle studio edge vignette for rich photographic depth
  const vig = ctx.createRadialGradient(cx, cy, w * 0.36, cx, cy, w * 0.74);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(6, 4, 14, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawWashiTape(ctx, width, spec) {
  const tapeW = 248;
  const tapeH = 52;
  const cx = width * 0.5;
  const cy = 44;
  const rad = ((spec.washiAngle ?? -6) * Math.PI) / 180;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rad);

  // Subtle paper lift shadow under tape
  ctx.shadowColor = 'rgba(42, 26, 20, 0.22)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  // Torn-edge translucent washi tape path
  const left = -tapeW / 2;
  const right = tapeW / 2;
  const top = -tapeH / 2;
  const bot = tapeH / 2;
  ctx.beginPath();
  ctx.moveTo(left + 6, top);
  ctx.lineTo(right - 4, top);
  ctx.lineTo(right, top + 12);
  ctx.lineTo(right - 5, top + 24);
  ctx.lineTo(right + 1, top + 38);
  ctx.lineTo(right - 6, bot);
  ctx.lineTo(left + 4, bot);
  ctx.lineTo(left - 2, bot - 13);
  ctx.lineTo(left + 5, bot - 26);
  ctx.lineTo(left, top + 12);
  ctx.closePath();
  ctx.fillStyle = spec.washiColor;
  ctx.fill();

  // Clip delicate pattern inside tape
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 248, 236, 0.36)';
  if (spec.washiPattern === 'dots') {
    for (let dx = left + 16; dx < right; dx += 28) {
      ctx.beginPath();
      ctx.arc(dx, -9, 4.2, 0, Math.PI * 2);
      ctx.arc(dx + 14, 11, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(255, 248, 236, 0.32)';
    ctx.lineWidth = 6;
    for (let dx = left - 40; dx < right + 40; dx += 26) {
      ctx.beginPath();
      ctx.moveTo(dx, top - 6);
      ctx.lineTo(dx + 22, bot + 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPolaroidTrackedText(ctx, text, cx, y, trackingPx) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * trackingPx;
  let cursor = cx - totalW / 2;
  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + trackingPx;
  }
  ctx.restore();
}

/**
 * Renders a 1024x1244 Polaroid card canvas.
 * - If `customImage` is passed (user-uploaded photo), cover-crops cleanly inside the photo area.
 * - If `options.stickerImage` is passed, composites the transparent Hakimi sticker over the deep festive studio scene.
 * - Otherwise renders the festive backdrop with a warm sparkle placeholder until async hydration completes.
 */
export function createPolaroidCanvas(spec, idx, customImage = null, options = {}) {
  const width = POLAROID_WIDTH;
  const height = POLAROID_HEIGHT;
  const canvas = options.existingCanvas || document.createElement('canvas');
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  // Crisp warm-ivory Polaroid card paper (#F5EFE2 -> #E6DAC4 — clean iconic contrast against dark emerald pine!)
  const paper = ctx.createLinearGradient(0, 0, width * 0.45, height);
  paper.addColorStop(0, '#f5efe2');
  paper.addColorStop(1, '#e6dac4');
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 26);
  ctx.fill();

  // Subtle paper rim hairline
  ctx.strokeStyle = 'rgba(116, 94, 72, 0.30)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(2, 2, width - 4, height - 4, 24);
  ctx.stroke();

  // Authentic Polaroid proportions: ~6% side/top margin, ~23% bottom chin
  const marginX = 62;
  const marginTop = 64;
  const imgW = width - marginX * 2; // 900
  const imgH = 892; // bottom at y=956 -> chin = 288px (23.1%)

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(marginX, marginTop, imgW, imgH, 12);
  ctx.clip();

  const stickerImg = options.stickerImage || null;
  if (customImage) {
    const iw = customImage.naturalWidth || customImage.width || 1;
    const ih = customImage.naturalHeight || customImage.height || 1;
    const scale = Math.max(imgW / iw, imgH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(customImage, marginX + (imgW - dw) / 2, marginTop + (imgH - dh) / 2, dw, dh);
  } else {
    drawCozyStudioBackdrop(ctx, spec, marginX, marginTop, imgW, imgH, idx);

    if (stickerImg) {
      const iw = stickerImg.naturalWidth || stickerImg.width || 1;
      const ih = stickerImg.naturalHeight || stickerImg.height || 1;
      const maxW = imgW * 0.86;
      const maxH = imgH * 0.86;
      const scale = Math.min(maxW / iw, maxH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = marginX + (imgW - dw) / 2;
      const dy = marginTop + (imgH - dh) * 0.54;

      // Grounding soft dark contact shadow under Hakimi
      ctx.save();
      const contact = ctx.createRadialGradient(
        marginX + imgW * 0.5,
        dy + dh * 0.91,
        dw * 0.05,
        marginX + imgW * 0.5,
        dy + dh * 0.91,
        dw * 0.36,
      );
      contact.addColorStop(0, 'rgba(12, 8, 22, 0.42)');
      contact.addColorStop(1, 'rgba(12, 8, 22, 0)');
      ctx.fillStyle = contact;
      ctx.beginPath();
      ctx.ellipse(marginX + imgW * 0.5, dy + dh * 0.91, dw * 0.36, dh * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp studio shadow + luminous rim separation for pastel Hakimi
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.shadowColor = 'rgba(10, 6, 20, 0.44)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 12;
      ctx.drawImage(stickerImg, dx, dy, dw, dh);
      ctx.restore();
    } else {
      // Gentle twinkling golden star placeholder while PNG decodes
      ctx.save();
      ctx.fillStyle = spec.starColor;
      ctx.globalAlpha = 0.65;
      drawPolaroidStar(ctx, marginX + imgW * 0.5, marginTop + imgH * 0.48, 56, 18);
      ctx.restore();
    }
  }

  // Crisp dark photographic mat hairline inside the photo recess
  ctx.strokeStyle = 'rgba(20, 14, 24, 0.28)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(marginX + 1.5, marginTop + 1.5, imgW - 3, imgH - 3, 11);
  ctx.stroke();
  ctx.restore();

  // Translucent angled washi tape along top border
  drawWashiTape(ctx, width, spec);

  // Rich legible dark-espresso Chinese holiday wish (<= 12 chars)
  ctx.fillStyle = '#2a1f1c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 48px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif';
  ctx.fillText(spec.caption, width / 2, 1076);

  // Uppercase tracked warm-umber English subtitle
  ctx.fillStyle = '#6a574b';
  ctx.font = '600 23px "Georgia", "Times New Roman", serif';
  drawPolaroidTrackedText(ctx, `${spec.title}  ·  ${spec.sub}`.toUpperCase(), width / 2, 1142, 2.4);

  return canvas;
}

/**
 * Asynchronously loads the card's Hakimi sticker and repaints `canvas` in place.
 * Calls `onUpdated(canvas, img)` once ready so Three.js can set `texture.needsUpdate = true`.
 */
export function hydratePolaroidCard(canvas, spec, idx, onUpdated) {
  const job = loadStickerImage(spec.stickerId).then((img) => {
    if (!img) return null;
    createPolaroidCanvas(spec, idx, null, { existingCanvas: canvas, stickerImage: img });
    onUpdated?.(canvas, img);
    return img;
  });
  pendingHydrations.push(job);
  return job;
}

export function getDefaultPolaroidSpecs() {
  return CARD_SPECS.map((s) => ({ ...s }));
}
