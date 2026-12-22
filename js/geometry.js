import * as THREE from 'three';
import {
  RIBBON_VERTEX,
  RIBBON_FRAGMENT,
  TREE_CORE_VERTEX,
  TREE_CORE_FRAGMENT,
  FLOOR_VERTEX,
  FLOOR_FRAGMENT,
  SKY_VERTEX,
  SKY_FRAGMENT,
  SNOW_VERTEX,
  SNOW_FRAGMENT,
} from './shaders.js';

// Deterministic PRNG so screenshots and art direction stay reproducible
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
 * Slender, graceful evergreen silhouette profile:
 * height fraction h in [0, 1] -> outer radius.
 * Tall luxury proportions (~3.3:1) with slight graceful flare at the skirt.
 */
export function treeOuterRadius(h) {
  const tapered = Math.pow(1 - h, 0.88) * 2.52;
  const skirtFlare = Math.pow(1 - h, 3.2) * 0.42;
  return Math.max(0.05, tapered + skirtFlare);
}

export const TREE_BASE_Y = -3.3;
export const TREE_HEIGHT = 7.75; // crown around +4.45
export const TREE_TOP_Y = TREE_BASE_Y + TREE_HEIGHT;

/**
 * Builds the 20,000+ particle hero cloud with morph targets for:
 * - Tree (position)
 * - Nebula 360° Explosion (aPosNebula)
 * - Snow Globe Swirling Blizzard (aPosGlobe)
 */
