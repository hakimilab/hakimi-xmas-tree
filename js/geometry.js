import * as THREE from 'three';
import {
  RIBBON_VERTEX,
  RIBBON_FRAGMENT,
  TREE_CORE_VERTEX,
  TREE_CORE_FRAGMENT,
  FLOOR_VERTEX,
  FLOOR_FRAGMENT,
  SNOW_SLOPE_VERTEX,
  SNOW_SLOPE_FRAGMENT,
  FIREWORK_VERTEX,
  FIREWORK_FRAGMENT,
  SKY_VERTEX,
  SKY_FRAGMENT,
  SNOW_VERTEX,
  SNOW_FRAGMENT,
} from './shaders.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Botanical Evergreen Tiered Silhouette Profile (v2.2):
 * Sculptural 9-tier stepped pine boughs with crisp dark velvet negative space tucked under each bough!
 */
export const TREE_TIERS = 9;

export function treeOuterRadius(h) {
  const baseEnvelope = Math.pow(1 - h, 0.82) * 2.92 + Math.pow(1 - h, 2.7) * 0.52;
  // Pronounced botanical spruce tier step (wide drooping hem -> deeply pinched recess beneath upper bough!)
  const tierPos = h * TREE_TIERS;
  const fracInTier = tierPos - Math.floor(tierPos); // 0 = wide drooping bottom hem, 1 = pinched top of tier
  const tierFlare = 1.15 - 0.45 * Math.pow(fracInTier, 0.82);
  return Math.max(0.06, baseEnvelope * tierFlare);
}

export const TREE_BASE_Y = -2.92;
export const TREE_HEIGHT = 7.15; // crown around +4.23 (generous star breathing room at top of 3:4 portrait!)
export const TREE_TOP_Y = TREE_BASE_Y + TREE_HEIGHT;

/**
 * Builds TWO perfectly separated Cinema Masterpiece particle clouds (EXACTLY 60,000 particles total!):
 * 1) `foliageGeometry` (48,400 Normal-blended sculpted 9-tier pine boughs with dark velvet negative space!)
 * 2) `sparkleGeometry` (11,600 Additive jewel fairy lights, bright continuous golden spiral beads,
 *    restrained stardust bokeh, and Mode 4 snow globe snowflakes!)
 */
