/**
 * Pure Canvas procedural Christmas Polaroid generator.
 * Zero external images, zero copyright risks — 12 illustrated holiday keepsakes
 * (featuring cute cat-ear silhouettes, cozy winter scenes, and bilingual wishes).
 */

const CARD_SPECS = [
  {
    id: 'cat-star',
    title: 'Wish Upon a Star',
    caption: '愿你今夜被星光与温柔接住',
    sub: 'DEC 24 · 2026',
    palette: ['#0c1c36', '#1e3c5c', '#ffd68a', '#ff9ec8'],
    scene: 'catWindow',
  },
  {
    id: 'aurora-pine',
    title: 'Aurora Over Pines',
    caption: '极光落满松林，好事正在发生',
    sub: 'DEC 25 · 2026',
    palette: ['#051520', '#134e4a', '#5ef2b6', '#8ec5ff'],
    scene: 'aurora',
  },
  {
    id: 'warm-cocoa',
    title: 'Warm Cocoa Night',
    caption: '热可可和彩灯都刚刚好',
    sub: 'WINTER TALE',
    palette: ['#24130c', '#5e2c1a', '#f5c07a', '#fff1d6'],
    scene: 'cocoa',
  },
  {
    id: 'cat-moon',
    title: 'Moonlight Hakimi',
    caption: '本喵替你守着一整年的好运',
    sub: 'MEOW · XMAS',
    palette: ['#180b2d', '#44206e', '#ff9ad6', '#ffe8a8'],
    scene: 'moonCat',
  },
  {
    id: 'snow-globe',
    title: 'Crystal Snowglobe',
    caption: '把漫天雪花悄悄藏进玻璃球',
    sub: 'SILENT NIGHT',
    palette: ['#091726', '#1f4966', '#d8f1ff', '#ffd580'],
    scene: 'globe',
  },
  {
    id: 'ribbon-gifts',
    title: 'Wrapped With Love',
    caption: '拆开圣诞礼物：平安、自由、暴富',
    sub: 'HAPPY HOLIDAYS',
    palette: ['#2b0f17', '#6a1f2e', '#f2c873', '#fff2d9'],
    scene: 'gifts',
  },
  {
    id: 'lantern-walk',
    title: 'Lantern Snow Path',
    caption: '雪夜慢走，灯火永远为你亮着',
    sub: 'NOEL · 2026',
    palette: ['#0d1828', '#243a56', '#ffc970', '#ffeed1'],
    scene: 'lantern',
  },
  {
    id: 'cat-scarf',
    title: 'Cozy Scarf Cat',
    caption: '降温啦，记得系好小围巾',
    sub: 'STAY WARM',
    palette: ['#20142a', '#4f2f5c', '#ff96c0', '#ffe29c'],
    scene: 'catScarf',
  },
  {
    id: 'starry-bells',
    title: 'Jingle In The Sky',
    caption: '听，远处的雪橇铃声响起来了',
    sub: 'JINGLE BELLS',
    palette: ['#0a1829', '#1e424e', '#f7d17e', '#b2f0e8'],
    scene: 'bells',
  },
  {
    id: 'candle-glow',
    title: 'Candlelit Wish',
    caption: '许下明年一定会闪闪发光的愿望',
    sub: 'WISH · 2027',
    palette: ['#1d0e0a', '#4f2518', '#ffbb66', '#fff2cc'],
    scene: 'candle',
  },
  {
    id: 'shooting-star',
    title: 'Comet Over Town',
    caption: '这一刻的愿望，流星一定收到',
    sub: 'STARDUST',
    palette: ['#080b20', '#2a1f5c', '#b794ff', '#ffe294'],
    scene: 'comet',
  },
  {
    id: 'mini-tree',
    title: 'Tiny Pine Magic',
    caption: '愿每一天都像圣诞夜一样闪亮',
    sub: 'MERRY XMAS',
    palette: ['#061b18', '#145343', '#ffd27a', '#ff8ab8'],
    scene: 'miniTree',
  },
];