export function buildHeroParticleData(theme) {
  const rand = mulberry32(20261224);

  const NEEDLE_COUNT = 15200;
  const FAIRY_COUNT = 1750;
  const HALO_COUNT = 1250;
  const GLOBE_SWIRL_COUNT = 1800;
  const TOTAL = NEEDLE_COUNT + FAIRY_COUNT + HALO_COUNT + GLOBE_SWIRL_COUNT;

  const posTree = new Float32Array(TOTAL * 3);
  const posNebula = new Float32Array(TOTAL * 3);
  const posGlobe = new Float32Array(TOTAL * 3);
  const colors = new Float32Array(TOTAL * 3);
  const sizes = new Float32Array(TOTAL);
  const phases = new Float32Array(TOTAL);
  const kinds = new Float32Array(TOTAL);
  const roleFlags = new Float32Array(TOTAL); // for fast theme recoloring

  const cInner = new THREE.Color(theme.needlesInner);
  const cMid = new THREE.Color(theme.needlesMid);
  const cTip = new THREE.Color(theme.needlesTip);
  const cWarm = new THREE.Color(theme.garlandWarm);
  const cIce = new THREE.Color(theme.garlandIce);
  const cAccent = new THREE.Color(theme.garlandAccent);
  const cSnow = new THREE.Color(theme.snowTint);
  const tmpColor = new THREE.Color();

  const TIERS = 10;

  function assignNebula(i, radiusBias = 1.0) {
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    // Layered spiral galaxy shell so Polaroids sit gracefully inside the nebula
    const r = (2.8 + Math.pow(rand(), 0.72) * 5.8) * radiusBias;
    const squashY = 0.62 + rand() * 0.25;
    posNebula[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    posNebula[i * 3 + 1] = r * Math.cos(phi) * squashY + 0.55;
    posNebula[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }

  function assignGlobePos(i, swirl = false) {
    const rMax = swirl ? 1.96 : 1.75;
    const u = rand();
    const v = rand();
    const theta = u * Math.PI * 2;
    const r = Math.pow(rand(), 0.48) * rMax;
    const y = -1.2 + v * 2.85;
    const dy = y - 0.35;
    const clampedR = Math.min(r, Math.sqrt(Math.max(0.04, 2.0 * 2.0 - dy * dy)));
    posGlobe[i * 3] = Math.cos(theta) * clampedR;
    posGlobe[i * 3 + 1] = y;
    posGlobe[i * 3 + 2] = Math.sin(theta) * clampedR;
  }

  let idx = 0;

  // 1) Tiered scalloped pine needle clusters (golden spiral + botanical droop)
  for (let i = 0; i < NEEDLE_COUNT; i += 1) {
    const tier = Math.floor(rand() * TIERS);
    const tierStart = tier / TIERS;
    const tierSpan = (1 / TIERS) * 1.28;
    const localU = Math.pow(rand(), 0.76);
    const h = Math.min(0.992, tierStart + localU * tierSpan);

    // Golden-angle spiral + distinct radiating scalloped boughs per tier
    const boughCount = Math.max(5, Math.round(11 - tier * 0.58));
    const boughIndex = Math.floor(rand() * boughCount);
    const tierTwist = tier * 1.37;
    const angleBase = (boughIndex / boughCount) * Math.PI * 2 + tierTwist;
    const spreadAngle = (rand() - 0.5) * ((Math.PI * 2) / boughCount) * 0.92;
    const angle = angleBase + spreadAngle;

    const scallop = 0.78 + 0.28 * Math.cos(spreadAngle * boughCount * 0.5);
    const outerR = treeOuterRadius(h) * scallop;
    // Concentrate needles densely on outer silhouette & subtle inner core for volume
    const radialMix = rand() < 0.24 ? rand() * 0.62 : 0.56 + Math.pow(rand(), 0.58) * 0.48;
    const r = outerR * radialMix;

    // Botanical downward droop at branch tips + slight upturned curl
    const droop = radialMix * radialMix * (0.28 + (1 - h) * 0.34);
    const curl = Math.pow(Math.max(0, radialMix - 0.72), 2) * 0.42;
    const jitterY = (rand() - 0.5) * (0.14 + (1 - h) * 0.14);
    const y = TREE_BASE_Y + h * TREE_HEIGHT - droop + curl + jitterY;

    posTree[idx * 3] = Math.cos(angle) * r;
    posTree[idx * 3 + 1] = y;
    posTree[idx * 3 + 2] = Math.sin(angle) * r;

    assignNebula(idx, 1.0);
    assignGlobePos(idx, false);

    // Rich botanical color gradient: deep shadow interior -> emerald mid -> soft luminous frost/gold tips
    const tipAmt = Math.min(1, Math.max(0, (radialMix - 0.42) / 0.58));
    if (tipAmt < 0.65) {
      tmpColor.copy(cInner).lerp(cMid, tipAmt / 0.65);
    } else {
      tmpColor.copy(cMid).lerp(cTip, (tipAmt - 0.65) / 0.35);
    }
    // Delicate warm sparkle dusting on outer tips
    if (tipAmt > 0.86 && rand() > 0.8) {
      tmpColor.lerp(cWarm, 0.45);
      roleFlags[idx] = 0.35;
    } else {
      roleFlags[idx] = tipAmt * 0.3;
    }
    // Rich saturated jewel luminance (lush body without blowing to white)
    tmpColor.multiplyScalar(0.84 + rand() * 0.46);

    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = (0.118 + rand() * 0.165) * (0.85 + (1 - radialMix) * 0.28);
    phases[idx] = rand();
    kinds[idx] = 0.0;
    idx += 1;
  }

  // 2) Helical garlands of warm fairy lights & jewel nodes
  const GARLAND_TURNS = 7.4;
  for (let i = 0; i < FAIRY_COUNT; i += 1) {
    const isGarland = i < FAIRY_COUNT * 0.68;
    let h;
    let angle;
    let r;
    if (isGarland) {
      h = 0.04 + (i / (FAIRY_COUNT * 0.68)) * 0.91;
      angle = h * Math.PI * 2 * GARLAND_TURNS + (rand() - 0.5) * 0.22;
      const sway = Math.sin(h * Math.PI * 2 * GARLAND_TURNS * 2) * 0.08;
      r = treeOuterRadius(h) * (0.94 + sway) + (rand() - 0.5) * 0.12;
    } else {
      h = 0.05 + Math.pow(rand(), 0.9) * 0.92;
      angle = rand() * Math.PI * 2;
      r = treeOuterRadius(h) * (0.76 + rand() * 0.34);
    }

    const y = TREE_BASE_Y + h * TREE_HEIGHT + (rand() - 0.5) * 0.12;
    posTree[idx * 3] = Math.cos(angle) * r;
    posTree[idx * 3 + 1] = y;
    posTree[idx * 3 + 2] = Math.sin(angle) * r;

    assignNebula(idx, 1.12);
    assignGlobePos(idx, false);

    const pick = rand();
    if (pick < 0.68) {
      tmpColor.copy(cWarm);
      roleFlags[idx] = 1.0;
    } else if (pick < 0.87) {
      tmpColor.copy(cIce);
      roleFlags[idx] = 1.25;
    } else {
      tmpColor.copy(cAccent);
      roleFlags[idx] = 1.5;
    }

    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = 0.15 + rand() * 0.19;
    phases[idx] = rand();
    kinds[idx] = 1.0;
    idx += 1;
  }

  // 3) Soft airy ambient halo bokeh motes hovering around the silhouette
  for (let i = 0; i < HALO_COUNT; i += 1) {
    const h = rand() * 1.06;
    const angle = rand() * Math.PI * 2;
    const r = treeOuterRadius(Math.min(0.98, h)) * (1.08 + rand() * 1.55) + 0.35;
    const y = TREE_BASE_Y + h * (TREE_HEIGHT + 0.6) - 0.25;

    posTree[idx * 3] = Math.cos(angle) * r;
    posTree[idx * 3 + 1] = y;
    posTree[idx * 3 + 2] = Math.sin(angle) * r;

    assignNebula(idx, 1.35);
    assignGlobePos(idx, true);

    const pick = rand();
    tmpColor.copy(pick < 0.55 ? cWarm : pick < 0.82 ? cIce : cTip);
    roleFlags[idx] = pick < 0.55 ? 2.0 : 2.5;
    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = 0.16 + rand() * 0.3;
    phases[idx] = rand();
    kinds[idx] = 2.0;
    idx += 1;
  }

  // 4) Dedicated Snow Globe vortex snowflakes (hidden when outside Mode 4)
  for (let i = 0; i < GLOBE_SWIRL_COUNT; i += 1) {
    const angle = rand() * Math.PI * 2;
    const r = 0.3 + rand() * 1.68;
    const y = -1.25 + rand() * 2.95;
    posTree[idx * 3] = Math.cos(angle) * r * 2.2;
    posTree[idx * 3 + 1] = y * 2.0;
    posTree[idx * 3 + 2] = Math.sin(angle) * r * 2.2;

    assignNebula(idx, 1.15);
    posGlobe[idx * 3] = Math.cos(angle) * r;
    posGlobe[idx * 3 + 1] = y;
    posGlobe[idx * 3 + 2] = Math.sin(angle) * r;

    tmpColor.copy(cSnow);
    roleFlags[idx] = 3.0;
    colors[idx * 3] = tmpColor.r;
    colors[idx * 3 + 1] = tmpColor.g;
    colors[idx * 3 + 2] = tmpColor.b;

    sizes[idx] = 0.14 + Math.pow(rand(), 1.3) * 0.28;
    phases[idx] = rand();
    kinds[idx] = 3.0;
    idx += 1;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(posTree, 3));
  geometry.setAttribute('aPosNebula', new THREE.BufferAttribute(posNebula, 3));
  geometry.setAttribute('aPosGlobe', new THREE.BufferAttribute(posGlobe, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

  return { geometry, roleFlags, count: TOTAL };
}

export function recolorHeroParticles(geometry, roleFlags, theme) {
  const rand = mulberry32(20261224);
  const attr = geometry.getAttribute('aColor');
  const arr = attr.array;
  const cInner = new THREE.Color(theme.needlesInner);
  const cMid = new THREE.Color(theme.needlesMid);
  const cTip = new THREE.Color(theme.needlesTip);
  const cWarm = new THREE.Color(theme.garlandWarm);
  const cIce = new THREE.Color(theme.garlandIce);
  const cAccent = new THREE.Color(theme.garlandAccent);
  const cSnow = new THREE.Color(theme.snowTint);
  const tmp = new THREE.Color();

  for (let i = 0; i < roleFlags.length; i += 1) {
    const f = roleFlags[i];
    if (f < 0.31) {
      const tipAmt = f / 0.3;
      if (tipAmt < 0.65) tmp.copy(cInner).lerp(cMid, tipAmt / 0.65);
      else tmp.copy(cMid).lerp(cTip, (tipAmt - 0.65) / 0.35);
      tmp.multiplyScalar(0.84 + rand() * 0.46);
    } else if (f < 0.5) {
      tmp.copy(cTip).lerp(cWarm, 0.45).multiplyScalar(0.88 + rand() * 0.34);
    } else if (f < 1.1) {
      tmp.copy(cWarm);
    } else if (f < 1.35) {
      tmp.copy(cIce);
    } else if (f < 1.7) {
      tmp.copy(cAccent);
    } else if (f < 2.2) {
      tmp.copy(cWarm);
    } else if (f < 2.7) {
      tmp.copy(cIce).lerp(cTip, 0.45);
    } else {
      tmp.copy(cSnow);
    }
    arr[i * 3] = tmp.r;
    arr[i * 3 + 1] = tmp.g;
    arr[i * 3 + 2] = tmp.b;
  }
  attr.needsUpdate = true;
}

/**
 * Graceful tapered glowing silk ribbon sweeping ~5.4 turns up the tree
 * with smooth width & alpha taper to 0 at both ends (zero abrupt bar artifacts).
 */
export function buildSilkRibbons(theme) {
  const group = new THREE.Group();
  const materials = [];

  const configs = [
    { phase: 0.35, turns: 5.4, width: 0.082, offset: 0.045, opacity: 0.58 },
  ];

  for (const cfg of configs) {
    const segs = 320;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i += 1) {
      const t = i / segs;
      const h = 0.055 + t * 0.875;
      const angle = cfg.phase + t * Math.PI * 2 * cfg.turns;
      const r = treeOuterRadius(h) * 0.985 + cfg.offset;
      const y = TREE_BASE_Y + h * TREE_HEIGHT;
      // Smoothly taper width to 0 at both endpoints
      const endTaper = Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.65);
      const halfW = cfg.width * (1 - t * 0.48) * endTaper;

      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      const nLen = Math.hypot(nx, 0.26, nz) || 1;
      const nnx = nx / nLen;
      const nny = 0.26 / nLen;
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
    group.add(new THREE.Mesh(geo, mat));
  }

  return { group, materials };
}

/**
 * Subtle velvet luminous inner-core cone so the tree's sculpted silhouette
 * reads cleanly behind the pine needles & jewels without ever washing out.
 */
export function buildTreeCoreGlow(theme) {
  const segsY = 28;
  const profile = [];
  for (let i = 0; i <= segsY; i += 1) {
    const h = i / segsY;
    const r = Math.max(0.02, treeOuterRadius(h) * 0.72);
    const y = TREE_BASE_Y + h * TREE_HEIGHT;
    profile.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(profile, 32);
  const mat = new THREE.ShaderMaterial({
    vertexShader: TREE_CORE_VERTEX,
    fragmentShader: TREE_CORE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    uniforms: {
      uColorInner: { value: new THREE.Color(theme.needlesInner) },
      uColorTip: { value: new THREE.Color(theme.needlesMid) },
      uOpacity: { value: 0.34 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, mat };
}

/**
 * Instanced sculpted metallic ornaments (baubles) + wrapped luxury gift boxes.
 */
export function buildOrnamentsAndGifts(theme) {
  const rand = mulberry32(88421);
  const group = new THREE.Group();

  // Glossy jewel-grade metallic baubles (gleam richly under RoomEnvironment PMREM!)
  const BAUBLE_COUNT = 82;
  const baubleGeo = new THREE.SphereGeometry(0.115, 24, 18);
  const baubleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
    emissive: 0x120d08,
    emissiveIntensity: 0.14,
  });
  const baubles = new THREE.InstancedMesh(baubleGeo, baubleMat, BAUBLE_COUNT);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const baubleTreePos = [];
  const baubleNebulaPos = [];
  const baubleColorIndices = [];

  for (let i = 0; i < BAUBLE_COUNT; i += 1) {
    const h = 0.06 + Math.pow(rand(), 0.92) * 0.82;
    const angle = i * 2.39996 + rand() * 0.35; // golden angle placement
    const r = treeOuterRadius(h) * (0.86 + rand() * 0.16);
    const y = TREE_BASE_Y + h * TREE_HEIGHT - 0.08;
    const scale = 0.65 + rand() * 0.72 * (1 - h * 0.35);

    baubleTreePos.push({ x: Math.cos(angle) * r, y, z: Math.sin(angle) * r, scale });
    const nr = 3.2 + rand() * 4.4;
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
  group.add(baubles);

  // Tightly clustered varied-size luxury wrapped gift parcels covering the base center naturally
  const giftGroup = new THREE.Group();
  const giftMeshes = [];
  const GIFT_LAYOUT = [
    { x: -0.18, z: 0.22, w: 0.72, h: 0.58, d: 0.66, ry: 0.22 },
    { x: 0.54, z: 0.12, w: 0.62, h: 0.66, d: 0.58, ry: -0.34 },
    { x: -0.88, z: 0.64, w: 0.64, h: 0.46, d: 0.56, ry: 0.42 },
    { x: 0.82, z: 0.78, w: 0.52, h: 0.44, d: 0.5, ry: -0.52 },
    { x: -0.22, z: 1.08, w: 0.56, h: 0.36, d: 0.5, ry: 0.14 },
    { x: 0.34, z: 1.16, w: 0.38, h: 0.3, d: 0.38, ry: -0.26 },
    { x: 1.32, z: 0.24, w: 0.54, h: 0.42, d: 0.5, ry: 0.62 },
    { x: -1.32, z: -0.14, w: 0.56, h: 0.52, d: 0.54, ry: -0.32 },
    { x: 0.46, z: -0.82, w: 0.64, h: 0.5, d: 0.58, ry: 0.38 },
    { x: -0.58, z: -0.76, w: 0.58, h: 0.48, d: 0.54, ry: -0.48 },
    { x: -0.92, z: 0.04, w: 0.42, h: 0.34, d: 0.42, ry: 0.76 },
  ];

  GIFT_LAYOUT.forEach((g, i) => {
    const pal = theme.giftColors[i % theme.giftColors.length];
    const boxMat = new THREE.MeshStandardMaterial({
      color: pal.box,
      roughness: 0.44,
      metalness: 0.18,
      envMapIntensity: 0.85,
    });
    const ribMat = new THREE.MeshStandardMaterial({
      color: pal.ribbon,
      roughness: 0.22,
      metalness: 0.86,
      envMapIntensity: 1.35,
      emissive: pal.ribbon,
      emissiveIntensity: 0.12,
    });
    const wrap = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.d), boxMat);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 1.03, g.h * 1.02, g.d * 0.16), ribMat);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(g.w * 0.16, g.h * 1.02, g.d * 1.03), ribMat);
    // Crisp bow loops
    const bowGeo = new THREE.TorusGeometry(Math.min(g.w, g.d) * 0.16, 0.025, 8, 18);
    const b1 = new THREE.Mesh(bowGeo, ribMat);
    b1.position.set(-0.07, g.h * 0.56, 0);
    b1.rotation.set(0.5, 0.2, 0.7);
    const b2 = new THREE.Mesh(bowGeo, ribMat);
    b2.position.set(0.07, g.h * 0.56, 0);
    b2.rotation.set(0.5, -0.2, -0.7);

    wrap.add(body, r1, r2, b1, b2);
    wrap.position.set(g.x, TREE_BASE_Y - 0.72 + g.h * 0.5, g.z);
    wrap.rotation.y = g.ry;
    giftGroup.add(wrap);
    giftMeshes.push({ boxMat, ribMat, idx: i });
  });
  group.add(giftGroup);

  function updateTheme(nextTheme) {
    for (let i = 0; i < BAUBLE_COUNT; i += 1) {
      c.set(nextTheme.ornamentColors[baubleColorIndices[i] % nextTheme.ornamentColors.length]);
      baubles.setColorAt(i, c);
    }
    if (baubles.instanceColor) baubles.instanceColor.needsUpdate = true;

    for (const gm of giftMeshes) {
      const pal = nextTheme.giftColors[gm.idx % nextTheme.giftColors.length];
      gm.boxMat.color.set(pal.box);
      gm.ribMat.color.set(pal.ribbon);
      gm.ribMat.emissive.set(pal.ribbon);
    }
  }

  function updateMorph(nebulaFactor, globeFactor) {
    const scaleFade = Math.max(0, 1 - globeFactor * 1.45);
    const nebFade = Math.max(0, 1 - nebulaFactor * 1.15);
    giftGroup.visible = scaleFade * nebFade > 0.04;
    giftGroup.scale.setScalar(Math.max(0.001, scaleFade * nebFade));

    const baubleScaleFade = scaleFade * (1 - nebulaFactor * 0.45);
    baubles.visible = baubleScaleFade > 0.04;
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
 * Faceted 8-point Bethlehem Star + volumetric glow halos + toggleable Hakimi Cat-Ear Crown Easter Egg.
 */
export function buildStarTopper(theme) {
  const group = new THREE.Group();
  group.position.y = TREE_TOP_Y + 0.14;

  // Main 4 long + 4 diagonal crystal star shape
  const starShape = new THREE.Shape();
  const points = 8;
  for (let i = 0; i < points * 2; i += 1) {
    const isOuter = i % 2 === 0;
    const isCardinal = i % 4 === 0;
    const r = isOuter ? (isCardinal ? 0.62 : 0.36) : 0.14;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  starGeo.center();

  const starMat = new THREE.MeshStandardMaterial({
    color: theme.starCore,
    emissive: theme.starHalo,
    emissiveIntensity: 1.15,
    metalness: 0.85,
    roughness: 0.14,
  });
  const starMesh = new THREE.Mesh(starGeo, starMat);
  group.add(starMesh);

  // Soft radiating radial glow + tapered feathered 4-point flare behind the star
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const gctx = glowCanvas.getContext('2d');
  const grad = gctx.createRadialGradient(128, 128, 4, 128, 128, 120);
  grad.addColorStop(0, 'rgba(255,255,244,0.92)');
  grad.addColorStop(0.18, 'rgba(255,228,158,0.52)');
  grad.addColorStop(0.5, 'rgba(255,188,92,0.12)');
  grad.addColorStop(1, 'rgba(255,180,80,0)');
  gctx.fillStyle = grad;
  gctx.fillRect(0, 0, 256, 256);

  // Feathered tapered cross flare (no hard rectangle ends!)
  const horiz = gctx.createLinearGradient(8, 128, 248, 128);
  horiz.addColorStop(0, 'rgba(255,252,235,0)');
  horiz.addColorStop(0.5, 'rgba(255,252,235,0.72)');
  horiz.addColorStop(1, 'rgba(255,252,235,0)');
  gctx.fillStyle = horiz;
  gctx.beginPath();
  gctx.moveTo(8, 128);
  gctx.quadraticCurveTo(128, 121, 248, 128);
  gctx.quadraticCurveTo(128, 135, 8, 128);
  gctx.fill();

  const vert = gctx.createLinearGradient(128, 8, 128, 248);
  vert.addColorStop(0, 'rgba(255,252,235,0)');
  vert.addColorStop(0.5, 'rgba(255,252,235,0.72)');
  vert.addColorStop(1, 'rgba(255,252,235,0)');
  gctx.fillStyle = vert;
  gctx.beginPath();
  gctx.moveTo(128, 8);
  gctx.quadraticCurveTo(121, 128, 128, 248);
  gctx.quadraticCurveTo(135, 128, 128, 8);
  gctx.fill();

  const glowTex = new THREE.CanvasTexture(glowCanvas);
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: theme.starHalo,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(2.3, 2.3, 1);
  group.add(glowSprite);

  // Toggleable luminous jewelry-style 🐱 Hakimi Cat-Ear Crown (crisp outer-white + glowing inner-pink!)
  const catCrown = new THREE.Group();
  catCrown.visible = false;

  const earOuterMat = new THREE.MeshStandardMaterial({
    color: 0xfff5fb,
    emissive: theme.starHalo,
    emissiveIntensity: 0.28,
    metalness: 0.16,
    roughness: 0.22,
    envMapIntensity: 0.65,
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0xff62b2,
    emissive: 0xe63b96,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
  const hoopMat = new THREE.MeshStandardMaterial({
    color: 0xffeef8,
    emissive: theme.starHalo,
    emissiveIntensity: 0.32,
    metalness: 0.65,
    roughness: 0.18,
    envMapIntensity: 0.9,
  });

  // Slender luminous halo arc nestled cleanly behind the star
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.022, 12, 42, Math.PI * 1.12), hoopMat);
  haloRing.rotation.z = -Math.PI * 0.06;
  haloRing.position.set(0, 0.01, -0.03);
  catCrown.add(haloRing);

  const makeEar = (side) => {
    const earShape = new THREE.Shape();
    earShape.moveTo(0, 0);
    earShape.quadraticCurveTo(side * 0.06, 0.36, side * 0.22, 0.42);
    earShape.quadraticCurveTo(side * 0.34, 0.22, side * 0.24, -0.02);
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
    earOuter.position.set(side * 0.34, 0.37, 0.01);
    earOuter.rotation.z = side * -0.2;

    const innerGeo = earGeo.clone();
    innerGeo.scale(0.58, 0.56, 0.9);
    const earInner = new THREE.Mesh(innerGeo, earInnerMat);
    earInner.position.set(earOuter.position.x + side * 0.008, earOuter.position.y - 0.022, 0.034);
    earInner.rotation.copy(earOuter.rotation);

    return [earOuter, earInner];
  };
  catCrown.add(...makeEar(-1), ...makeEar(1));

  // Tiny luminous jewel drop tucked below the star
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), starMat);
  bell.position.set(0, -0.4, 0.08);
  catCrown.add(bell);

  group.add(catCrown);

  function updateTheme(nextTheme) {
    starMat.color.set(nextTheme.starCore);
    starMat.emissive.set(nextTheme.starHalo);
    glowMat.color.set(nextTheme.starHalo);
    earOuterMat.emissive.set(nextTheme.starHalo);
    hoopMat.emissive.set(nextTheme.starHalo);
  }

  return { group, starMesh, glowSprite, catCrown, updateTheme };
}

/**
 * Wet obsidian mirror floor glow beneath the tree.
 */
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
      uOpacity: { value: 0.92 },
      uGlobeMode: { value: 0.0 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = TREE_BASE_Y - 0.74;
  return { mesh, mat };
}

/**
 * Deep velvet night sky dome with whisper-soft northern aurora veil.
 */
export function buildSkyDome(theme) {
  const geo = new THREE.SphereGeometry(48, 32, 24);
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

/**
 * Layered depth-of-field falling snow motes.
 */
export function buildAmbientSnow(theme) {
  const rand = mulberry32(55109);
  const COUNT = 1550;
  const pos = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT);
  const phase = new Float32Array(COUNT);
  const speed = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i += 1) {
    pos[i * 3] = (rand() - 0.5) * 26;
    pos[i * 3 + 1] = rand() * 18 - 6;
    pos[i * 3 + 2] = (rand() - 0.5) * 22;
    size[i] = 0.08 + Math.pow(rand(), 1.8) * 0.34;
    phase[i] = rand();
    speed[i] = 0.38 + rand() * 0.78;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));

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
    },
  });

  return { points: new THREE.Points(geo, mat), mat };
}

/**
 * Precomputed 3D sample cloud used by Mode 3 (Cyber ASCII Matrix).
 * Reproduces the exact sculpted botanical silhouette + garland lights + star.
 */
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

  // Fairy lights spiral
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

  // Gifts / trunk base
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