export function buildHeroParticleData(theme) {
  const rand = mulberry32(20261225);

  const FOLIAGE_COUNT = 48400;
  const FAIRY_COUNT = 8000;
  const HALO_COUNT = 1600;
  const GLOBE_SWIRL_COUNT = 2000;
  const SPARKLE_TOTAL = FAIRY_COUNT + HALO_COUNT + GLOBE_SWIRL_COUNT;

  // --- Cloud 1: Lush Sculpted Botanical Pine Foliage (NormalBlending!) ---
  const fPosTree = new Float32Array(FOLIAGE_COUNT * 3);
  const fPosNeb = new Float32Array(FOLIAGE_COUNT * 3);
  const fColors = new Float32Array(FOLIAGE_COUNT * 3);
  const fSizes = new Float32Array(FOLIAGE_COUNT);
  const fPhases = new Float32Array(FOLIAGE_COUNT);
  const fShades = new Float32Array(FOLIAGE_COUNT);
  const fRoleFlags = new Float32Array(FOLIAGE_COUNT);

  function fillNebula(arr, i, radiusBias = 1.0) {
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = (2.8 + Math.pow(rand(), 0.72) * 5.9) * radiusBias;
    const squashY = 0.62 + rand() * 0.25;
    arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    arr[i * 3 + 1] = r * Math.cos(phi) * squashY + 0.55;
    arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }

  for (let i = 0; i < FOLIAGE_COUNT; i += 1) {
    // Area-weighted vertical distribution across 9 distinct sculpted pine bough tiers with dark negative space!
    const uArea = 1.0 - Math.sqrt(1.0 - rand() * 0.992);
    const tier = Math.min(TREE_TIERS - 1, Math.floor(uArea * TREE_TIERS));
    const tierBottomH = tier / TREE_TIERS;
    const tierHeightFrac = 1.0 / TREE_TIERS;
    // Concentrate sprigs into sculpted drooping frond shelves (0..0.74) leaving crisp velvet negative-space gap under each upper tier!
    const localU = Math.pow(rand(), 1.55) * 0.78;
    const h = Math.min(0.992, tierBottomH + localU * tierHeightFrac);

    // Distinct radiating feathery pine bough arms per tier (clear sculpted layered emerald tiers!)
    const boughCount = Math.max(6, Math.round(13 - tier * 0.72));
    const boughIndex = Math.floor(rand() * boughCount);
    const tierTwist = tier * 2.399963; // golden-angle twist so boughs stagger organically!
    const boughCenterAngle = (boughIndex / boughCount) * Math.PI * 2 + tierTwist;

    // Balanced inner pine body (18%) + sculpted protruding bough fronds with velvet dark tier recesses!
    const isInnerFiller = i < FOLIAGE_COUNT * 0.18;
    const alongArm = isInnerFiller ? (0.08 + Math.pow(rand(), 0.70) * 0.60) : Math.pow(rand(), 0.52);
    const armHalfSpread = ((Math.PI * 2) / boughCount) * (isInnerFiller ? 0.48 : (0.44 - 0.20 * alongArm));
    const angle = boughCenterAngle + (rand() - 0.5) * 2.0 * armHalfSpread;

    // Protruding spiky botanical bough profile (tightly cohesive above obsidian floor!)
    const tipSpike = 1.0 + 0.19 * Math.pow(alongArm, 1.65) * (0.65 + 0.35 * Math.sin(boughIndex * 3.7 + tier));
    const rOuter = treeOuterRadius(h);
    const r = rOuter * (isInnerFiller ? alongArm : (0.28 + alongArm * 0.74)) * tipSpike;

    // Sculptural bough droop with clean bottom hem above the midnight obsidian floor (ZERO loose dust below tree!)
    const bottomClean = Math.min(1.0, h / 0.10);
    const droop = Math.pow(alongArm, 1.85) * (0.26 + (1 - h) * 0.34) * (0.20 + 0.80 * bottomClean);
    const tipCurl = Math.pow(Math.max(0, alongArm - 0.80), 2) * 0.45;
    const subTwigY = (rand() - 0.5) * (0.12 + (1 - h) * 0.11) * (1.1 - alongArm * 0.48);
    const rawY = TREE_BASE_Y + h * TREE_HEIGHT - droop + tipCurl + subTwigY;
    const y = Math.max(TREE_BASE_Y + 0.08 + (rand() - 0.5) * 0.05, rawY);
    const rFinal = h < 0.05 ? r * (0.88 + 0.12 * (h / 0.05)) : r;

    fPosTree[i * 3] = Math.cos(angle) * rFinal;
    fPosTree[i * 3 + 1] = y;
    fPosTree[i * 3 + 2] = Math.sin(angle) * rFinal;
    fillNebula(fPosNeb, i, 0.98);

    // Bold 3D pine-tier ambient occlusion: deep dark-emerald recesses vs bright sunlit drooping branch rims!
    const isUnderShadow = isInnerFiller || localU > 0.48 || subTwigY < -0.012;
    const isTopFrost = !isInnerFiller && !isUnderShadow && subTwigY > 0.018 && alongArm > 0.54 && localU < 0.38 && rand() > 0.48;
    const isOuterTip = !isInnerFiller && !isUnderShadow && alongArm > 0.72 && rand() > 0.32;
    if (isInnerFiller) {
      fRoleFlags[i] = 0.03 + alongArm * 0.12;
      fShades[i] = 0.08;
    } else if (isUnderShadow) {
      fRoleFlags[i] = 0.06 + alongArm * 0.18;
      fShades[i] = 0.18 + alongArm * 0.18;
    } else if (isTopFrost) {
      fRoleFlags[i] = 0.85;
      fShades[i] = 0.98;
    } else if (isOuterTip) {
      fRoleFlags[i] = 0.65;
      fShades[i] = 0.90;
    } else {
      const grad = Math.min(1, Math.max(0, (alongArm - 0.15) / 0.85));
      fRoleFlags[i] = grad * 0.55;
      fShades[i] = 0.38 + grad * 0.48;
    }

    fSizes[i] = isInnerFiller
      ? (0.26 + rand() * 0.22) * (0.90 + (1 - h) * 0.24)
      : (0.175 + rand() * 0.185) * (0.88 + (1 - alongArm) * 0.34) * (0.90 + (1 - h) * 0.22);
    fPhases[i] = rand();
  }

  const foliageGeometry = new THREE.BufferGeometry();
  foliageGeometry.setAttribute('position', new THREE.BufferAttribute(fPosTree, 3));
  foliageGeometry.setAttribute('aPosNebula', new THREE.BufferAttribute(fPosNeb, 3));
  foliageGeometry.setAttribute('aColor', new THREE.BufferAttribute(fColors, 3));
  foliageGeometry.setAttribute('aSize', new THREE.BufferAttribute(fSizes, 1));
  foliageGeometry.setAttribute('aPhase', new THREE.BufferAttribute(fPhases, 1));
  foliageGeometry.setAttribute('aShade', new THREE.BufferAttribute(fShades, 1));

  // --- Cloud 2: Additive Jewel Fairy Lights, Garland Sparkles, Bokeh & Mode 4 Globe Snow ---
  const sPosTree = new Float32Array(SPARKLE_TOTAL * 3);
  const sPosNeb = new Float32Array(SPARKLE_TOTAL * 3);
  const sPosGlobe = new Float32Array(SPARKLE_TOTAL * 3);
  const sColors = new Float32Array(SPARKLE_TOTAL * 3);
  const sSizes = new Float32Array(SPARKLE_TOTAL);
  const sPhases = new Float32Array(SPARKLE_TOTAL);
  const sKinds = new Float32Array(SPARKLE_TOTAL);
  const sRoleFlags = new Float32Array(SPARKLE_TOTAL);

  function fillGlobePos(i, swirl = false) {
    const rMax = swirl ? 1.96 : 1.75;
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const r = Math.pow(rand(), 0.48) * rMax;
    const y = -1.2 + v * 2.85;
    const dy = y - 0.35;
    const clampedR = Math.min(r, Math.sqrt(Math.max(0.04, 2.0 * 2.0 - dy * dy)));
    sPosGlobe[i * 3] = Math.cos(theta) * clampedR;
    sPosGlobe[i * 3 + 1] = y;
    sPosGlobe[i * 3 + 2] = Math.sin(theta) * clampedR;
  }

  let idx = 0;

  // 2A) 8,000 Sparkling jewel fairy lights + Sleek Intimate Warm-Gold 3D Spiral Light Garland!
  const GARLAND_TURNS = 5.4;
  const GARLAND_SHARE = 3600;
  for (let i = 0; i < FAIRY_COUNT; i += 1) {
    let h;
    let angle;
    let r;
    let y;
    const isSpiralGarland = i < GARLAND_SHARE;

    if (isSpiralGarland) {
      // Dedicated sparkling warm-gold 3D spiral garland hugging the sculpted emerald boughs intimately!
      const isEcho = i >= GARLAND_SHARE * 0.74;
      const frac = isEcho
        ? (i - GARLAND_SHARE * 0.74) / (GARLAND_SHARE * 0.26)
        : i / (GARLAND_SHARE * 0.74);
      h = 0.05 + frac * 0.89;
      const phaseOffset = isEcho ? 0.95 : 0.35;
      const baseAngle = phaseOffset + frac * Math.PI * 2 * GARLAND_TURNS;
      angle = baseAngle + (rand() - 0.5) * 0.055;
      const sag = Math.sin(baseAngle * 2.0) * 0.055;
      const baseEnv = Math.pow(1 - h, 0.82) * 2.92 + Math.pow(1 - h, 2.7) * 0.52;
      r = Math.max(0.10, baseEnv * (isEcho ? 0.99 : 1.03)) + 0.05 + (rand() - 0.5) * 0.05;
      y = Math.max(TREE_BASE_Y + 0.14, TREE_BASE_Y + h * TREE_HEIGHT - sag - 0.04 + (rand() - 0.5) * 0.04);
    } else {
      // Densely nestled fairy lights tucked across EVERY tier & outer bough sprig!
      const uArea = 1.0 - Math.sqrt(1.0 - rand() * 0.975);
      h = 0.04 + uArea * 0.92;
      const tier = Math.min(TREE_TIERS - 1, Math.floor(h * TREE_TIERS));
      const boughCount = Math.max(6, Math.round(13 - tier * 0.72));
      const boughIdx = Math.floor(rand() * boughCount);
      angle = (boughIdx / boughCount) * Math.PI * 2 + tier * 2.399963 + (rand() - 0.5) * ((Math.PI * 2) / boughCount) * 0.78;
      const radialFrac = 0.62 + Math.pow(rand(), 0.55) * 0.40;
      r = treeOuterRadius(h) * radialFrac;
      const droop = Math.pow(Math.min(1, radialFrac), 1.8) * (0.24 + (1 - h) * 0.32);
      y = Math.max(TREE_BASE_Y + 0.10, TREE_BASE_Y + h * TREE_HEIGHT - droop + (rand() - 0.5) * 0.10);
    }

    sPosTree[idx * 3] = Math.cos(angle) * r;
    sPosTree[idx * 3 + 1] = y;
    sPosTree[idx * 3 + 2] = Math.sin(angle) * r;
    fillNebula(sPosNeb, idx, 1.12);
    fillGlobePos(idx, false);

    if (isSpiralGarland) {
      // Sparkling warm-gold & champagne-white 3D spiral garland beads!
      sRoleFlags[idx] = rand() < 0.72 ? 1.82 : 1.25;
      sSizes[idx] = 0.145 + Math.pow(rand(), 1.25) * 0.21;
      sKinds[idx] = 1.8;
    } else {
      const pick = rand();
      if (pick < 0.44) {
        sRoleFlags[idx] = 1.0; // warm 24k gold
      } else if (pick < 0.66) {
        sRoleFlags[idx] = 1.25; // ivory pearl / blossom light
      } else if (pick < 0.91) {
        sRoleFlags[idx] = 1.50; // vibrant ruby crimson / champagne gold accent
      } else {
        sRoleFlags[idx] = 1.75; // sapphire ice glint
      }
      sSizes[idx] = 0.115 + Math.pow(rand(), 1.5) * 0.19;
      sKinds[idx] = 1.0;
    }
    sPhases[idx] = rand();
    idx += 1;
  }

  // 2B) 2,200 Dreamy ambient stardust & wide snow-skirt bokeh motes (ZERO vertical chimney above star!)
  for (let i = 0; i < HALO_COUNT; i += 1) {
    const isSkirtSwirl = i < HALO_COUNT * 0.42;
    let x;
    let y;
    let z;

    if (isSkirtSwirl) {
      // Subtle twinkling golden/ivory stardust hovering softly around the snowy base
      const t = rand();
      const angle = rand() * Math.PI * 2;
      const r = 2.6 + Math.pow(t, 0.78) * 3.8;
      x = Math.cos(angle) * r;
      z = Math.sin(angle) * r;
      y = TREE_BASE_Y - 0.08 + (1 - t) * 0.78 + (rand() - 0.5) * 0.24;
    } else {
      // Wide graceful atmospheric bokeh surrounding the tree (strictly stays below star peak & wide out!)
      const h = rand() * 0.94;
      const angle = rand() * Math.PI * 2;
      const minR = Math.max(1.55, treeOuterRadius(h) * 1.18);
      const r = minR + Math.pow(rand(), 0.75) * 3.8;
      x = Math.cos(angle) * r;
      z = Math.sin(angle) * r;
      y = TREE_BASE_Y + h * TREE_HEIGHT - 0.15;
    }

    sPosTree[idx * 3] = x;
    sPosTree[idx * 3 + 1] = y;
    sPosTree[idx * 3 + 2] = z;
    fillNebula(sPosNeb, idx, 1.35);
    fillGlobePos(idx, true);

    sRoleFlags[idx] = rand() < 0.62 ? 2.0 : 2.5;
    sSizes[idx] = 0.13 + Math.pow(rand(), 1.5) * 0.24;
    sPhases[idx] = rand();
    sKinds[idx] = 2.0;
    idx += 1;
  }

  // 2C) 2,000 Dedicated Mode 4 Snow Globe vortex snowflakes
  for (let i = 0; i < GLOBE_SWIRL_COUNT; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = 0.3 + rand() * 1.68;
    const y = -1.25 + rand() * 2.95;
    sPosTree[idx * 3] = Math.cos(angle) * r * 2.2;
    sPosTree[idx * 3 + 1] = y * 2.0;
    sPosTree[idx * 3 + 2] = Math.sin(angle) * r * 2.2;

    fillNebula(sPosNeb, idx, 1.15);
    sPosGlobe[idx * 3] = Math.cos(angle) * r;
    sPosGlobe[idx * 3 + 1] = y;
    sPosGlobe[idx * 3 + 2] = Math.sin(angle) * r;

    sRoleFlags[idx] = 3.0;
    sSizes[idx] = 0.14 + Math.pow(rand(), 1.3) * 0.28;
    sPhases[idx] = rand();
    sKinds[idx] = 3.0;
    idx += 1;
  }

  const sparkleGeometry = new THREE.BufferGeometry();
  sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sPosTree, 3));
  sparkleGeometry.setAttribute('aPosNebula', new THREE.BufferAttribute(sPosNeb, 3));
  sparkleGeometry.setAttribute('aPosGlobe', new THREE.BufferAttribute(sPosGlobe, 3));
  sparkleGeometry.setAttribute('aColor', new THREE.BufferAttribute(sColors, 3));
  sparkleGeometry.setAttribute('aSize', new THREE.BufferAttribute(sSizes, 1));
  sparkleGeometry.setAttribute('aPhase', new THREE.BufferAttribute(sPhases, 1));
  sparkleGeometry.setAttribute('aKind', new THREE.BufferAttribute(sKinds, 1));

  const heroData = {
    foliageGeometry,
    sparkleGeometry,
    fRoleFlags,
    sRoleFlags,
    count: FOLIAGE_COUNT + SPARKLE_TOTAL,
  };
  recolorHeroParticles(heroData, theme);
  return heroData;
}

