import { treeOuterRadius, TREE_BASE_Y, TREE_HEIGHT, TREE_TOP_Y } from './geometry.js';

const RAMP = '·+:*#@✦';

/**
 * Mode 3: Real-time 3D-projected luminous cyber ASCII matrix renderer.
 * Renders directly onto a crisp HiDPI 2D canvas synced to theme colors.
 */
export class AsciiTreeRenderer {
  constructor(canvas, samplePoints) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.samplePoints = samplePoints;
    this.snow = Array.from({ length: 120 }, (_, i) => ({
      x: ((i * 37.3) % 100) / 100,
      y: ((i * 19.7) % 100) / 100,
      speed: 0.04 + (i % 7) * 0.012,
      drift: (i % 5) * 0.6,
      ch: i % 3 === 0 ? '✦' : i % 2 === 0 ? '*' : '·',
    }));
  }

  resize(width, height, dpr = 1) {
    this.width = width;
    this.height = height;
    this.dpr = Math.min(dpr, 2);
    this.canvas.width = Math.max(1, Math.floor(width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(time, rotY, theme, catEars = false) {
    const { ctx, width: w, height: h } = this;
    if (!w || !h) return;

    // Deep terminal backdrop with soft central glow
    ctx.fillStyle = theme.asciiBg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.5, h * 0.48, 10, w * 0.5, h * 0.48, Math.max(w, h) * 0.56);
    glow.addColorStop(0, `${theme.asciiPrimary[1]}33`);
    glow.addColorStop(0.55, `${theme.asciiPrimary[0]}20`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Choose crisp monospace cell density adapted for both 16:9 and 3:4
    const isPortrait = h > w * 1.05;
    const cellH = isPortrait ? Math.max(13, Math.round(w / 56)) : Math.max(12, Math.round(h / 58));
    const cellW = Math.round(cellH * 0.64);
    const cols = Math.floor(w / cellW);
    const rows = Math.floor(h / cellH);

    // Z-buffered character grid
    const grid = new Array(cols * rows).fill(null);

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const camZ = isPortrait ? 15.8 : 15.8;
    const focal = isPortrait ? w * 1.12 : h * 0.96;
    const centerY = h * (isPortrait ? 0.44 : 0.415);

    const plot = (wx, wy, wz, ch, color, boost = 1) => {
      const rx = wx * cosR - wz * sinR;
      const rz = wx * sinR + wz * cosR;
      const depth = camZ - rz;
      if (depth <= 1.2) return;
      const sx = w * 0.5 + (rx / depth) * focal;
      const sy = centerY - ((wy - 0.35) / depth) * focal;
      const col = Math.floor(sx / cellW);
      const row = Math.floor(sy / cellH);
      if (col < 0 || col >= cols || row < 0 || row >= rows) return;
      const idx = row * cols + col;
      const prev = grid[idx];
      if (!prev || depth < prev.depth || boost > prev.boost + 0.15) {
        grid[idx] = { ch, color, depth, boost };
      }
    };

    // Swirling ambient snow characters
    ctx.font = `600 ${cellH}px "JetBrains Mono", "Cascadia Mono", "Consolas", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const s of this.snow) {
      const sx = ((s.x + Math.sin(time * 0.5 + s.drift) * 0.025 + 1) % 1) * w;
      const sy = ((s.y + time * s.speed) % 1) * h;
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = theme.asciiPrimary[3];
      ctx.fillText(s.ch, sx, sy);
    }

    // Plot sculpted 3D tree
    for (let i = 0; i < this.samplePoints.length; i += 1) {
      const p = this.samplePoints[i];
      const rx = p.x * cosR - p.z * sinR;
      const rz = p.x * sinR + p.z * cosR;
      if (p.kind === 'trunk') {
        plot(p.x, p.y, p.z, '|', '#8e6243', 0.4);
      } else if (p.kind === 'light') {
        const pulse = Math.sin(time * 3.4 + p.phase * 25.0) * 0.5 + 0.5;
        const ch = pulse > 0.7 ? '✦' : pulse > 0.35 ? 'o' : '●';
        const lCol = theme.asciiLights[p.colorIdx % theme.asciiLights.length];
        plot(p.x, p.y, p.z, ch, lCol, 1.35 + pulse * 0.35);
      } else {
        // Shade by front-facing depth + gentle shimmer wave
        const shade = Math.max(0, Math.min(1, (rz + 2.6) / 5.2));
        const wave = Math.sin(p.y * 1.1 - time * 2.2) * 0.5 + 0.5;
        const lum = Math.min(0.99, Math.max(0.05, shade * 0.72 + wave * 0.28 + (rx > 0 ? 0.08 : -0.05)));
        const cIdx = Math.min(theme.asciiPrimary.length - 1, Math.floor(lum * theme.asciiPrimary.length));
        const rIdx = Math.min(RAMP.length - 2, Math.floor(lum * (RAMP.length - 1)));
        plot(p.x, p.y, p.z, RAMP[rIdx], theme.asciiPrimary[cIdx], shade);
      }
    }

    // Centered screen-space star & symmetrical cute ASCII cat-ear crown!
    const starCol = Math.floor((w * 0.5) / cellW);
    const starSy = centerY - ((TREE_TOP_Y + 0.16 - 0.35) / camZ) * focal;
    const starRow = Math.max(2, Math.floor(starSy / cellH));
    const putCell = (c, r, ch, color, boost = 2.2) => {
      if (c >= 0 && c < cols && r >= 0 && r < rows) {
        grid[r * cols + c] = { ch, color, depth: -10, boost };
      }
    };
    putCell(starCol, starRow, '★', theme.asciiStar, 2.3);
    putCell(starCol - 2, starRow, '─', theme.asciiStar, 1.9);
    putCell(starCol + 2, starRow, '─', theme.asciiStar, 1.9);
    if (catEars) {
      putCell(starCol - 2, starRow - 2, '∧', theme.asciiCat, 2.3);
      putCell(starCol + 2, starRow - 2, '∧', theme.asciiCat, 2.3);
      putCell(starCol - 1, starRow - 1, '‿', theme.asciiCat, 2.0);
      putCell(starCol + 1, starRow - 1, '‿', theme.asciiCat, 2.0);
    }

    // Ground reflective ASCII ripples
    const groundY = TREE_BASE_Y - 0.75;
    for (let rStep = 0; rStep < 4; rStep += 1) {
      const rr = 1.2 + rStep * 0.85;
      const count = 18 + rStep * 8;
      for (let k = 0; k < count; k += 1) {
        const a = (k / count) * Math.PI * 2 + time * 0.14;
        const ch = (k + rStep) % 3 === 0 ? '~' : '·';
        plot(Math.cos(a) * rr, groundY, Math.sin(a) * rr, ch, theme.asciiPrimary[Math.max(0, 2 - Math.floor(rStep / 2))], 0.18);
      }
    }

    // Paint grid cleanly with phosphor bloom shadow
    ctx.globalAlpha = 1;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const cell = grid[row * cols + col];
        if (!cell) continue;
        const x = (col + 0.5) * cellW;
        const y = (row + 0.5) * cellH;
        ctx.fillStyle = cell.color;
        ctx.shadowColor = cell.color;
        ctx.shadowBlur = cell.boost > 1.2 ? 12 : cell.boost > 0.55 ? 6 : 2;
        ctx.fillText(cell.ch, x, y);
      }
    }
    ctx.shadowBlur = 0;

    // Whisper-soft CRT scanlines for crisp cyber terminal finish
    ctx.fillStyle = 'rgba(0, 0, 0, 0.13)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1);
    }

    // Subtle terminal footer caption drawn inside canvas (stays above bottom dock)
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = theme.asciiPrimary[3];
    ctx.font = `500 ${Math.max(11, Math.round(cellH * 0.85))}px "JetBrains Mono", "Consolas", monospace`;
    ctx.textAlign = 'center';
    const caption = catEars ? '∧＿∧  MERRY CHRISTMAS · HAKIMI TREE  ∧＿∧' : '✦  MERRY CHRISTMAS · HAKIMI ASCII TREE  ✦';
    ctx.fillText(caption, w * 0.5, h - (isPortrait ? 148 : 162));
    ctx.globalAlpha = 1;
  }
}

/**
 * Generates a neat, non-wrapping pure-text Christmas tree ready for
 * WeChat, Moments, Discord, or comment sections!
 */
export function generateCopyableAsciiTree(catEars = false) {
  const lines = [];
  if (catEars) {
    lines.push('          ∧＿∧');
    lines.push('        (  ★  )');
  } else {
    lines.push('            ★');
  }

  const rows = [
    '           ***',
    '          *o*✦*',
    '         ***#***',
    '        *✦**o**#*',
    '       ***o***✦***',
    '      *#**✦*#**o**✦',
    '     **o***#***✦***o',
    '    *✦***o***#***o*#*',
    '   ***#**✦***o***✦***#',
    '  *o***✦***#***o***✦***',
    ' *✦**#***o***✦***#***o**',
    '***o***#***✦***o***#***✦*',
  ];

  // Center symmetrically by simple visual spacing using full-safe narrow ASCII
  lines.push(...rows);
  lines.push('           |||');
  lines.push('         [_____]');
  lines.push('');
  lines.push(catEars ? '  Merry Christmas · 本喵祝你平安喜乐 ✦' : '  Merry Christmas · 愿你今夜闪闪发光 ✦');
  return lines.join('\n');
}
