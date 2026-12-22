import { treeOuterRadius } from './geometry.js';

const FONT_STACK = '"JetBrains Mono", "Cascadia Mono", "SFMono-Regular", "Consolas", "Liberation Mono", monospace';

// Curated restrained palettes: 1 foliage hue (3 luminance steps) + gold ribbon + 2 crisp jewel light accents
const ASCII_PALETTES = {
  emerald: {
    bg: '#030a07',
    auraInner: 'rgba(28, 138, 86, 0.22)',
    auraOuter: 'rgba(12, 64, 42, 0.08)',
    body: ['#18724b', '#28b874', '#6ef2b0'],
    edge: '#adffd6',
    skirt: '#4be096',
    ribbon: '#ffd875',
    lights: ['#ffe999', '#ff9ec8'],
    starCore: '#fff8d6',
    starFill: '#ffe27a',
    starGlow: '#ffc84a',
    cat: '#ffc2e2',
    catGlow: '#ff8cc8',
    trunk: '#946542',
    pot: '#d8b06c',
    giftA: '#ff9ec8',
    giftB: '#ffd875',
    snow: '#9beec4',
    promptUser: '#68f0ac',
    promptSep: '#56856e',
    promptCmd: '#ffe896',
    cursor: '#ffd875',
    caption: '#94e6bc',
  },
  champagne: {
    bg: '#0a0704',
    auraInner: 'rgba(186, 132, 58, 0.22)',
    auraOuter: 'rgba(92, 60, 24, 0.08)',
    body: ['#785026', '#c78f44', '#f7cf7e'],
    edge: '#ffebc0',
    skirt: '#e3ad5c',
    ribbon: '#fff2c9',
    lights: ['#fff6d8', '#ffb3cb'],
    starCore: '#fffdf0',
    starFill: '#ffebb0',
    starGlow: '#ffbe59',
    cat: '#ffd4df',
    catGlow: '#ffa3bd',
    trunk: '#875736',
    pot: '#e3bd78',
    giftA: '#ffb3cb',
    giftB: '#ffe9b8',
    snow: '#f5dfb8',
    promptUser: '#f5cb78',
    promptSep: '#8c7250',
    promptCmd: '#fff4d4',
    cursor: '#ffb3cb',
    caption: '#ebd09d',
  },
  hakimi: {
    bg: '#080410',
    auraInner: 'rgba(148, 76, 224, 0.24)',
    auraOuter: 'rgba(84, 34, 138, 0.09)',
    body: ['#6f42b5', '#b074f5', '#f5a9e3'],
    edge: '#ffcdf0',
    skirt: '#d88df7',
    ribbon: '#ffd978',
    lights: ['#ffea99', '#7ef5d8'],
    starCore: '#fffbe6',
    starFill: '#ffe585',
    starGlow: '#ffca57',
    cat: '#ffc9ea',
    catGlow: '#ff8cd2',
    trunk: '#9a6b4e',
    pot: '#d9a96c',
    giftA: '#7bf2d4',
    giftB: '#ffd978',
    snow: '#d7b8ff',
    promptUser: '#f2a4df',
    promptSep: '#7b619e',
    promptCmd: '#7bf2d4',
    cursor: '#ff9ed6',
    caption: '#d9b8ff',
  },
};

// 4 classic overlapping evergreen bough tiers: [uStart, uEnd, topFrac, bottomFrac]
const TIER_BANDS = [
  [0.0, 0.24, 0.0, 0.37],
  [0.24, 0.49, 0.21, 0.59],
  [0.49, 0.74, 0.39, 0.80],
  [0.74, 1.0, 0.59, 1.0],
];

const RIBBON_TURNS = 1.48;
const RIBBON_STRANDS = [0.22, 0.72];
const RIBBON_HALF_WIDTH = 0.032;