export function recolorHeroParticles(heroData, theme) {
  const rand = mulberry32(20261225);
  const cInner = new THREE.Color(theme.needlesInner);
  const cMid = new THREE.Color(theme.needlesMid);
  const cTip = new THREE.Color(theme.needlesTip);
  const cFrost = new THREE.Color(theme.frostTint || '#ffffff');
  const cWarm = new THREE.Color(theme.garlandWarm);
  const cIce = new THREE.Color(theme.garlandIce);
  const cAccent = new THREE.Color(theme.garlandAccent);
  const cBonus = new THREE.Color(theme.garlandBonus || theme.garlandIce);
  const cSnow = new THREE.Color(theme.snowTint);
  const tmp = new THREE.Color();

  // 1) Recolor Normal-blended foliage cloud
  const fAttr = heroData.foliageGeometry.getAttribute('aColor');
  const fArr = fAttr.array;
  const fFlags = heroData.fRoleFlags;
  for (let i = 0; i < fFlags.length; i += 1) {
    const f = fFlags[i];
    if (f > 0.80) {
      // Snow-frosted pine ridge (bright white-snow on Hakimi, crisp emerald-frost on Emerald!)
      const frostMix = theme.id === 'hakimi' ? 0.82 : 0.42;
      tmp.copy(cTip).lerp(cFrost, frostMix).multiplyScalar(0.92 + rand() * 0.24);
    } else if (f > 0.60) {
      // Bright outer branch tip
      const tipMix = theme.id === 'hakimi' ? 0.42 : 0.16;
      tmp.copy(cTip).lerp(cFrost, tipMix).multiplyScalar(0.90 + rand() * 0.26);
    } else {
      const t = f / 0.55;
      if (t < 0.55) tmp.copy(cInner).lerp(cMid, t / 0.55);
      else tmp.copy(cMid).lerp(cTip, (t - 0.55) / 0.45);
      tmp.multiplyScalar(0.84 + rand() * 0.34);
    }
    fArr[i * 3] = tmp.r;
    fArr[i * 3 + 1] = tmp.g;
    fArr[i * 3 + 2] = tmp.b;
  }
  fAttr.needsUpdate = true;

  // 2) Recolor Additive sparkle / fairy-light / 3D spiral garland cloud
  const cRibbonA = new THREE.Color(theme.ribbonA || '#ffbe42');
  const sAttr = heroData.sparkleGeometry.getAttribute('aColor');
  const sArr = sAttr.array;
  const sFlags = heroData.sRoleFlags;
  for (let i = 0; i < sFlags.length; i += 1) {
    const f = sFlags[i];
    if (f < 1.12) tmp.copy(cWarm);
    else if (f < 1.38) tmp.copy(cIce);
    else if (f < 1.62) tmp.copy(cAccent);
    else if (f < 1.78) tmp.copy(cBonus);
    else if (f < 1.95) tmp.copy(cRibbonA);
    else if (f < 2.25) tmp.copy(cWarm);
    else if (f < 2.75) tmp.copy(cIce).lerp(cWarm, 0.45);
    else tmp.copy(cSnow);

    sArr[i * 3] = tmp.r;
    sArr[i * 3 + 1] = tmp.g;
    sArr[i * 3 + 2] = tmp.b;
  }
  sAttr.needsUpdate = true;
}

