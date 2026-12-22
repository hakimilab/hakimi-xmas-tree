/**
 * Hakimi Christmas Polaroid Card Renderer & Offline Sticker Loader.
 * Renders 1024x1244 cozy scrapbook-style Polaroids featuring official
 * transparent Hakimi stickers on pastel winter studio backdrops with
 * translucent washi tape, soft snow hills, and warm bilingual wishes.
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
    bgTop: '#fffaf3',
    bgBottom: '#fbe3ea',
    glowColor: 'rgba(255, 198, 214, 0.55)',
    snowTint: '#fff9fb',
    starColor: '#e7b963',
    washiColor: 'rgba(244, 174, 196, 0.66)',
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
    bgTop: '#fffdf5',
    bgBottom: '#fcede0',
    glowColor: 'rgba(255, 224, 148, 0.52)',
    snowTint: '#fffdf8',
    starColor: '#dfaa46',
    washiColor: 'rgba(237, 200, 122, 0.64)',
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
    bgTop: '#f7fbff',
    bgBottom: '#dceeff',
    glowColor: 'rgba(176, 216, 255, 0.52)',
    snowTint: '#f7fbff',
    starColor: '#d9b56c',
    washiColor: 'rgba(154, 212, 198, 0.65)',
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
    bgTop: '#fef9ff',
    bgBottom: '#f2e0fa',
    glowColor: 'rgba(255, 218, 132, 0.56)',
    snowTint: '#fffafd',
    starColor: '#e2ae48',
    washiColor: 'rgba(199, 168, 240, 0.64)',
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
    bgTop: '#fffbf2',
    bgBottom: '#fce6cc',
    glowColor: 'rgba(255, 204, 138, 0.54)',
    snowTint: '#fffbf5',
    starColor: '#dea650',
    washiColor: 'rgba(242, 168, 162, 0.66)',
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
    bgTop: '#f5fdf9',
    bgBottom: '#daf3e8',
    glowColor: 'rgba(166, 232, 206, 0.50)',
    snowTint: '#f7fefb',
    starColor: '#d7af58',
    washiColor: 'rgba(244, 180, 202, 0.64)',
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
    bgTop: '#fff8fc',
    bgBottom: '#f7dff0',
    glowColor: 'rgba(242, 188, 232, 0.52)',
    snowTint: '#fff9fd',
    starColor: '#dfb466',
    washiColor: 'rgba(168, 206, 245, 0.66)',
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
    bgTop: '#f8f9ff',
    bgBottom: '#e1e5ff',
    glowColor: 'rgba(186, 198, 255, 0.54)',
    snowTint: '#fafbff',
    starColor: '#dfb45c',
    washiColor: 'rgba(154, 218, 194, 0.64)',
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
    bgTop: '#fffdf3',
    bgBottom: '#faecc8',
    glowColor: 'rgba(255, 224, 152, 0.52)',
    snowTint: '#fffdf7',
    starColor: '#dca94c',
    washiColor: 'rgba(242, 178, 196, 0.64)',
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
    bgTop: '#f6fcf9',
    bgBottom: '#dcf0e4',
    glowColor: 'rgba(180, 228, 202, 0.50)',
    snowTint: '#f8fdfb',
    starColor: '#d9ac50',
    washiColor: 'rgba(238, 204, 132, 0.66)',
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
    bgTop: '#fff8f6',
    bgBottom: '#fae2dc',
    glowColor: 'rgba(252, 196, 184, 0.50)',
    snowTint: '#fffaf8',
    starColor: '#ddae58',
    washiColor: 'rgba(196, 174, 238, 0.64)',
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
    bgTop: '#f6fbff',
    bgBottom: '#dbeeff',
    glowColor: 'rgba(255, 224, 150, 0.48)',
    snowTint: '#f8fcff',
    starColor: '#e0af4c',
    washiColor: 'rgba(244, 176, 188, 0.64)',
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

  // Soft pastel cream-to-tint studio wash
  const bg = ctx.createLinearGradient(x, y, x + w * 0.25, y + h);
  bg.addColorStop(0, spec.bgTop);
  bg.addColorStop(1, spec.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Warm radial studio backlight behind Hakimi
  const cx = x + w * 0.5;
  const cy = y + h * 0.48;
  const halo = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.54);
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  halo.addColorStop(0.55, spec.glowColor);
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);

  // Dreamy winter fairy bokeh orbs (very soft, restrained opacity)
  for (let i = 0; i < 12; i += 1) {
    const bx = x + rand() * w;
    const by = y + rand() * h * 0.78;
    const br = 22 + rand() * 52;
    const orb = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    orb.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    orb.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle 8-10% alpha golden four-point stars & gentle snow speckles
  for (let i = 0; i < 24; i += 1) {
    const sx = x + 32 + rand() * (w - 64);
    const sy = y + 32 + rand() * (h * 0.72);
    const sr = 5 + rand() * 11;
    ctx.save();
    if (i % 3 === 0) {
      ctx.globalAlpha = 0.14 + rand() * 0.12;
      ctx.fillStyle = spec.starColor;
      drawPolaroidStar(ctx, sx, sy, sr, sr * 0.34);
    } else {
      ctx.globalAlpha = 0.25 + rand() * 0.28;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5 + rand() * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Soft curved snow hills at bottom so Hakimi sits naturally in the scene
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h);
  ctx.lineTo(x - 10, y + h * 0.80);
  ctx.quadraticCurveTo(x + w * 0.32, y + h * 0.70, x + w * 0.68, y + h * 0.79);
  ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.84, x + w + 10, y + h * 0.76);
  ctx.lineTo(x + w + 10, y + h + 10);
  ctx.closePath();
  ctx.fill();

  const frontSnow = ctx.createLinearGradient(0, y + h * 0.76, 0, y + h);
  frontSnow.addColorStop(0, spec.snowTint);
  frontSnow.addColorStop(1, 'rgba(255, 255, 255, 0.96)');
  ctx.fillStyle = frontSnow;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h + 10);
  ctx.lineTo(x - 10, y + h * 0.86);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.74, x + w + 10, y + h * 0.86);
  ctx.lineTo(x + w + 10, y + h + 10);
  ctx.closePath();
  ctx.fill();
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
  ctx.shadowColor = 'rgba(84, 58, 46, 0.14)';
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
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  if (spec.washiPattern === 'dots') {
    for (let dx = left + 16; dx < right; dx += 28) {
      ctx.beginPath();
      ctx.arc(dx, -9, 4.2, 0, Math.PI * 2);
      ctx.arc(dx + 14, 11, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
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
 * - If `options.stickerImage` is passed, composites the transparent Hakimi sticker over the cozy studio scene.
 * - Otherwise renders the cozy studio backdrop with a warm sparkle placeholder until async hydration completes.
 */