function wrapAngle(a) {
  let x = (a + Math.PI) % (Math.PI * 2);
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Evaluates the sculpted 4-tier evergreen profile at normalized depth u in [0, 1] (0 = tip, 1 = base).
 */
function sampleTierProfile(u) {
  let tierIdx = TIER_BANDS.length - 1;
  for (let i = 0; i < TIER_BANDS.length; i += 1) {
    if (u <= TIER_BANDS[i][1] || i === TIER_BANDS.length - 1) {
      tierIdx = i;
      break;
    }
  }
  const [u0, u1, f0, f1] = TIER_BANDS[tierIdx];
  const localT = clamp((u - u0) / Math.max(0.0001, u1 - u0), 0, 1);
  // Subtle botanical flare blended gently with shared treeOuterRadius curve
  const flare = Math.pow(localT, 0.92);
  const tierRadiusFrac = f0 + (f1 - f0) * flare;
  const refNorm = clamp(treeOuterRadius(1 - u) / 3.50, 0.02, 1);
  const widthFrac = u < 0.02 ? 0 : tierRadiusFrac * 0.88 + refNorm * 0.12;
  // Soft ambient occlusion directly beneath the overhanging bough above
  const overhangShade = tierIdx > 0 && localT < 0.22 ? 0.76 + (localT / 0.22) * 0.24 : 1.0;
  return { tierIdx, localT, widthFrac, overhangShade };
}

/**
 * Precomputes evenly spaced 3D garland lights locked strictly onto the dual-helix golden ribbons.
 */
function buildHelixLights() {
  const lights = [];
  let idx = 0;
  for (let s = 0; s < RIBBON_STRANDS.length; s += 1) {
    const strandCenter = RIBBON_STRANDS[s];
    let u = 0.08 + s * 0.032;
    while (u <= 0.955) {
      const prof = sampleTierProfile(u);
      const phi = (strandCenter - (1 - u) * RIBBON_TURNS) * Math.PI * 2;
      lights.push({
        u,
        phi,
        idx,
        phase: idx * 2.399 + 0.4,
      });
      // Step u smaller near wider bottom skirt so visual arc spacing stays balanced (~1.4x density)
      const step = 0.032 + (1 - prof.widthFrac) * 0.038;
      u += step;
      idx += 1;
    }
  }
  return lights;
}

/**
 * Draws a razor-sharp 5-point luminous star via Canvas path (never relies on fallback symbol fonts).
 */
function drawVectorStar(ctx, cx, cy, outerR, innerR, fill, core, glow) {
  ctx.save();
  ctx.translate(cx, cy);

  // Soft golden aura halo behind star
  const halo = ctx.createRadialGradient(0, 0, innerR * 0.3, 0, 0, outerR * 2.4);
  halo.addColorStop(0, `${glow}aa`);
  halo.addColorStop(0.45, `${glow}33`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, outerR * 2.4, 0, Math.PI * 2);
  ctx.fill();

  const traceStar = (rOut, rIn) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? rOut : rIn;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = fill;
  traceStar(outerR, innerR);
  ctx.fill();

  ctx.shadowBlur = 6;
  ctx.fillStyle = core;
  traceStar(outerR * 0.54, innerR * 0.56);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws tracked monospace caption with consistent spacing across all browsers.
 */
function drawTrackedText(ctx, text, cx, cy, trackingPx) {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * trackingPx;
  let x = cx - totalW * 0.5;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i += 1) {
    ctx.fillText(chars[i], x, cy);
    x += widths[i] + trackingPx;
  }
  ctx.textAlign = 'center';
}

/**
 * Mode 3: Real-time analytical pseudo-3D luminous cyber ASCII Christmas tree ("Hakimi Terminal Tree").
 * Renders onto a crisp HiDPI 2D canvas with pure-ASCII glyph discipline and selective phosphor bloom.
 */
export class AsciiTreeRenderer {
  constructor(canvas, samplePoints = []) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.samplePoints = samplePoints;

    // Reusable offscreen layer for crisp foliage + clean additive bloom without lifting black backdrop
    this.layerCanvas = document.createElement('canvas');
    this.layerCtx = this.layerCanvas.getContext('2d');

    this.helixLights = buildHelixLights();
    this.snow = Array.from({ length: 84 }, (_, i) => ({
      x: ((i * 41.7 + 13) % 100) / 100,
      y: ((i * 23.9 + 7) % 100) / 100,
      speed: 0.022 + (i % 6) * 0.007,
      drift: (i % 7) * 0.85,
      ch: i % 2 === 0 ? '.' : '·',
    }));

    // Interactive typewriter reveal state (snaps instantly to 100% when paused or snapped for screenshots)
    this._lastWallMs = 0;
    this._lastSimTime = null;
    this._revealActive = false;
    this._revealElapsed = 1.2;

    if (typeof document !== 'undefined' && document.fonts?.load) {
      document.fonts.load(`700 20px ${FONT_STACK}`).catch(() => {});
    }
  }

  resize(width, height, dpr = 1) {
    this.width = width;
    this.height = height;
    this.dpr = Math.min(dpr, 2);
    const pw = Math.max(1, Math.floor(width * this.dpr));
    const ph = Math.max(1, Math.floor(height * this.dpr));

    this.canvas.width = pw;
    this.canvas.height = ph;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.layerCanvas.width = pw;
    this.layerCanvas.height = ph;
    this.layerCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  _updateReveal(time) {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const prevSim = this._lastSimTime;
    const dtSim = prevSim === null ? 0 : Math.max(0, time - prevSim);
    const wallGap = this._lastWallMs === 0 ? 0 : now - this._lastWallMs;

    this._lastWallMs = now;
    this._lastSimTime = time;

    // Paused / deterministic snap: always display 100% complete tree cleanly
    if (dtSim <= 0.0001) {
      this._revealActive = false;
      this._revealElapsed = 1.2;
      return 1;
    }

    // Fresh entry into Mode 3 during live playback triggers a crisp 1.2s top-to-bottom typewriter reveal
    if (wallGap > 350) {
      this._revealActive = true;
      this._revealElapsed = 0;
    }

    if (this._revealActive) {
      this._revealElapsed += Math.min(dtSim, 0.08);
      if (this._revealElapsed >= 1.2) {
        this._revealActive = false;
        this._revealElapsed = 1.2;
      }
      return clamp(this._revealElapsed / 1.2, 0.06, 1);
    }
    return 1;
  }

  render(time, rotY, theme, catEars = false) {
    const { ctx, layerCtx, width: w, height: h } = this;
    if (!w || !h) return;

    const pal = ASCII_PALETTES[theme?.id] || ASCII_PALETTES.emerald;
    const isPortrait = h > w * 1.05;
    const uiHidden = typeof document !== 'undefined' && document.body?.classList.contains('ui-hidden');
    const reveal = this._updateReveal(time);

    // 1. Deep velvet terminal backdrop + soft centered ambient aura
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    const auraY = h * (isPortrait ? 0.48 : 0.45);
    const aura = ctx.createRadialGradient(w * 0.5, auraY, 12, w * 0.5, auraY, Math.max(w, h) * 0.54);
    aura.addColorStop(0, pal.auraInner);
    aura.addColorStop(0.55, pal.auraOuter);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // 2. Responsive crisp monospace grid metrics
    let cellH;
    let treeRows;
    let maxHalfCols;
    let promptY;
    let treeTopY;
    let captionY;
    let reflRows;

    if (isPortrait) {
      treeRows = uiHidden ? 34 : 31;
      maxHalfCols = uiHidden ? 22 : 21;
      const cellByW = Math.round(w / (uiHidden ? 46 : 50));
      const cellByH = Math.floor((h * (uiHidden ? 0.62 : 0.56)) / treeRows);
      cellH = Math.max(10, Math.min(cellByW, cellByH));
      promptY = Math.round(h * (uiHidden ? 0.068 : 0.088));
      treeTopY = Math.round(h * (uiHidden ? 0.194 : 0.214));
      captionY = uiHidden ? Math.round(h * 0.93) : h - 172;
      reflRows = uiHidden ? 5 : 4;
    } else {
      const availH = uiHidden ? h : h - 140;
      cellH = Math.max(13, Math.round(availH / 44));
      treeRows = uiHidden ? 29 : 27;
      maxHalfCols = uiHidden ? 21 : 20;
      promptY = uiHidden ? Math.round(h * 0.058) : 44;
      treeTopY = uiHidden ? Math.round(h * 0.20) : 158;
      captionY = uiHidden ? Math.round(h * 0.94) : h - 158;
      reflRows = uiHidden ? 4 : 3;
    }

    const cellW = Math.round(cellH * 0.62);
    const centerX = Math.round(w * 0.5);

    // 3. Whisper-quiet background snowfall (0.7x size, 0.15-0.21 alpha, pure '.' / '·')
    const snowFont = `500 ${Math.max(9, Math.round(cellH * 0.7))}px ${FONT_STACK}`;
    ctx.font = snowFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.snow;
    for (let i = 0; i < this.snow.length; i += 1) {
      const s = this.snow[i];
      const sx = ((s.x + Math.sin(time * 0.4 + s.drift) * 0.018 + 1) % 1) * w;
      const sy = ((s.y + time * s.speed) % 1) * h;
      ctx.globalAlpha = i % 4 === 0 ? 0.21 : 0.14;
      ctx.fillText(s.ch, sx, sy);
    }
    ctx.globalAlpha = 1;

    // 4. Clear offscreen foreground layer (holds tree + lights + crown for crisp draw + clean bloom)
    layerCtx.clearRect(0, 0, w, h);
    layerCtx.textAlign = 'center';
    layerCtx.textBaseline = 'middle';

    // Precompute row metadata (exact symmetrical half-widths & 4-tier skirt rows)
    const rowMeta = [];
    for (let r = 0; r < treeRows; r += 1) {
      const u = treeRows > 1 ? r / (treeRows - 1) : 0;
      const prof = sampleTierProfile(u);
      const halfCols = r === 0 ? 0 : Math.max(1, Math.round(prof.widthFrac * maxHalfCols));
      rowMeta.push({ r, u, halfCols, ...prof });
    }
    // Mark the bottom-most row of each tier as its crisp scalloped '^' skirt hem
    for (let r = 0; r < treeRows; r += 1) {
      const nextTier = r < treeRows - 1 ? rowMeta[r + 1].tierIdx : -1;
      rowMeta[r].isSkirtHem = nextTier !== rowMeta[r].tierIdx && rowMeta[r].halfCols >= 3;
    }

    // Typewriter reveal cap (full tree when reveal === 1)
    const totalTypedRows = treeRows + 3; // foliage + 2 trunk + pot
    const visibleRows = reveal >= 1 ? totalTypedRows : Math.max(1, Math.floor(reveal * totalTypedRows));

    // Pre-assign evenly spaced front-facing garland lights onto their exact ribbon cells
    const lightMap = new Map();
    for (let i = 0; i < this.helixLights.length; i += 1) {
      const L = this.helixLights[i];
      const theta = wrapAngle(L.phi - rotY);
      // Strictly front hemisphere so rear lights NEVER bleed through front foliage or poke past edges
      if (Math.abs(theta) > Math.PI * 0.44) continue;
      const r = clamp(Math.round(L.u * (treeRows - 1)), 2, treeRows - 2);
      if (r >= visibleRows) continue;
      const halfCols = rowMeta[r].halfCols;
      if (halfCols < 3) continue;
      const dc = clamp(Math.round(Math.sin(theta) * (halfCols - 1)), -(halfCols - 1), halfCols - 1);
      const key = `${r},${dc}`;
      if (!lightMap.has(key)) {
        const pulse = Math.sin(time * 2.7 + L.idx * 2.399 + 0.5) * 0.5 + 0.5;
        lightMap.set(key, {
          ch: pulse > 0.52 ? 'O' : 'o',
          color: pal.lights[L.idx % pal.lights.length],
          pulse,
        });
      }
    }

    // 5. Analytical per-cell pseudo-3D rasterization of the 4-tier tree (0 blur on foliage -> razor sharp!)
    const bodyFont = `700 ${cellH}px ${FONT_STACK}`;
    layerCtx.font = bodyFont;
    layerCtx.shadowBlur = 0;

    const phiLight = -0.56; // Front-left studio key light for sculpted 3D gradient across · + *
    const lightDrawQueue = [];
    const bottomRowsCache = []; // Saved for clean subtle floor reflection

    const foliageVisible = Math.min(treeRows, visibleRows);
    for (let r = 0; r < foliageVisible; r += 1) {
      const meta = rowMeta[r];
      const { u, halfCols, overhangShade, isSkirtHem } = meta;
      const hFrac = 1 - u;
      const y = treeTopY + r * cellH;
      const cachedRow = r >= treeRows - reflRows ? [] : null;

      for (let dc = -halfCols; dc <= halfCols; dc += 1) {
        const x = centerX + dc * cellW;
        const isLeftEdge = dc === -halfCols;
        const isRightEdge = dc === halfCols;

        // Check if a glowing garland bulb sits on this cell
        const light = lightMap.get(`${r},${dc}`);
        if (light && !isLeftEdge && !isRightEdge) {
          lightDrawQueue.push({ x, y, ...light });
          if (cachedRow) cachedRow.push({ dc, ch: light.ch, color: light.color });
          continue;
        }

        // Pseudo-3D cylinder/cone surface angle
        const nx = halfCols > 0 ? clamp(dc / (halfCols + 0.35), -0.98, 0.98) : 0;
        const theta = Math.asin(nx);
        const phi = theta + rotY;

        // Directional 3D key light + lifted shadow floor so right half stays lush & full-bodied
        const keyLit = Math.pow(Math.max(0, Math.cos(theta - phiLight)), 1.08);
        const shimmer = Math.sin(phi * 2.0 + hFrac * 7.5 - time * 1.4) * 0.05;
        const grain = (Math.sin(r * 12.9898 + dc * 78.233) * 0.5) * 0.06;
        const lum = clamp((0.30 + 0.68 * keyLit) * overhangShade + shimmer + grain, 0.22, 1.0);

        let ch;
        let color;

        if (halfCols === 0) {
          ch = '^';
          color = pal.edge;
        } else if (isLeftEdge) {
          ch = '/';
          color = pal.edge;
        } else if (isRightEdge) {
          ch = '\\';
          color = lum > 0.44 ? pal.edge : pal.body[1];
        } else {
          // Continuous diagonal dual-helix golden ribbon: steps ~1-2.5 cols per row for smooth spiral
          const helix = ((phi / (Math.PI * 2) + hFrac * RIBBON_TURNS) % 1 + 1) % 1;
          let onRibbon = false;
          if (r >= 2 && r <= treeRows - 2) {
            for (let s = 0; s < RIBBON_STRANDS.length; s += 1) {
              const rawD = Math.abs(helix - RIBBON_STRANDS[s]);
              const distRibbon = Math.min(rawD, 1 - rawD);
              if (distRibbon < RIBBON_HALF_WIDTH) {
                onRibbon = true;
                break;
              }
            }
          }

          const isOuterShadowRim = dc === halfCols - 1 && lum < 0.46;

          if (onRibbon) {
            ch = '~';
            color = pal.ribbon;
          } else if (isSkirtHem) {
            ch = '^';
            color = lum > 0.58 ? pal.body[2] : pal.skirt;
          } else if (isOuterShadowRim) {
            ch = '·';
            color = pal.body[0];
          } else if (lum < 0.52) {
            ch = '+';
            color = pal.body[0];
          } else if (lum < 0.77) {
            ch = '+';
            color = pal.body[1];
          } else {
            ch = '*';
            color = pal.body[2];
          }
        }

        layerCtx.fillStyle = color;
        layerCtx.fillText(ch, x, y);
        if (cachedRow) cachedRow.push({ dc, ch, color });
      }

      if (cachedRow) bottomRowsCache.push(cachedRow);
    }

    // 6. Trunk ('|||' x 2 rows) + Cozy Planter Pot ('[_____]') & Minimal ASCII Gifts
    const baseAfterTreeY = treeTopY + treeRows * cellH;
    const potRowCache = [];

    if (visibleRows > treeRows) {
      const trunkRowsToDraw = Math.min(2, visibleRows - treeRows);
      layerCtx.fillStyle = pal.trunk;
      for (let tr = 0; tr < trunkRowsToDraw; tr += 1) {
        const ty = baseAfterTreeY + tr * cellH;
        for (let dc = -1; dc <= 1; dc += 1) {
          layerCtx.fillText('|', centerX + dc * cellW, ty);
        }
      }
    }

    if (visibleRows >= totalTypedRows) {
      const potY = baseAfterTreeY + 2 * cellH;
      const potStr = '[_____]';
      const potStart = -Math.floor(potStr.length / 2);
      layerCtx.fillStyle = pal.pot;
      for (let i = 0; i < potStr.length; i += 1) {
        const dc = potStart + i;
        layerCtx.fillText(potStr[i], centerX + dc * cellW, potY);
        potRowCache.push({ dc, ch: potStr[i], color: pal.pot });
      }

      // Flanking miniature pure-ASCII wrapped gift parcels
      const leftGift = '[=]';
      const rightGift = '[+]';
      const giftOffset = Math.min(maxHalfCols - 4, 9);
      layerCtx.fillStyle = pal.giftA;
      for (let i = 0; i < leftGift.length; i += 1) {
        const dc = -giftOffset - 1 + i;
        layerCtx.fillText(leftGift[i], centerX + dc * cellW, potY);
        potRowCache.push({ dc, ch: leftGift[i], color: pal.giftA });
      }
      layerCtx.fillStyle = pal.giftB;
      for (let i = 0; i < rightGift.length; i += 1) {
        const dc = giftOffset - 1 + i;
        layerCtx.fillText(rightGift[i], centerX + dc * cellW, potY);
        potRowCache.push({ dc, ch: rightGift[i], color: pal.giftB });
      }
    }

    // Active typewriter cursor during 1.2s live entry animation
    if (reveal < 1) {
      const curRow = Math.min(totalTypedRows - 1, visibleRows);
      const curY = treeTopY + curRow * cellH;
      const curHalf = curRow < treeRows ? rowMeta[curRow].halfCols + 2 : 5;
      layerCtx.fillStyle = pal.cursor;
      layerCtx.fillRect(centerX + curHalf * cellW - cellW * 0.4, curY - cellH * 0.42, cellW * 0.85, cellH * 0.82);
    }

    // 7. Glowing Garland Lights ONLY (extra punchy 'O' bulb halo while foliage stays razor sharp!)
    for (let i = 0; i < lightDrawQueue.length; i += 1) {
      const L = lightDrawQueue[i];
      const isPeak = L.ch === 'O';
      layerCtx.fillStyle = L.color;
      layerCtx.shadowColor = L.color;
      layerCtx.shadowBlur = isPeak ? 22 : 12;
      layerCtx.fillText(L.ch, L.x, L.y);
      if (isPeak) {
        // Subtle second luminous core pass so bright 'O' jewels pop distinctly from 'o'
        layerCtx.shadowBlur = 10;
        layerCtx.fillText(L.ch, L.x, L.y);
      }
    }
    layerCtx.shadowBlur = 0;

    // 8. Hero Topper: 1.75x Hakimi Cat-Ear Star Crown (or 3-line Starburst) with Canvas-drawn Vector Star
    if (reveal >= 1) {
      const crownSize = Math.round(cellH * 1.72);
      const crownCellW = Math.round(crownSize * 0.62);
      const crownLineH = Math.round(crownSize * 0.96);
      const starOuterR = Math.max(9, Math.round(crownSize * 0.34));
      const starInnerR = starOuterR * 0.44;

      layerCtx.font = `700 ${crownSize}px ${FONT_STACK}`;

      if (catEars) {
        const starCenterY = treeTopY - Math.round(crownLineH * 0.72);
        const faceY = starCenterY - crownLineH;
        const earsY = faceY - crownLineH;

        layerCtx.fillStyle = pal.cat;
        layerCtx.shadowColor = pal.catGlow;
        layerCtx.shadowBlur = 12;

        // Explicit symmetric monospace grid placement for pixel-perfect cat ears & cute face
        const earCells = [
          [-2, '/'],
          [-1, '\\'],
          [0, '_'],
          [1, '/'],
          [2, '\\'],
        ];
        for (const [dc, ch] of earCells) {
          layerCtx.fillText(ch, centerX + dc * crownCellW, earsY);
        }

        // Cheeks '(' ')' in soft pink, eyes '=' in rosy pink, cute mouth 'ω' in crisp cream highlight
        layerCtx.fillText('(', centerX - 2.85 * crownCellW, faceY);
        layerCtx.fillText(')', centerX + 2.85 * crownCellW, faceY);
        layerCtx.fillStyle = pal.catGlow;
        layerCtx.fillText('=', centerX - 1.1 * crownCellW, faceY);
        layerCtx.fillText('=', centerX + 1.1 * crownCellW, faceY);
        layerCtx.fillStyle = pal.starCore;
        layerCtx.fillText('ω', centerX, faceY);

        // Flanking chevrons hugging the gleaming vector star
        layerCtx.fillStyle = pal.starFill;
        layerCtx.shadowColor = pal.starGlow;
        layerCtx.shadowBlur = 14;
        layerCtx.fillText('>', centerX - 2.15 * crownCellW, starCenterY);
        layerCtx.fillText('<', centerX + 2.15 * crownCellW, starCenterY);
        layerCtx.shadowBlur = 0;

        drawVectorStar(layerCtx, centerX, starCenterY, starOuterR, starInnerR, pal.starFill, pal.starCore, pal.starGlow);
      } else {
        const rayFontSize = Math.round(cellH * 1.18);
        const rayStep = Math.round(rayFontSize * 0.74);
        const starCenterY = treeTopY - Math.round(cellH * 2.55);
        const topRayY = starCenterY - Math.round(rayFontSize * 1.12);
        const botRayY = starCenterY + Math.round(rayFontSize * 0.98);

        layerCtx.font = `700 ${rayFontSize}px ${FONT_STACK}`;
        layerCtx.fillStyle = pal.starFill;
        layerCtx.shadowColor = pal.starGlow;
        layerCtx.shadowBlur = 12;

        layerCtx.fillText('\\', centerX - rayStep * 1.38, topRayY);
        layerCtx.fillText('|', centerX, topRayY - 2);
        layerCtx.fillText('/', centerX + rayStep * 1.38, topRayY);

        layerCtx.fillText('-', centerX - rayStep * 2.15, starCenterY);
        layerCtx.fillText('-', centerX + rayStep * 2.15, starCenterY);

        layerCtx.fillText('/', centerX - rayStep * 1.38, botRayY);
        layerCtx.fillText('|', centerX, botRayY);
        layerCtx.fillText('\\', centerX + rayStep * 1.38, botRayY);
        layerCtx.shadowBlur = 0;

        drawVectorStar(
          layerCtx,
          centerX,
          starCenterY,
          starOuterR * 1.12,
          starInnerR * 1.12,
          pal.starFill,
          pal.starCore,
          pal.starGlow,
        );
      }
    }

    // 9. Subtle Mirror Floor Reflection (delicate horizon sheen + flipped pot & bottom pine rows)
    if (reveal >= 1) {
      const horizonY = baseAfterTreeY + 2.58 * cellH;
      const lineHalfW = (maxHalfCols + 3) * cellW;
      const lineGrad = ctx.createLinearGradient(centerX - lineHalfW, horizonY, centerX + lineHalfW, horizonY);
      lineGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      lineGrad.addColorStop(0.5, `${pal.edge}38`);
      lineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(centerX - lineHalfW, horizonY, lineHalfW * 2, 1);

      const reflTopY = baseAfterTreeY + 3 * cellH + Math.round(cellH * 0.28);
      ctx.font = bodyFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const reflLines = [];
      if (potRowCache.length) reflLines.push(potRowCache);
      for (let i = bottomRowsCache.length - 1; i >= 0 && reflLines.length < reflRows; i -= 1) {
        reflLines.push(bottomRowsCache[i]);
      }

      for (let r = 0; r < reflLines.length; r += 1) {
        const y = reflTopY + r * Math.round(cellH * 0.88);
        if (y > captionY - cellH * 1.35) break;
        const alpha = 0.16 * Math.pow(1 - r / Math.max(1, reflLines.length), 1.25);
        const rippleX = Math.sin(time * 1.3 + r * 1.4) * cellW * 0.22;
        ctx.globalAlpha = alpha;
        const items = reflLines[r];
        for (let k = 0; k < items.length; k += 1) {
          const item = items[k];
          ctx.fillStyle = item.color;
          ctx.fillText(item.ch, centerX + item.dc * cellW + rippleX, y);
        }
      }
      ctx.globalAlpha = 1;
    }

    // 10. Composite foreground layer CRISP + selective additive phosphor bloom pass
    ctx.drawImage(this.layerCanvas, 0, 0, w, h);

    ctx.save();
    if ('filter' in ctx) {
      ctx.filter = 'blur(6px)';
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28;
    ctx.drawImage(this.layerCanvas, 0, 0, w, h);
    ctx.restore();

    // 11. Geek Terminal Header Prompt (iconically centered at top)
    const promptFontSize = Math.max(12, Math.round(cellH * (isPortrait ? 0.92 : 0.86)));
    ctx.font = `700 ${promptFontSize}px ${FONT_STACK}`;
    ctx.textBaseline = 'middle';

    const segs = [
      { text: '> ', color: pal.promptCmd },
      { text: 'hakimi@xmas', color: pal.promptUser },
      { text: ':~$ ', color: pal.promptSep },
      { text: catEars ? './tree --cat' : `./tree --${theme?.id || 'emerald'}`, color: pal.promptCmd },
    ];
    const segWidths = segs.map((s) => ctx.measureText(s.text).width);
    const cursorW = Math.round(promptFontSize * 0.56);
    const cursorGap = Math.round(promptFontSize * 0.3);
    const totalPromptW = segWidths.reduce((a, b) => a + b, 0) + cursorGap + cursorW;

    let px = centerX - totalPromptW * 0.5;
    ctx.textAlign = 'left';
    ctx.globalAlpha = 0.92;
    for (let i = 0; i < segs.length; i += 1) {
      ctx.fillStyle = segs[i].color;
      ctx.fillText(segs[i].text, px, promptY);
      px += segWidths[i];
    }

    // Crisp blinking terminal block cursor (always solid when paused/snapped)
    const cursorOn = this._lastSimTime === null || Math.floor(time * 2.1) % 2 === 0 || reveal < 1;
    if (cursorOn) {
      ctx.fillStyle = pal.cursor;
      ctx.shadowColor = pal.cursor;
      ctx.shadowBlur = 8;
      ctx.fillRect(px + cursorGap, promptY - promptFontSize * 0.44, cursorW, promptFontSize * 0.88);
      ctx.shadowBlur = 0;
    }
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1;

    // 12. Whisper-subtle 3px scanlines (alpha 0.055 — zero moire on mobile thumbnails)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.055)';
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }

    // 13. Bold wide-tracked terminal footer caption
    const captionSize = Math.max(12, Math.round(cellH * (isPortrait ? 0.96 : 0.88)));
    ctx.font = `600 ${captionSize}px ${FONT_STACK}`;
    ctx.fillStyle = pal.caption;
    ctx.globalAlpha = 0.86;
    const caption = catEars ? '/\\_/\\  MERRY CHRISTMAS · HAKIMI TREE  /\\_/\\' : '*  MERRY CHRISTMAS · HAKIMI ASCII TREE  *';
    drawTrackedText(ctx, caption, centerX, captionY, Math.round(captionSize * 0.16));
    ctx.globalAlpha = 1;
  }
}

/**
 * Generates a pure-ASCII, perfectly symmetrical 4-tier Christmas tree ready to paste into
 * WeChat, Moments, Discord, or comment sections with zero emoji/fullwidth misalignment!
 */
export function generateCopyableAsciiTree(catEars = false) {
  const WIDTH = 25;
  const center = (s) => {
    const pad = Math.max(0, Math.floor((WIDTH - s.length) / 2));
    return ' '.repeat(pad) + s;
  };

  const topper = catEars
    ? ['/\\_/\\', '( =w= )', '> * <']
    : ['\\ | /', '- * -', '/ | \\'];

  const body = [
    '^',
    '/+\\',
    '/*~*\\',
    '/+o*~+\\',
    '/~*+\\',
    '/*+~o*\\',
    '/+*~o*+~\\',
    '/*o+~*+o~*\\',
    '/+~*o*+~\\',
    '/*+o~*+~o*\\',
    '/+*~o*+~*o+*\\',
    '/*o+~*+o~*+o~*\\',
    '/+~*o+~*o+~*\\',
    '/*+o~*+~o*+~o*\\',
    '/+*~o*+~*o+~*o+*\\',
    '/*o+~*+o~*+o~*+o~*\\',
    '/^^^^^^^^^^^^^^^^^\\',
    '|||',
    '|||',
    '[_____]',
  ];

  const lines = [
    ...topper.map(center),
    ...body.map(center),
    '',
    catEars ? '  > hakimi@xmas:~$ ./tree --cat' : '  > hakimi@xmas:~$ ./tree',
    catEars ? '  Merry Christmas · 本喵祝你平安喜乐 *' : '  Merry Christmas · 愿你今夜闪闪发光 *',
  ];
  return lines.join('\n');
}