/**
 * Twin Continuous Warm-Gold 3D Spiral Light Ribbons sweeping cleanly around the sculpted pine tiers!
 * Smooth envelope path guarantees continuous glowing readability even at 225px thumbnail scale!
 */
export function buildSilkRibbons(theme) {
  const group = new THREE.Group();
  const materials = [];

  const configs = [
    // Primary continuous sweeping 24k-gold light ribbon hugging the sculpted pine boughs cleanly!
    { phase: 0.35, turns: 5.4, width: 0.102, radMul: 1.03, offset: 0.05, opacity: 0.88 },
    // Delicate champagne-gold echo ribbon adding silky 3D depth
    { phase: 0.95, turns: 5.4, width: 0.052, radMul: 0.99, offset: 0.03, opacity: 0.52 },
  ];

  for (const cfg of configs) {
    const segs = 420;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const h = 0.05 + t * 0.89;
      const angle = cfg.phase + t * Math.PI * 2 * cfg.turns;
      const sag = Math.sin(angle * 2.0) * 0.055;
      const baseEnv = Math.pow(1 - h, 0.82) * 2.92 + Math.pow(1 - h, 2.7) * 0.52;
      const r = Math.max(0.10, baseEnv * cfg.radMul) + cfg.offset;
      const y = Math.max(TREE_BASE_Y + 0.14, TREE_BASE_Y + h * TREE_HEIGHT - sag - 0.04);
      const endTaper = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.45);
      const halfW = cfg.width * (1 - t * 0.40) * endTaper;

      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      const nLen = Math.hypot(nx, 0.25, nz) || 1;
      const nnx = nx / nLen;
      const nny = 0.25 / nLen;
      const nnz = nz / nLen;

      positions.push(nx * r, y - halfW, nz * r);
      positions.push(nx * r, y + halfW, nz * r);
      normals.push(nnx, nny, nnz, nnx, nny, nnz);
      uvs.push(t, 0, t, 1);

      if (i < segs) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      vertexShader: RIBBON_VERTEX,
      fragmentShader: RIBBON_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(theme.ribbonA) },
        uColorB: { value: new THREE.Color(theme.ribbonB) },
        uOpacity: { value: cfg.opacity },
      },
    });
    materials.push({ mat, baseOpacity: cfg.opacity });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    group.add(mesh);
  }

  return { group, materials };
}

/**
 * Deep stepped inner shadow-evergreen core (sits inside the jagged pine tiers at 0.56*r
 * so dark sky gaps never leak through, while the ragged pine boughs define 100% of the silhouette!).
 */