export function createPolaroidCanvas(spec, idx, customImage = null, options = {}) {
  const width = POLAROID_WIDTH;
  const height = POLAROID_HEIGHT;
  const canvas = options.existingCanvas || document.createElement('canvas');
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  // Authentic warm-white Polaroid card paper (#FBF7F0)
  const paper = ctx.createLinearGradient(0, 0, width * 0.4, height);
  paper.addColorStop(0, '#fbf7f0');
  paper.addColorStop(1, '#f4ede1');
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 26);
  ctx.fill();

  // Ultra-subtle outer paper edge hairline (NO thick gold frame!)
  ctx.strokeStyle = 'rgba(162, 140, 118, 0.22)';
  ctx.lineWidth = 2;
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
      const maxW = imgW * 0.79;
      const maxH = imgH * 0.79;
      const scale = Math.min(maxW / iw, maxH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = marginX + (imgW - dw) / 2;
      const dy = marginTop + (imgH - dh) * 0.56;

      // Grounding soft snow contact shadow under Hakimi
      ctx.save();
      const contact = ctx.createRadialGradient(
        marginX + imgW * 0.5,
        dy + dh * 0.91,
        dw * 0.05,
        marginX + imgW * 0.5,
        dy + dh * 0.91,
        dw * 0.36,
      );
      contact.addColorStop(0, 'rgba(92, 54, 72, 0.16)');
      contact.addColorStop(1, 'rgba(92, 54, 72, 0)');
      ctx.fillStyle = contact;
      ctx.beginPath();
      ctx.ellipse(marginX + imgW * 0.5, dy + dh * 0.91, dw * 0.36, dh * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Soft warm studio drop shadow + razor-sharp sticker composite
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.shadowColor = 'rgba(80, 40, 60, 0.20)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 11;
      ctx.drawImage(stickerImg, dx, dy, dw, dh);
      ctx.restore();
    } else {
      // Gentle twinkling golden star placeholder while PNG decodes
      ctx.save();
      ctx.fillStyle = spec.starColor;
      ctx.globalAlpha = 0.45;
      drawPolaroidStar(ctx, marginX + imgW * 0.5, marginTop + imgH * 0.48, 56, 18);
      ctx.restore();
    }
  }

  // Delicate photographic recess inner edge
  ctx.strokeStyle = 'rgba(88, 66, 52, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(marginX + 1.5, marginTop + 1.5, imgW - 3, imgH - 3, 11);
  ctx.stroke();
  ctx.restore();

  // Translucent angled washi tape along top border
  drawWashiTape(ctx, width, spec);

  // Warm charcoal Chinese holiday wish (<= 12 chars)
  ctx.fillStyle = '#3a2e2a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 48px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Segoe UI", sans-serif';
  ctx.fillText(spec.caption, width / 2, 1076);

  // Uppercase tracked warm-taupe English subtitle
  ctx.fillStyle = '#8b796e';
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