function drawCuteCatSilhouette(ctx, cx, cy, scale, fill, earInner, hasScarf = false, scarfColor = '#ff7ab8') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft body mound
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(0, 44, 50, 42, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(50, 65);
  ctx.lineTo(-50, 65);
  ctx.closePath();
  ctx.fill();

  // Tail curl
  ctx.strokeStyle = fill;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(42, 54);
  ctx.bezierCurveTo(78, 52, 82, 16, 62, 6);
  ctx.stroke();

  // Round head
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  // Cat ears
  const drawEar = (sign) => {
    ctx.beginPath();
    ctx.moveTo(sign * 10, -28);
    ctx.quadraticCurveTo(sign * 28, -68, sign * 38, -56);
    ctx.quadraticCurveTo(sign * 40, -34, sign * 32, -16);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(sign * 15, -28);
    ctx.quadraticCurveTo(sign * 28, -55, sign * 33, -48);
    ctx.quadraticCurveTo(sign * 34, -34, sign * 28, -21);
    ctx.closePath();
    ctx.fillStyle = earInner;
    ctx.fill();
  };
  drawEar(-1);
  drawEar(1);

  if (hasScarf) {
    ctx.fillStyle = scarfColor;
    ctx.beginPath();
    ctx.roundRect(-30, 26, 60, 15, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(10, 34, 15, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#fff3d8';
    ctx.fillRect(10, 56, 15, 4);
    ctx.fillRect(10, 62, 15, 3);
  }

  // Soft glowing eyes
  ctx.fillStyle = '#fff7e8';
  ctx.beginPath();
  ctx.ellipse(-13, 0, 4.5, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(13, 0, 4.5, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawStars(ctx, w, h, seed, count = 46, color = '#fff7de') {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < count; i += 1) {
    const x = rand() * w;
    const y = rand() * h * 0.72;
    const r = 0.9 + rand() * 2.4;
    ctx.save();
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (rand() > 0.82) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - r * 3.2, y);
      ctx.lineTo(x + r * 3.2, y);
      ctx.moveTo(x, y - r * 3.2);
      ctx.lineTo(x, y + r * 3.2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPine(ctx, cx, by, height, width, color) {
  ctx.fillStyle = color;
  for (let t = 0; t < 4; t += 1) {
    const f = t / 4;
    const topY = by - height * (1 - f * 0.52);
    const botY = by - height * (0.62 - f * 0.22) + (t === 3 ? height * 0.14 : 0);
    const halfW = width * (0.28 + f * 0.28);
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx - halfW, botY);
    ctx.lineTo(cx + halfW, botY);
    ctx.closePath();
    ctx.fill();
  }
}

function drawIllustration(ctx, spec, x, y, w, h, idx) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.clip();

  const [c0, c1, c2, c3] = spec.palette;
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, c0);
  sky.addColorStop(0.68, c1);
  sky.addColorStop(1, c0);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Ambient soft glow
  const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.42, 10, x + w * 0.5, y + h * 0.42, w * 0.65);
  glow.addColorStop(0, `${c2}55`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  drawStars(ctx, x + w, y + h, 101 + idx * 79, 52, '#fff8e8');

  const cx = x + w * 0.5;
  const by = y + h;

  switch (spec.scene) {
    case 'catWindow': {
      // Glowing full moon
      const mg = ctx.createRadialGradient(cx + 95, y + 110, 6, cx + 95, y + 110, 74);
      mg.addColorStop(0, '#fff9e6');
      mg.addColorStop(0.55, `${c2}cc`);
      mg.addColorStop(1, 'transparent');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(cx + 95, y + 110, 74, 0, Math.PI * 2);
      ctx.fill();
      drawPine(ctx, cx - 105, by - 58, 220, 120, '#091827');
      drawPine(ctx, cx + 118, by - 58, 175, 95, '#0b1d2e');
      // Snow sill
      ctx.fillStyle = '#e7f1ff';
      ctx.fillRect(x, by - 64, w, 64);
      drawCuteCatSilhouette(ctx, cx, by - 122, 1.32, '#161124', c3, true, '#ff8cb8');
      // Mini window panes
      ctx.strokeStyle = 'rgba(255,230,190,0.28)';
      ctx.lineWidth = 8;
      ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx, by - 64);
      ctx.stroke();
      break;
    }
    case 'aurora': {
      for (let i = 0; i < 3; i += 1) {
        const ag = ctx.createLinearGradient(x, y + 60 + i * 38, x + w, y + 210 + i * 25);
        ag.addColorStop(0, 'transparent');
        ag.addColorStop(0.35, `${i % 2 ? c3 : c2}aa`);
        ag.addColorStop(0.7, `${i % 2 ? c2 : c3}66`);
        ag.addColorStop(1, 'transparent');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(x - 20, y + 130 + i * 32);
        ctx.bezierCurveTo(x + w * 0.3, y + 40 + i * 36, x + w * 0.65, y + 210 + i * 20, x + w + 20, y + 110 + i * 24);
        ctx.lineTo(x + w + 20, y + 265 + i * 18);
        ctx.bezierCurveTo(x + w * 0.62, y + 320, x + w * 0.32, y + 160, x - 20, y + 245);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#071b1c';
      ctx.beginPath();
      ctx.ellipse(cx, by - 36, w * 0.65, 90, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 5; i += 1) {
        drawPine(ctx, x + 55 + i * 95, by - 12, 130 + (i % 2) * 58, 72, '#030d10');
      }
      break;
    }
    case 'cocoa': {
      // Bokeh fairy lights
      for (let i = 0; i < 14; i += 1) {
        const bx = x + 36 + ((i * 73) % (w - 72));
        const by2 = y + 48 + ((i * 47) % 190);
        const br = 12 + (i % 4) * 8;
        ctx.fillStyle = i % 2 ? `${c2}55` : `${c3}40`;
        ctx.beginPath();
        ctx.arc(bx, by2, br, 0, Math.PI * 2);
        ctx.fill();
      }
      // Steam curls
      ctx.strokeStyle = 'rgba(255, 244, 224, 0.45)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 38, by - 220);
        ctx.bezierCurveTo(cx + i * 38 - 22, by - 270, cx + i * 38 + 24, by - 315, cx + i * 38 - 6, by - 365);
        ctx.stroke();
      }
      // Ceramic mug
      ctx.fillStyle = '#f6ead9';
      ctx.beginPath();
      ctx.roundRect(cx - 88, by - 210, 176, 150, [14, 14, 48, 48]);
      ctx.fill();
      ctx.strokeStyle = '#f6ead9';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(cx + 96, by - 140, 34, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      // Cocoa rim + marshmallows
      ctx.fillStyle = '#5a2d1b';
      ctx.beginPath();
      ctx.ellipse(cx, by - 205, 80, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff9f0';
      ctx.beginPath();
      ctx.roundRect(cx - 38, by - 222, 24, 18, 6);
      ctx.roundRect(cx - 6, by - 226, 26, 18, 6);
      ctx.roundRect(cx + 24, by - 218, 22, 16, 6);
      ctx.fill();
      // Cute heart on mug
      ctx.fillStyle = '#c84b58';
      ctx.beginPath();
      ctx.arc(cx - 12, by - 142, 14, 0, Math.PI * 2);
      ctx.arc(cx + 12, by - 142, 14, 0, Math.PI * 2);
      ctx.moveTo(cx - 25, by - 136);
      ctx.lineTo(cx, by - 108);
      ctx.lineTo(cx + 25, by - 136);
      ctx.fill();
      break;
    }
    case 'moonCat': {
      // Proper true crescent moon using offscreen cutout (matches sky perfectly!)
      ctx.save();
      const moonCanvas = document.createElement('canvas');
      moonCanvas.width = 280;
      moonCanvas.height = 280;
      const mctx = moonCanvas.getContext('2d');
      mctx.fillStyle = '#ffe9b8';
      mctx.beginPath();
      mctx.arc(140, 140, 114, 0, Math.PI * 2);
      mctx.fill();
      mctx.globalCompositeOperation = 'destination-out';
      mctx.beginPath();
      mctx.arc(182, 114, 98, 0, Math.PI * 2);
      mctx.fill();
      ctx.shadowColor = c3;
      ctx.shadowBlur = 32;
      ctx.drawImage(moonCanvas, cx - 140, y + 66);
      ctx.restore();
      drawCuteCatSilhouette(ctx, cx - 22, y + 275, 1.0, '#130824', c2, false);
      break;
    }
    case 'globe': {
      // Pedestal
      ctx.fillStyle = '#6f4222';
      ctx.beginPath();
      ctx.roundRect(cx - 108, by - 115, 216, 56, 14);
      ctx.fill();
      ctx.fillStyle = '#e6bd6b';
      ctx.fillRect(cx - 88, by - 115, 176, 10);
      // Sphere
      const sg = ctx.createRadialGradient(cx - 45, y + 180, 16, cx, y + 235, 148);
      sg.addColorStop(0, 'rgba(255,255,255,0.45)');
      sg.addColorStop(0.65, 'rgba(130,195,235,0.18)');
      sg.addColorStop(1, 'rgba(215,245,255,0.48)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, y + 235, 145, 0, Math.PI * 2);
      ctx.fill();
      drawPine(ctx, cx, y + 328, 165, 108, '#175947');
      drawPine(ctx, cx - 58, y + 328, 110, 62, '#114135');
      drawPine(ctx, cx + 62, y + 328, 104, 58, '#114135');
      ctx.fillStyle = '#eef7ff';
      ctx.beginPath();
      ctx.arc(cx, y + 318, 92, 0.25, Math.PI - 0.25);
      ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.beginPath();
      ctx.arc(cx, y + 162, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, y + 235, 145, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'gifts': {
      const drawGift = (gx, gy, gw, gh, bc, rc) => {
        ctx.fillStyle = bc;
        ctx.beginPath();
        ctx.roundRect(gx, gy, gw, gh, 10);
        ctx.fill();
        ctx.fillStyle = rc;
        ctx.fillRect(gx + gw * 0.42, gy, gw * 0.16, gh);
        ctx.fillRect(gx, gy + gh * 0.36, gw, gh * 0.16);
        ctx.beginPath();
        ctx.ellipse(gx + gw * 0.36, gy - 8, 22, 14, -0.35, 0, Math.PI * 2);
        ctx.ellipse(gx + gw * 0.64, gy - 8, 22, 14, 0.35, 0, Math.PI * 2);
        ctx.fill();
      };
      ctx.fillStyle = 'rgba(255,220,160,0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, by - 55, 220, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGift(cx - 170, by - 190, 145, 130, '#8d1d2f', '#f4cc74');
      drawGift(cx + 28, by - 170, 140, 110, '#1f5a46', '#f7e4b6');
      drawGift(cx - 66, by - 255, 138, 185, '#c99345', '#fff2d8');
      break;
    }
    case 'lantern': {
      ctx.fillStyle = '#e6f0ff';
      ctx.beginPath();
      ctx.moveTo(x, by - 120);
      ctx.quadraticCurveTo(cx, by - 175, x + w, by - 115);
      ctx.lineTo(x + w, by);
      ctx.lineTo(x, by);
      ctx.closePath();
      ctx.fill();
      drawPine(ctx, x + 78, by - 118, 210, 110, '#102438');
      drawPine(ctx, x + w - 72, by - 112, 195, 102, '#102438');
      // Hanging street lantern
      ctx.fillStyle = '#182434';
      ctx.fillRect(cx - 6, y + 120, 12, by - 245);
      const lg = ctx.createRadialGradient(cx, y + 150, 8, cx, y + 150, 120);
      lg.addColorStop(0, '#fff4cf');
      lg.addColorStop(0.3, `${c2}aa`);
      lg.addColorStop(1, 'transparent');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(cx, y + 150, 120, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5d4';
      ctx.beginPath();
      ctx.roundRect(cx - 18, y + 122, 36, 48, 8);
      ctx.fill();
      break;
    }
    case 'catScarf': {
      const halo = ctx.createRadialGradient(cx, y + 250, 18, cx, y + 250, 175);
      halo.addColorStop(0, `${c2}66`);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, y + 250, 175, 0, Math.PI * 2);
      ctx.fill();
      drawCuteCatSilhouette(ctx, cx, by - 150, 1.85, '#190f24', c2, true, '#ff86b8');
      break;
    }
    case 'bells': {
      ctx.save();
      ctx.translate(cx, y + 250);
      for (const angle of [-0.26, 0.26]) {
        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.moveTo(0, -108);
        ctx.bezierCurveTo(64, -108, 66, 20, 88, 62);
        ctx.lineTo(-88, 62);
        ctx.bezierCurveTo(-66, 20, -64, -108, 0, -108);
        ctx.fill();
        ctx.fillStyle = '#fff4d4';
        ctx.beginPath();
        ctx.arc(0, 72, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Holly bow
      ctx.fillStyle = '#d94158';
      ctx.beginPath();
      ctx.ellipse(-42, -96, 42, 22, -0.35, 0, Math.PI * 2);
      ctx.ellipse(42, -96, 42, 22, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }
    case 'candle': {
      const cg = ctx.createRadialGradient(cx, y + 170, 6, cx, y + 170, 165);
      cg.addColorStop(0, '#fff7d4');
      cg.addColorStop(0.26, `${c2}aa`);
      cg.addColorStop(1, 'transparent');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, y + 170, 165, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f6e7cf';
      ctx.beginPath();
      ctx.roundRect(cx - 42, y + 215, 84, 210, 14);
      ctx.fill();
      ctx.fillStyle = '#ffdf7e';
      ctx.beginPath();
      ctx.moveTo(cx, y + 115);
      ctx.quadraticCurveTo(cx + 32, y + 175, cx, y + 204);
      ctx.quadraticCurveTo(cx - 32, y + 175, cx, y + 115);
      ctx.fill();
      ctx.fillStyle = '#fffef0';
      ctx.beginPath();
      ctx.ellipse(cx, y + 172, 10, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'comet': {
      const tg = ctx.createLinearGradient(x + 40, y + 80, cx + 120, y + 260);
      tg.addColorStop(0, 'transparent');
      tg.addColorStop(0.65, `${c2}aa`);
      tg.addColorStop(1, '#fff6da');
      ctx.strokeStyle = tg;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 46, y + 82);
      ctx.quadraticCurveTo(cx - 20, y + 170, cx + 115, y + 230);
      ctx.stroke();
      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(cx + 115, y + 230, 18, 0, Math.PI * 2);
      ctx.fill();
      // Silhouetted rooftops
      ctx.fillStyle = '#09091a';
      ctx.fillRect(x, by - 90, 95, 90);
      ctx.fillRect(x + 102, by - 135, 110, 135);
      ctx.fillRect(x + 218, by - 102, 128, 102);
      ctx.fillRect(x + 354, by - 148, 150, 148);
      // Warm little lit windows
      ctx.fillStyle = '#ffd57a';
      ctx.fillRect(x + 132, by - 96, 20, 22);
      ctx.fillRect(x + 166, by - 96, 20, 22);
      ctx.fillRect(x + 392, by - 104, 24, 28);
      break;
    }
    default: {
      // Glowing miniature tree
      const tg = ctx.createRadialGradient(cx, y + 240, 10, cx, y + 240, 180);
      tg.addColorStop(0, `${c2}70`);
      tg.addColorStop(1, 'transparent');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(cx, y + 240, 180, 0, Math.PI * 2);
      ctx.fill();
      drawPine(ctx, cx, by - 64, 340, 210, '#135744');
      for (let i = 0; i < 18; i += 1) {
        const px = cx + Math.sin(i * 2.1) * (18 + (i % 5) * 18);
        const py = y + 130 + i * 16;
        ctx.fillStyle = i % 3 === 0 ? c3 : c2;
        ctx.beginPath();
        ctx.arc(px, py, 5 + (i % 2) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff3b8';
      ctx.beginPath();
      ctx.arc(cx, y + 96, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Gentle falling snow dots across scene
  drawStars(ctx, x + w, y + h, 900 + idx * 31, 28, '#ffffff');
  ctx.restore();
}

export function createPolaroidCanvas(spec, idx, customImage = null) {
  const width = 560;
  const height = 680;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Warm cream Polaroid paper card (kept soft so ACES+bloom never washes it white)
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#eee6da');
  paper.addColorStop(1, '#ddd2c1');
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 18);
  ctx.fill();

  // Subtle gold hairline border
  ctx.strokeStyle = 'rgba(180, 148, 96, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(6, 6, width - 12, height - 12, 14);
  ctx.stroke();

  const imgX = 34;
  const imgY = 34;
  const imgW = width - 68;
  const imgH = 492;

  if (customImage) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(imgX, imgY, imgW, imgH, 8);
    ctx.clip();
    // Cover crop
    const iw = customImage.naturalWidth || customImage.width;
    const ih = customImage.naturalHeight || customImage.height;
    const scale = Math.max(imgW / iw, imgH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(customImage, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    drawIllustration(ctx, spec, imgX, imgY, imgW, imgH, idx);
  }

  // Handwritten-feel bilingual caption
  ctx.fillStyle = '#2d2420';
  ctx.textAlign = 'center';
  ctx.font = '600 28px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(spec.caption, width / 2, 588);

  ctx.fillStyle = '#8b735f';
  ctx.font = '500 18px "Georgia", "Times New Roman", serif';
  ctx.fillText(`${spec.title}  ·  ${spec.sub}`, width / 2, 628);

  return canvas;
}

export function getDefaultPolaroidSpecs() {
  return CARD_SPECS.map((s) => ({ ...s }));
}