export function buildTreeCoreGlow(theme) {
  const segsY = 64;
  const profile = [];
  for (let i = 0; i <= segsY; i += 1) {
    const h = i / segsY;
    const r = Math.max(0.02, treeOuterRadius(h) * 0.48);
    const y = TREE_BASE_Y + h * TREE_HEIGHT + 0.12 * (1 - h);
    profile.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(profile, 32);
  const mat = new THREE.ShaderMaterial({
    vertexShader: TREE_CORE_VERTEX,
    fragmentShader: TREE_CORE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.FrontSide,
    uniforms: {
      uColorInner: { value: new THREE.Color(theme.coreInner || theme.needlesInner) },
      uColorMid: { value: new THREE.Color(theme.coreMid || theme.needlesMid) },
      uColorGlow: { value: new THREE.Color(theme.coreGlow || theme.needlesTip) },
      uOpacity: { value: 0.45 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  return { mesh, mat };
}

/**
 * 140 Glossy jeweled glass baubles nestled deep & outer inside the drooping pine boughs.
 */
export function buildOrnamentsAndGifts(theme) {
  const rand = mulberry32(88425);
  const group = new THREE.Group();

  const BAUBLE_COUNT = 148;
  const baubleGeo = new THREE.SphereGeometry(0.114, 22, 16);
  const baubleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.88,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.75,
    emissive: 0x261408,
    emissiveIntensity: 0.28,
  });
  const baubles = new THREE.InstancedMesh(baubleGeo, baubleMat, BAUBLE_COUNT);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const baubleTreePos = [];
  const baubleNebulaPos = [];
  const baubleColorIndices = [];

  for (let i = 0; i < BAUBLE_COUNT; i += 1) {
    const uArea = 1.0 - Math.sqrt(1.0 - rand() * 0.94);
    const h = 0.065 + uArea * 0.82;
    const angle = i * 2.39996 + (rand() - 0.5) * 0.34;
    const r = treeOuterRadius(h) * (0.72 + rand() * 0.22);
    const droop = 0.20 * (1 - h * 0.55);
    const y = Math.max(TREE_BASE_Y + 0.06, TREE_BASE_Y + h * TREE_HEIGHT - droop);
    const scale = (0.56 + rand() * 0.72) * (1.0 - h * 0.34);

    baubleTreePos.push({ x: Math.cos(angle) * r, y, z: Math.sin(angle) * r, scale });
    const nr = 3.2 + rand() * 4.5;
    const nt = rand() * Math.PI * 2;
    const np = Math.acos(2 * rand() - 1);
    baubleNebulaPos.push({
      x: nr * Math.sin(np) * Math.cos(nt),
      y: nr * Math.cos(np) * 0.62 + 0.55,
      z: nr * Math.sin(np) * Math.sin(nt),
    });

    dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    baubles.setMatrixAt(i, dummy.matrix);

    const ci = Math.floor(rand() * theme.ornamentColors.length);
    baubleColorIndices.push(ci);
    c.set(theme.ornamentColors[ci]);
    baubles.setColorAt(i, c);
  }
  baubles.instanceMatrix.needsUpdate = true;
  if (baubles.instanceColor) baubles.instanceColor.needsUpdate = true;
  baubles.renderOrder = 3;
  group.add(baubles);

  const giftGroup = new THREE.Group();
  giftGroup.visible = false;
  group.add(giftGroup);

  function updateTheme(nextTheme) {
    for (let i = 0; i < BAUBLE_COUNT; i += 1) {
      c.set(nextTheme.ornamentColors[baubleColorIndices[i] % nextTheme.ornamentColors.length]);
      baubles.setColorAt(i, c);
    }
    if (baubles.instanceColor) baubles.instanceColor.needsUpdate = true;
  }

  function updateMorph(nebulaFactor, globeFactor) {
    const scaleFade = Math.max(0, 1 - globeFactor * 1.45);
    const baubleScaleFade = scaleFade * (1 - nebulaFactor * 0.52);
    baubles.visible = baubleScaleFade > 0.04;
    if (!baubles.visible) return;
    for (let i = 0; i < BAUBLE_COUNT; i += 1) {
      const tp = baubleTreePos[i];
      const np = baubleNebulaPos[i];
      const x = THREE.MathUtils.lerp(tp.x, np.x, nebulaFactor);
      const y = THREE.MathUtils.lerp(tp.y, np.y, nebulaFactor);
      const z = THREE.MathUtils.lerp(tp.z, np.z, nebulaFactor);
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(Math.max(0.001, tp.scale * baubleScaleFade));
      dummy.updateMatrix();
      baubles.setMatrixAt(i, dummy.matrix);
    }
    baubles.instanceMatrix.needsUpdate = true;
  }

  return { group, baubles, giftGroup, updateTheme, updateMorph };
}

/**
 * Sleek Luminous Wire-Neon Starlight Topper (airy fine warm-gold starlight, NOT a chunky thick icon!)
 * + Crisp Glowing Pearl-Pink Cat-Ear Crown!
 */
export function buildStarTopper(theme) {
  const group = new THREE.Group();
  group.position.y = TREE_TOP_Y + 0.30;

  const starMesh = new THREE.Group();
  group.add(starMesh);

  // Outer sleek airy 5-point luminous neon-gold starlight wire loop (graceful slender proportions!)
  const points = 5;
  const outerPts = [];
  for (let i = 0; i <= points * 2; i += 1) {
    const idx = i % (points * 2);
    const isOuter = idx % 2 === 0;
    const r = isOuter ? 0.62 : 0.18;
    const a = (idx / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    outerPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  const outerCurve = new THREE.CatmullRomCurve3(outerPts, true, 'catmullrom', 0.08);
  const wireMat = new THREE.MeshBasicMaterial({
    color: theme.starCore,
    transparent: true,
    opacity: 0.96,
  });
  const outerWire = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 128, 0.024, 10, true), wireMat);
  starMesh.add(outerWire);

  // Delicate secondary golden ribbon-halo trace rotated slightly for hand-drawn neon-star artistry!
  const haloPts = [];
  for (let i = 0; i <= points * 2; i += 1) {
    const idx = i % (points * 2);
    const isOuter = idx % 2 === 0;
    const r = isOuter ? 0.56 : 0.16;
    const a = (idx / (points * 2)) * Math.PI * 2 + Math.PI / 2 + 0.05;
    haloPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, (isOuter ? 0.025 : -0.025)));
  }
  const haloCurve = new THREE.CatmullRomCurve3(haloPts, true, 'catmullrom', 0.18);
  const haloWireMat = new THREE.MeshBasicMaterial({
    color: theme.starHalo,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  starMesh.add(new THREE.Mesh(new THREE.TubeGeometry(haloCurve, 128, 0.014, 8, true), haloWireMat));

  // Sleek sparkling faceted crystal heart core at the center of the starlight!
  const starMat = new THREE.MeshStandardMaterial({
    color: theme.starCore,
    emissive: theme.starHalo,
    emissiveIntensity: 1.15,
    metalness: 0.82,
    roughness: 0.12,
  });
  const crystalCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), starMat);
  crystalCore.scale.set(0.85, 1.12, 0.62);
  starMesh.add(crystalCore);

  // Purely circular feathered 512x512 optical starlight flare fading strictly to alpha=0 by r <= 0.45 (ZERO quad box!)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 512;
  glowCanvas.height = 512;
  const gctx = glowCanvas.getContext('2d');
  const cx = 256;
  const cy = 256;
  const maxR = 230;
  const grad = gctx.createRadialGradient(cx, cy, 3, cx, cy, maxR);
  grad.addColorStop(0, 'rgba(255,255,245,0.95)');
  grad.addColorStop(0.14, 'rgba(255,236,178,0.58)');
  grad.addColorStop(0.42, 'rgba(255,198,112,0.18)');
  grad.addColorStop(0.75, 'rgba(255,176,84,0.04)');
  grad.addColorStop(1, 'rgba(255,176,84,0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 512, 512);

  const drawRay = (angleRad, len, halfThick, alpha) => {
    gctx.save();
    gctx.translate(cx, cy);
    gctx.rotate(angleRad);
    const rg = gctx.createLinearGradient(-len, 0, len, 0);
    rg.addColorStop(0, 'rgba(255,254,244,0)');
    rg.addColorStop(0.20, `rgba(255,250,224,${alpha * 0.28})`);
    rg.addColorStop(0.5, `rgba(255,254,244,${alpha})`);
    rg.addColorStop(0.80, `rgba(255,250,224,${alpha * 0.28})`);
    rg.addColorStop(1, 'rgba(255,254,244,0)');
    gctx.fillStyle = rg;
    gctx.beginPath();
    gctx.moveTo(-len, 0);
    gctx.quadraticCurveTo(0, -halfThick, len, 0);
    gctx.quadraticCurveTo(0, halfThick, -len, 0);
    gctx.fill();
    gctx.restore();
  };
  drawRay(0, 224, 5.5, 0.90);
  drawRay(Math.PI / 2, 224, 5.5, 0.90);
  drawRay(Math.PI / 4, 155, 3.5, 0.48);
  drawRay(-Math.PI / 4, 155, 3.5, 0.48);

  // Enforce guaranteed circular zero-alpha outer mask so NO rectangular sprite corner can ever appear!
  gctx.globalCompositeOperation = 'destination-in';
  const maskGrad = gctx.createRadialGradient(cx, cy, maxR * 0.55, cx, cy, maxR);
  maskGrad.addColorStop(0, 'rgba(255,255,255,1)');
  maskGrad.addColorStop(1, 'rgba(255,255,255,0)');
  gctx.fillStyle = maskGrad;
  gctx.fillRect(0, 0, 512, 512);
  gctx.globalCompositeOperation = 'source-over';

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: theme.starHalo,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(2.75, 2.75, 1);
  group.add(glowSprite);

  // Crisp luminous pearl-white + vivid rose-pink 🐱 Hakimi Cat-Ear Star Crown (ZERO bloom washout!)
  const catCrown = new THREE.Group();
  catCrown.visible = false;

  const earOuterMat = new THREE.MeshStandardMaterial({
    color: 0xfff5fb,
    emissive: 0xffb2dc,
    emissiveIntensity: 0.34,
    metalness: 0.14,
    roughness: 0.22,
    envMapIntensity: 0.65,
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0xff3b96,
    emissive: 0xd9267c,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.04,
    envMapIntensity: 0.3,
  });
  const hoopMat = new THREE.MeshStandardMaterial({
    color: 0xffeff8,
    emissive: theme.starHalo,
    emissiveIntensity: 0.38,
    metalness: 0.62,
    roughness: 0.18,
    envMapIntensity: 0.85,
  });

  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.024, 12, 46, Math.PI * 1.16), hoopMat);
  haloRing.rotation.z = -Math.PI * 0.08;
  haloRing.position.set(0, 0.02, -0.02);
  catCrown.add(haloRing);

  const makeEar = (side) => {
    const earShape = new THREE.Shape();
    earShape.moveTo(0, 0);
    earShape.quadraticCurveTo(side * 0.07, 0.40, side * 0.25, 0.48);
    earShape.quadraticCurveTo(side * 0.39, 0.24, side * 0.27, -0.02);
    earShape.closePath();
    const earGeo = new THREE.ExtrudeGeometry(earShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    earGeo.center();
    const earOuter = new THREE.Mesh(earGeo, earOuterMat);
    earOuter.position.set(side * 0.38, 0.42, 0.01);
    earOuter.rotation.z = side * -0.18;

    const innerGeo = earGeo.clone();
    innerGeo.scale(0.58, 0.56, 0.9);
    const earInner = new THREE.Mesh(innerGeo, earInnerMat);
    earInner.position.set(earOuter.position.x + side * 0.008, earOuter.position.y - 0.024, 0.036);
    earInner.rotation.copy(earOuter.rotation);

    return [earOuter, earInner];
  };
  catCrown.add(...makeEar(-1), ...makeEar(1));

  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 12), starMat);
  bell.position.set(0, -0.40, 0.08);
  catCrown.add(bell);

  group.add(catCrown);

  function updateTheme(nextTheme) {
    starMat.color.set(nextTheme.starCore);
    starMat.emissive.set(nextTheme.starHalo);
    wireMat.color.set(nextTheme.starCore);
    haloWireMat.color.set(nextTheme.starHalo);
    glowMat.color.set(nextTheme.starHalo);
    hoopMat.emissive.set(nextTheme.starHalo);
  }

  return { group, starMesh, glowSprite, catCrown, updateTheme };
}

/**
 * Rolling Moonlit Winter Snow Hill:
 * Gently arches as a curved alpine hilltop covering ONLY the bottom ~20–24% of the portrait frame,
 * leaving 76–80% deep starry night sky + fireworks behind the entire glowing Christmas tree!
 */
export function buildSnowLandscape(theme) {
  const geo = new THREE.PlaneGeometry(46, 30, 84, 56);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);

    // Gentle picturesque hilltop crest directly under the tree, curving smoothly DOWN in back so horizon stays low (~22% height)!
    const centerHill = Math.exp(-r * r * 0.055) * 0.34;
    // Soft side rolling snowdrifts creating an organic curved hill horizon (NOT a straight flat ruler line!)
    const sideHills = Math.sin(x * 0.22 - 0.5) * 0.32 + Math.cos(x * 0.13 + z * 0.12) * 0.22;
    const backRollOff = -Math.max(0, -z - 2.2) * 0.16;
    const frontSlope = -Math.max(0, z - 2.6) * 0.095;

    const y = centerHill + backRollOff + frontSlope + sideHills * Math.min(1, r / 3.8);
    pos.setY(i, y);
  }
  geo.computeVertexNormals();

  const mat = new THREE.ShaderMaterial({
    vertexShader: SNOW_SLOPE_VERTEX,
    fragmentShader: SNOW_SLOPE_FRAGMENT,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSnowBase: { value: new THREE.Color(theme.snowBase) },
      uSnowHighlight: { value: new THREE.Color(theme.snowHighlight) },
      uSnowShadow: { value: new THREE.Color(theme.snowShadow) },
      uBounce: { value: new THREE.Color(theme.snowBounce) },
      uBounceAccent: { value: new THREE.Color(theme.snowBounceAccent) },
      uHorizonSky: { value: new THREE.Color(theme.bgHorizon) },
      uOpacity: { value: 1.0 },
    },
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = TREE_BASE_Y - 0.62;
  mesh.renderOrder = 0;

  function updateTheme(nextTheme) {
    mat.uniforms.uSnowBase.value.set(nextTheme.snowBase);
    mat.uniforms.uSnowHighlight.value.set(nextTheme.snowHighlight);
    mat.uniforms.uSnowShadow.value.set(nextTheme.snowShadow);
    mat.uniforms.uBounce.value.set(nextTheme.snowBounce);
    mat.uniforms.uBounceAccent.value.set(nextTheme.snowBounceAccent);
    mat.uniforms.uHorizonSky.value.set(nextTheme.bgHorizon);
  }

  return { mesh, mat, updateTheme };
}

/**
 * 3 Tasteful Distant Night-Sky Fireworks blooming behind the upper tree.
 */
export function buildFireworks(theme) {
  const rand = mulberry32(20261231);

  const BURSTS = [
    // Upper-left hero golden chrysanthemum burst (bright crisp champagne-gold trails visible at 225px!)
    { origin: [-4.05, 4.95, -9.8], radius: 2.32, rays: 76, trailSteps: 22, cycleOffset: 0.44, role: 0 },
    // Upper-right vibrant champagne-gold peony burst (aligned phase so BOTH upper bursts sparkle brightly!)
    { origin: [4.15, 4.75, -10.0], radius: 2.12, rays: 70, trailSteps: 22, cycleOffset: 0.47, role: 1 },
    // Mid-left crisp frost-blue secondary burst
    { origin: [-4.50, 2.15, -10.8], radius: 1.50, rays: 52, trailSteps: 18, cycleOffset: 0.38, role: 2 },
  ];

  let totalPts = 0;
  for (const b of BURSTS) totalPts += b.rays * b.trailSteps;

  const pos = new Float32Array(totalPts * 3);
  const origins = new Float32Array(totalPts * 3);
  const dirs = new Float32Array(totalPts * 3);
  const trailFracs = new Float32Array(totalPts);
  const cycleOffsets = new Float32Array(totalPts);
  const radii = new Float32Array(totalPts);
  const colors = new Float32Array(totalPts * 3);
  const seeds = new Float32Array(totalPts);
  const roles = new Uint8Array(totalPts);

  let idx = 0;
  for (const b of BURSTS) {
    for (let r = 0; r < b.rays; r += 1) {
      const yDir = 1 - (r / Math.max(1, b.rays - 1)) * 2;
      const radXY = Math.sqrt(Math.max(0, 1 - yDir * yDir));
      const theta = r * 2.399963 + (rand() - 0.5) * 0.24;
      const dx = Math.cos(theta) * radXY + (rand() - 0.5) * 0.12;
      const dy = yDir + (rand() - 0.5) * 0.12;
      const dz = (Math.sin(theta) * radXY) * 0.42;
      const len = Math.hypot(dx, dy, dz) || 1;
      const speedJitter = 0.74 + rand() * 0.34;
      const raySeed = rand();

      for (let s = 0; s < b.trailSteps; s += 1) {
        const tf = s / Math.max(1, b.trailSteps - 1);
        pos[idx * 3] = b.origin[0];
        pos[idx * 3 + 1] = b.origin[1];
        pos[idx * 3 + 2] = b.origin[2];

        origins[idx * 3] = b.origin[0];
        origins[idx * 3 + 1] = b.origin[1];
        origins[idx * 3 + 2] = b.origin[2];

        dirs[idx * 3] = (dx / len) * speedJitter;
        dirs[idx * 3 + 1] = (dy / len) * speedJitter;
        dirs[idx * 3 + 2] = (dz / len) * speedJitter;

        trailFracs[idx] = tf;
        cycleOffsets[idx] = b.cycleOffset;
        radii[idx] = b.radius;
        seeds[idx] = raySeed + tf * 0.3;
        roles[idx] = b.role;
        idx += 1;
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aOrigin', new THREE.BufferAttribute(origins, 3));
  geo.setAttribute('aDir', new THREE.BufferAttribute(dirs, 3));
  geo.setAttribute('aTrailFrac', new THREE.BufferAttribute(trailFracs, 1));
  geo.setAttribute('aCycleOffset', new THREE.BufferAttribute(cycleOffsets, 1));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4.5, -11), 16);

  function updateTheme(nextTheme) {
    const c0 = new THREE.Color(nextTheme.fwPrimary || '#ffdf88');
    const c1 = new THREE.Color(nextTheme.fwSecondary || '#ffd0e0');
    const c2 = new THREE.Color(nextTheme.fwTertiary || '#8ce0ff');
    const colAttr = geo.getAttribute('aColor');
    const arr = colAttr.array;
    for (let i = 0; i < roles.length; i += 1) {
      const c = roles[i] === 0 ? c0 : roles[i] === 1 ? c1 : c2;
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    colAttr.needsUpdate = true;
  }
  updateTheme(theme);

  const mat = new THREE.ShaderMaterial({
    vertexShader: FIREWORK_VERTEX,
    fragmentShader: FIREWORK_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uOpacity: { value: 0.92 },
    },
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 1;
  return { points, mat, updateTheme };
}

export function buildFloorMirror(theme) {
  const geo = new THREE.PlaneGeometry(24, 24);
  const mat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uGlow: { value: new THREE.Color(theme.floorGlow) },
      uAccent: { value: new THREE.Color(theme.floorAccent) },
      uOpacity: { value: 0.0 },
      uGlobeMode: { value: 0.0 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = TREE_BASE_Y - 0.74;
  return { mesh, mat };
}

export function buildSkyDome(theme) {
  const geo = new THREE.SphereGeometry(56, 36, 28);
  const mat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new THREE.Color(theme.bgTop) },
      uMid: { value: new THREE.Color(theme.bgMid) },
      uHorizon: { value: new THREE.Color(theme.bgHorizon) },
      uAuroraA: { value: new THREE.Color(theme.auroraA) },
      uAuroraB: { value: new THREE.Color(theme.auroraB) },
    },
  });
  return { mesh: new THREE.Mesh(geo, mat), mat };
}

export function buildAmbientSnow(theme) {
  const rand = mulberry32(55118);
  const CRISP_COUNT = 1300;
  const BOKEH_COUNT = 120; // Trimmed ~65% so night sky stays crisp, dark, and jewel-like!
  const COUNT = CRISP_COUNT + BOKEH_COUNT;

  const pos = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT);
  const speed = new Float32Array(COUNT);
  const layer = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i += 1) {
    const isBokeh = i >= CRISP_COUNT;
    if (isBokeh) {
      const isFront = rand() > 0.45;
      pos[i * 3] = (rand() - 0.5) * 18;
      pos[i * 3 + 1] = rand() * 16 - 5;
      pos[i * 3 + 2] = isFront ? (3.5 + rand() * 5.2) : (-4.5 - rand() * 7.5);
      size[i] = 0.48 + Math.pow(rand(), 1.35) * 1.15;
      speed[i] = 0.16 + rand() * 0.28;
      layer[i] = 1.0;
    } else {
      pos[i * 3] = (rand() - 0.5) * 26;
      pos[i * 3 + 1] = rand() * 21 - 6;
      pos[i * 3 + 2] = (rand() - 0.5) * 24;
      size[i] = 0.055 + Math.pow(rand(), 2.0) * 0.19;
      speed[i] = 0.36 + rand() * 0.72;
      layer[i] = 0.0;
    }
    phase[i] = rand();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aLayer', new THREE.BufferAttribute(layer, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: SNOW_VERTEX,
    fragmentShader: SNOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uColor: { value: new THREE.Color(theme.snowTint) },
      uBokehWarm: { value: new THREE.Color(theme.bokehWarm || '#ffe094') },
      uBokehFade: { value: 1.0 },
    },
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = 6;
  return { points, mat };
}

export function buildAsciiSamplePoints() {
  const rand = mulberry32(314159);
  const pts = [];
  const TIERS = 10;

  for (let i = 0; i < 2400; i += 1) {
    const tier = Math.floor(rand() * TIERS);
    const h = Math.min(0.99, tier / TIERS + Math.pow(rand(), 0.8) * (1.2 / TIERS));
    const boughs = Math.max(5, Math.round(11 - tier * 0.58));
    const bIdx = Math.floor(rand() * boughs);
    const angle = (bIdx / boughs) * Math.PI * 2 + tier * 1.37 + (rand() - 0.5) * 0.45;
    const radial = 0.32 + Math.pow(rand(), 0.65) * 0.72;
    const r = treeOuterRadius(h) * radial;
    const y = TREE_BASE_Y + h * TREE_HEIGHT - radial * radial * 0.25;
    pts.push({
      x: Math.cos(angle) * r,
      y,
      z: Math.sin(angle) * r,
      kind: 'needle',
      phase: rand(),
    });
  }

  for (let i = 0; i < 220; i += 1) {
    const h = 0.05 + (i / 220) * 0.9;
    const angle = h * Math.PI * 2 * 7.4;
    const r = treeOuterRadius(h) * 1.01;
    pts.push({
      x: Math.cos(angle) * r,
      y: TREE_BASE_Y + h * TREE_HEIGHT,
      z: Math.sin(angle) * r,
      kind: 'light',
      phase: rand(),
      colorIdx: i % 4,
    });
  }

  for (let i = 0; i < 120; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = rand() * 0.32;
    pts.push({
      x: Math.cos(angle) * r,
      y: TREE_BASE_Y - 0.1 - rand() * 0.65,
      z: Math.sin(angle) * r,
      kind: 'trunk',
      phase: rand(),
    });
  }

  return pts;
}
