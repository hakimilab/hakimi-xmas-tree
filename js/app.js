import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { THEMES, THEME_ORDER, applyThemeCss } from './themes.js';
import { FOLIAGE_VERTEX, FOLIAGE_FRAGMENT, PARTICLE_VERTEX, PARTICLE_FRAGMENT } from './shaders.js';
import {
  buildHeroParticleData,
  recolorHeroParticles,
  buildSilkRibbons,
  buildTreeCoreGlow,
  buildOrnamentsAndGifts,
  buildStarTopper,
  buildSnowLandscape,
  buildFireworks,
  buildFloorMirror,
  buildSkyDome,
  buildAmbientSnow,
  buildAsciiSamplePoints,
  treeOuterRadius,
  TREE_BASE_Y,
  TREE_HEIGHT,
} from './geometry.js';
import { buildSnowGlobe } from './globeScene.js';
import {
  getDefaultPolaroidSpecs,
  createPolaroidCanvas,
  hydratePolaroidCard,
  whenPolaroidsReady,
  loadStickerImage,
} from './polaroids.js';
import { AsciiTreeRenderer, generateCopyableAsciiTree } from './asciiRenderer.js';
import { GestureController } from './gestures.js';
import { MusicBoxAudio } from './audio.js';

const MODE_LABELS = {
  nebula: '✨ 辉光星云树',
  gesture: '🖐️ 隔空手势相册',
  ascii: '💻 赛博 ASCII 树',
  globe: '🔮 玻璃水晶球',
};

const state = {
  mode: 'nebula', // 'nebula' | 'gesture' | 'ascii' | 'globe'
  themeId: 'emerald',
  catEars: false,
  coverSinglePolaroid: false, // true only for Cover B (1 warm-lit miniature Polaroid blended into tree)
  uiHidden: false,
  paused: false,
  gestureExpanded: false, // false = tree, true = 360 nebula explosion
  focusedPolaroid: -1,
  simTime: 0,
  rotY: 0.25,
  targetRotVel: 0.19,
  userRotOffset: 0,
  userRotVel: 0,
  camDist: 12.2,
  targetCamDist: 12.2,
  camPitch: 0.08,
  targetCamPitch: 0.08,
  // Morph scalars (smooth spring)
  morphNebula: 0,
  morphGlobe: 0,
  swirlBoost: 0,
};

const canvas = document.getElementById('scene-canvas');
const asciiCanvas = document.getElementById('ascii-canvas');
const statusEl = document.getElementById('live-status');
const toastEl = document.getElementById('toast-banner');
const polaroidCaptionEl = document.getElementById('polaroid-focus-caption');
const polaroidTitleEl = document.getElementById('polaroid-focus-title');
const polaroidSubEl = document.getElementById('polaroid-focus-sub');

let lastToastTimer = null;
function showToast(msg, duration = 2600) {
  if (!toastEl) return;
  clearTimeout(lastToastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  if (statusEl) statusEl.textContent = msg;
  lastToastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), duration);
}

// --- WebGL2 Renderer & Cinematic Post-Processing ---
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true, // ensures clean canvas export / screenshots
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 140);
camera.position.set(0, 1.35, 13.0);

// Studio PMREM environment map so metallic baubles, gift ribbons, and antique brass gleam luxuriously
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
pmremGenerator.dispose();

// Soft studio lighting for ornaments, gifts, and snow globe pedestal
const ambientLight = new THREE.AmbientLight(0xc8d8f0, 0.34);
scene.add(ambientLight);

const keyLight = new THREE.DirectionalLight(0xffe9c4, 1.85);
keyLight.position.set(6, 9, 8);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x7cc8ff, 1.1);
rimLight.position.set(-7, 5, -6);
scene.add(rimLight);

const underFill = new THREE.PointLight(0xffcf7d, 0.85, 11, 1.8);
underFill.position.set(0, -2.5, 2.5);
scene.add(underFill);

// High-threshold selective bloom so ONLY bright star/fairy jewels glow — Polaroids & globe stay RAZOR SHARP!
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22, // crisp restrained cinema bloom (zero milky spillover!)
  0.30, // tight silky radius
  1.05, // high threshold (protects snow, Polaroids, cat ears & firework tips from boxy artifacts!)
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

// --- Build Core 3D Assets ---
const initialTheme = applyThemeCss(state.themeId);

const sky = buildSkyDome(initialTheme);
scene.add(sky.mesh);

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const heroData = buildHeroParticleData(initialTheme);

// Layer 1: Normal-blended sculpted 12-tier botanical evergreen foliage (ZERO milky whiteout!)
const foliageMat = new THREE.ShaderMaterial({
  vertexShader: FOLIAGE_VERTEX,
  fragmentShader: FOLIAGE_FRAGMENT,
  transparent: true,
  depthWrite: false,
  blending: THREE.NormalBlending,
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uMorphNebula: { value: 0 },
    uMorphGlobe: { value: 0 },
    uSizeScale: { value: 1.0 },
    uBrightnessBoost: { value: 1.08 },
  },
});
const foliagePoints = new THREE.Points(heroData.foliageGeometry, foliageMat);
foliagePoints.renderOrder = 2;
worldGroup.add(foliagePoints);

// Layer 2: Additive jewel fairy lights, draped garland sparkles, bokeh & Mode 4 snow globe flakes!
const heroMat = new THREE.ShaderMaterial({
  vertexShader: PARTICLE_VERTEX,
  fragmentShader: PARTICLE_FRAGMENT,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uMorphNebula: { value: 0 },
    uMorphGlobe: { value: 0 },
    uSwirlBoost: { value: 0 },
    uSizeScale: { value: 1.0 },
  },
});
const heroPoints = new THREE.Points(heroData.sparkleGeometry, heroMat);
heroPoints.renderOrder = 4; // sits cleanly over foliage & baubles, behind Mode 4 Hakimi sprite (renderOrder 9)!
worldGroup.add(heroPoints);

const ribbons = buildSilkRibbons(initialTheme);
worldGroup.add(ribbons.group);

const treeCore = buildTreeCoreGlow(initialTheme);
worldGroup.add(treeCore.mesh);

const ornaments = buildOrnamentsAndGifts(initialTheme);
worldGroup.add(ornaments.group);

const topper = buildStarTopper(initialTheme);
worldGroup.add(topper.group);

const snowLandscape = buildSnowLandscape(initialTheme);
scene.add(snowLandscape.mesh);

const fireworks = buildFireworks(initialTheme);
scene.add(fireworks.points);

const floor = buildFloorMirror(initialTheme);
scene.add(floor.mesh);

const ambientSnow = buildAmbientSnow(initialTheme);
scene.add(ambientSnow.points);

const snowGlobe = buildSnowGlobe(initialTheme);
scene.add(snowGlobe.group);

// Hydrate miniature Hakimi sticker inside Mode 4 Snow Globe (cozy winter blanket Hakimi, works 100% offline!)
const globeHakimiReady = loadStickerImage('03')
  .then((img) => {
    if (img) snowGlobe.setHakimiTexture(img);
  })
  .catch(() => {});

// --- 12 Glowing Hakimi Polaroid Keepsake Frames (Mode 2 star attraction!) ---
const polaroidSpecs = getDefaultPolaroidSpecs();
const polaroidGroup = new THREE.Group();
const polaroidCards = [];
const polaroidTextures = [];
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 4);
const COLOR_CARD_CRISP = new THREE.Color(0xf0eae0); // crisp warm-ivory tone for Mode 2 360° Polaroid Galaxy
const COLOR_CARD_WARM_TREE = new THREE.Color(0xc2a782); // warm candlelit paper tint seamlessly merged into golden pine glow!
const COLOR_CARD_DIM = new THREE.Color(0x7c746c);
const CARD_W = 1.14;
const CARD_H = 1.385; // exact 1024/1244 Polaroid ratio
let customPhotoCursor = 0;

// Shared soft studio drop-shadow texture behind each hanging Polaroid card
function createPolaroidShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 312;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.shadowColor = 'rgba(2, 6, 16, 0.88)';
  ctx.shadowBlur = 32;
  ctx.fillStyle = 'rgba(2, 6, 16, 0.72)';
  ctx.beginPath();
  ctx.roundRect(38, 38, c.width - 76, c.height - 76, 14);
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const polaroidShadowTex = createPolaroidShadowTexture();

// Soft warm-gold radial halo sprite rendered behind the focused Polaroid card
function createFocusHaloSprite() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 224, 152, 0.58)');
  g.addColorStop(0.45, 'rgba(255, 192, 102, 0.24)');
  g.addColorStop(0.78, 'rgba(255, 168, 92, 0.06)');
  g.addColorStop(1, 'rgba(255, 168, 92, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 18;
  sprite.visible = false;
  return { sprite, mat };
}
const focusHalo = createFocusHaloSprite();
scene.add(focusHalo.sprite);

function createPolaroidCardMesh(spec, idx) {
  const texCanvas = createPolaroidCanvas(spec, idx);
  const tex = new THREE.CanvasTexture(texCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = maxAniso;
  polaroidTextures.push(tex);

  // Async hydrate crisp Hakimi sticker onto the Polaroid canvas & refresh GPU texture cleanly
  hydratePolaroidCard(texCanvas, spec, idx, () => {
    tex.needsUpdate = true;
  });

  const cardGroup = new THREE.Group();
  const faceGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);
  const faceMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: COLOR_CARD_CRISP.clone(),
    toneMapped: true,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: true,
  });
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.userData.polaroidIndex = idx;
  cardGroup.add(face);

  // 5 widely-spaced hanging Polaroid slots around 360° pine boughs ->
  // At ANY front viewing angle (including hero rotY = 0.32), EXACTLY 2 enlarged crisp Polaroids gleam on the front face!
  const HANG_SLOTS = {
    2: { angle: 1.50, h: 0.35, tilt: THREE.MathUtils.degToRad(6.5) },  // hero warm-blended miniature Polaroid (lower-mid right pine bough!)
    0: { angle: 2.38, h: 0.56, tilt: -THREE.MathUtils.degToRad(5) }, // upper-left (Mode 2)
    1: { angle: 3.58, h: 0.48, tilt: -THREE.MathUtils.degToRad(5) },
    7: { angle: 4.76, h: 0.38, tilt: THREE.MathUtils.degToRad(5) },
    8: { angle: 5.86, h: 0.52, tilt: -THREE.MathUtils.degToRad(5) },
  };
  const slot = HANG_SLOTS[idx];
  const isTreeOrnament = Boolean(slot);
  const treeAngle = slot ? slot.angle : (idx / polaroidSpecs.length) * Math.PI * 2 + 0.4;
  const treeH = slot ? slot.h : 0.18 + (idx % 4) * 0.15;
  const baseEnvH = Math.pow(1 - treeH, 0.78) * 3.38 + Math.pow(1 - treeH, 2.4) * 0.74;
  const treeR = Math.max(0.55, baseEnvH * 1.02) + 0.24;

  const row = idx % 3; // 0: upper arc, 1: hero middle arc, 2: lower arc
  const col = Math.floor(idx / 3); // 0..3 around the ring
  const rowAngleShift = row === 0 ? 0.52 : row === 1 ? 0.08 : -0.46;
  const nebAngle = (col / 4) * Math.PI * 2 + rowAngleShift;
  const nebRadius = row === 1 ? 2.92 : row === 0 ? 3.22 : 3.28;
  const rowYBase = row === 0 ? 2.42 : row === 1 ? 0.25 : -1.96;
  const nebY = rowYBase + Math.sin(col * 1.9 + row) * 0.22;
  const tiltRad = THREE.MathUtils.degToRad(
    typeof spec.tiltDeg === 'number' ? spec.tiltDeg : (idx % 2 === 0 ? -2.8 : 2.8),
  );
  const treeTiltRad = slot ? slot.tilt : tiltRad;

  // Soft studio drop shadow behind each hanging Polaroid so it lifts crisply off the emerald pine boughs!
  const shadowMat = new THREE.MeshBasicMaterial({
    map: polaroidShadowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W * 1.30, CARD_H * 1.26), shadowMat);
  shadowMesh.position.set(0.055, -0.065, -0.025);
  cardGroup.add(shadowMesh);

  // Delicate hanging golden twine + tiny brass pin clasp anchoring the Polaroid to the pine bough above
  const twineGroup = new THREE.Group();
  const twineMat = new THREE.MeshBasicMaterial({
    color: 0xffd97e,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const cordLen = 0.62;
  const cordMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, cordLen, 6), twineMat);
  cordMesh.position.set(0, CARD_H * 0.5 + cordLen * 0.48, -0.004);
  cordMesh.renderOrder = 11;
  const claspMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const claspMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), claspMat);
  claspMesh.position.set(0, CARD_H * 0.495, 0.015);
  claspMesh.renderOrder = 13;
  twineGroup.add(cordMesh, claspMesh);
  cardGroup.add(twineGroup);

  // Hairline warm-gold rim backing (subtle elegance without yellowing the card!)
  const rimGeo = new THREE.PlaneGeometry(CARD_W * 1.035, CARD_H * 1.03);
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0xffe094,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.z = -0.008;
  cardGroup.add(rimMesh);

  cardGroup.userData = {
    idx,
    face,
    faceMat,
    rimMesh,
    rimMat,
    shadowMesh,
    shadowMat,
    twineGroup,
    twineMat,
    claspMat,
    spec,
    tiltRad,
    treeTiltRad,
    isTreeOrnament,
    treePos: new THREE.Vector3(Math.cos(treeAngle) * treeR, TREE_BASE_Y + treeH * TREE_HEIGHT, Math.sin(treeAngle) * treeR),
    nebPos: new THREE.Vector3(Math.cos(nebAngle) * nebRadius, nebY, Math.sin(nebAngle) * nebRadius),
    phase: idx * 0.85,
  };
  polaroidGroup.add(cardGroup);
  return cardGroup;
}

polaroidSpecs.forEach((spec, idx) => polaroidCards.push(createPolaroidCardMesh(spec, idx)));
worldGroup.add(polaroidGroup);

// --- Mode 3: Cyber ASCII Canvas Renderer ---
const asciiSamplePts = buildAsciiSamplePoints();
const asciiRenderer = new AsciiTreeRenderer(asciiCanvas, asciiSamplePts);

// --- Mode 4: Procedural Music Box ---
const musicBox = new MusicBoxAudio();

// --- Mode 2: Lazy-Loaded MediaPipe Hands Controller ---
const gestureVideo = document.getElementById('gesture-video');
const gestureOverlay = document.getElementById('gesture-overlay');
const gesturePip = document.getElementById('gesture-pip');
const gestureBtn = document.getElementById('btn-gesture-cam');

const gestureController = new GestureController({
  videoEl: gestureVideo,
  overlayCanvas: gestureOverlay,
  onFileProtocol: () => {
    const dlg = document.getElementById('file-protocol-dialog');
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    setGestureButtonState(false);
  },
  onStatus: (msg) => {
    const pill = document.getElementById('gesture-hint-text');
    if (pill) pill.textContent = msg;
    showToast(msg, 3200);
  },
  onGesture: ({ gesture, palmX, changed }) => {
    // Smooth palm X controls rotation velocity
    const offset = (palmX - 0.5) * 2.0; // -1..1
    if (Math.abs(offset) > 0.14) {
      state.userRotVel = THREE.MathUtils.lerp(state.userRotVel, -offset * 1.45, 0.25);
    }
    if (!changed) return;
    if (gesture === 'fist') {
      setGestureExpanded(false);
      setFocusedPolaroid(-1);
      showToast('✊ 握拳：星光聚回圣诞树');
    } else if (gesture === 'open') {
      setGestureExpanded(true);
      setFocusedPolaroid(-1);
      showToast('🖐️ 张手：炸裂 360° 拍立得星云！');
    } else if (gesture === 'pinch') {
      setGestureExpanded(true);
      const next = pickFrontPolaroidIndex();
      setFocusedPolaroid(next);
      showToast('👌 捏合：拉近珍藏圣诞拍立得');
    }
  },
});

function setGestureButtonState(active) {
  if (!gestureBtn) return;
  gestureBtn.setAttribute('aria-pressed', String(active));
  gestureBtn.querySelector('.btn-label').textContent = active ? '关闭手势' : '开启手势';
  if (gesturePip) gesturePip.hidden = !active;
}

// --- Responsive Resize Handler (16:9 desktop + 3:4 portrait / mobile) ---
function handleResize() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
  // NOTE: composer.setSize already sizes UnrealBloomPass at full HiDPI (w*dpr, h*dpr);
  // never overwrite with bloomPass.setSize(w, h) which caused low-res boxy bloom blocks!

  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  foliageMat.uniforms.uPixelRatio.value = dpr;
  heroMat.uniforms.uPixelRatio.value = dpr;
  ambientSnow.mat.uniforms.uPixelRatio.value = dpr;
  fireworks.mat.uniforms.uPixelRatio.value = dpr;

  // Frame tree majestically in both wide 16:9 AND narrow 3:4 portrait!
  const isPortrait = h > w * 1.05;
  const sScale = isPortrait ? 1.0 : 1.04;
  foliageMat.uniforms.uSizeScale.value = sScale;
  heroMat.uniforms.uSizeScale.value = sScale;
  updateCameraTargetForMode();

  asciiRenderer.resize(w, h, dpr);
}

function updateCameraTargetForMode() {
  const isPortrait = window.innerHeight > window.innerWidth * 1.05;
  if (state.mode === 'globe') {
    state.targetCamDist = isPortrait ? 13.8 : 10.6;
    state.targetCamPitch = 0.14;
  } else if (state.mode === 'gesture' && state.gestureExpanded) {
    state.targetCamDist = isPortrait ? 14.8 : 11.0;
    state.targetCamPitch = 0.04;
  } else {
    // Commanding cinema framing: tree + sleek top star breathe cleanly above bottom 25% Cover A zone!
    state.targetCamDist = isPortrait ? 15.8 : 13.6;
    state.targetCamPitch = 0.075;
  }
}

window.addEventListener('resize', handleResize);
handleResize();

// --- State Mutators ---
function applyTheme(themeId) {
  if (!THEMES[themeId]) return;
  state.themeId = themeId;
  const theme = applyThemeCss(themeId);

  recolorHeroParticles(heroData, theme);
  ribbons.materials.forEach(({ mat }) => {
    mat.uniforms.uColorA.value.set(theme.ribbonA);
    mat.uniforms.uColorB.value.set(theme.ribbonB);
  });
  treeCore.mat.uniforms.uColorInner.value.set(theme.coreInner || theme.needlesInner);
  treeCore.mat.uniforms.uColorMid.value.set(theme.coreMid || theme.needlesMid);
  treeCore.mat.uniforms.uColorGlow.value.set(theme.coreGlow || theme.needlesTip);
  foliageMat.uniforms.uBrightnessBoost.value = themeId === 'hakimi' ? 0.94 : themeId === 'champagne' ? 1.06 : 1.18;
  ornaments.updateTheme(theme);
  topper.updateTheme(theme);
  snowLandscape.updateTheme(theme);
  fireworks.updateTheme(theme);
  const isGlobe = state.mode === 'globe';
  floor.mat.uniforms.uGlow.value.set(isGlobe ? (theme.globeFloorGlow || '#0c2042') : theme.floorGlow);
  floor.mat.uniforms.uAccent.value.set(isGlobe ? (theme.globeFloorAccent || '#ffd482') : theme.floorAccent);
  sky.mat.uniforms.uTop.value.set(theme.bgTop);
  sky.mat.uniforms.uMid.value.set(theme.bgMid);
  sky.mat.uniforms.uHorizon.value.set(theme.bgHorizon);
  sky.mat.uniforms.uAuroraA.value.set(theme.auroraA);
  sky.mat.uniforms.uAuroraB.value.set(theme.auroraB);
  ambientSnow.mat.uniforms.uColor.value.set(theme.snowTint);
  ambientSnow.mat.uniforms.uBokehWarm.value.set(theme.bokehWarm || '#ffe094');
  snowGlobe.updateTheme(theme);
  underFill.color.set(theme.globeGlow);

  document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeBtn === themeId));
  });
}

function setMode(nextMode) {
  if (!MODE_LABELS[nextMode]) return;
  state.mode = nextMode;
  document.body.dataset.mode = nextMode;

  document.querySelectorAll('[data-mode-btn]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.modeBtn === nextMode));
  });

  // Update contextual sub-panels
  const gestureControls = document.getElementById('gesture-controls');
  const asciiControls = document.getElementById('ascii-controls');
  const globeControls = document.getElementById('globe-controls');
  if (gestureControls) gestureControls.hidden = nextMode !== 'gesture';
  if (asciiControls) asciiControls.hidden = nextMode !== 'ascii';
  if (globeControls) globeControls.hidden = nextMode !== 'globe';

  // Toggle canvas visibility cleanly
  const isAscii = nextMode === 'ascii';
  asciiCanvas.hidden = !isAscii;
  canvas.style.opacity = isAscii ? '0' : '1';

  // Stop camera if leaving gesture mode
  if (nextMode !== 'gesture' && gestureController.active) {
    gestureController.stop();
    setGestureButtonState(false);
  }

  // Clear polaroid focus when leaving gesture mode
  if (nextMode !== 'gesture') {
    setFocusedPolaroid(-1);
  }

  updateCameraTargetForMode();
  const activeTheme = THEMES[state.themeId] || THEMES.emerald;
  const isGlobeMode = nextMode === 'globe';
  floor.mat.uniforms.uGlow.value.set(isGlobeMode ? (activeTheme.globeFloorGlow || '#0c2042') : activeTheme.floorGlow);
  floor.mat.uniforms.uAccent.value.set(isGlobeMode ? (activeTheme.globeFloorAccent || '#ffd482') : activeTheme.floorAccent);
  if (statusEl) statusEl.textContent = `已切换至 ${MODE_LABELS[nextMode]}`;
}

function setGestureExpanded(expanded) {
  state.gestureExpanded = Boolean(expanded);
  const btnTree = document.getElementById('btn-demo-tree');
  const btnNeb = document.getElementById('btn-demo-nebula');
  if (btnTree) btnTree.setAttribute('aria-pressed', String(!state.gestureExpanded));
  if (btnNeb) btnNeb.setAttribute('aria-pressed', String(state.gestureExpanded));
  updateCameraTargetForMode();
}

function pickFrontPolaroidIndex() {
  let bestIdx = 0;
  let bestZ = -Infinity;
  const worldPos = new THREE.Vector3();
  for (let i = 0; i < polaroidCards.length; i += 1) {
    polaroidCards[i].getWorldPosition(worldPos);
    if (worldPos.z > bestZ) {
      bestZ = worldPos.z;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function setFocusedPolaroid(idx) {
  state.focusedPolaroid = idx;
  if (idx >= 0 && polaroidCards[idx]) {
    const { spec } = polaroidCards[idx].userData;
    if (polaroidCaptionEl) {
      polaroidCaptionEl.hidden = false;
      polaroidTitleEl.textContent = spec.caption;
      polaroidSubEl.textContent = `${spec.title} · ${spec.sub}`;
    }
  } else if (polaroidCaptionEl) {
    polaroidCaptionEl.hidden = true;
  }
}

function setCatEars(enabled) {
  state.catEars = Boolean(enabled);
  topper.catCrown.visible = state.catEars;
  const btn = document.getElementById('btn-cat-ears');
  if (btn) btn.setAttribute('aria-pressed', String(state.catEars));
}

function setUiHidden(hidden) {
  state.uiHidden = Boolean(hidden);
  document.body.classList.toggle('ui-hidden', state.uiHidden);
  const restoreBtn = document.getElementById('btn-restore-ui');
  if (restoreBtn) restoreBtn.hidden = !state.uiHidden;
}

// --- Pointer Drag / Zoom / Polaroid Click Interaction ---
let isDragging = false;
let pointerDownX = 0;
let pointerDownY = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let draggedDist = 0;

function onPointerDown(e) {
  if (e.target.closest('button, a, dialog, input, .hud-panel, .dock-bar')) return;
  isDragging = true;
  draggedDist = 0;
  pointerDownX = lastPointerX = e.clientX;
  pointerDownY = lastPointerY = e.clientY;
}

function onPointerMove(e) {
  if (!isDragging) return;
  const dx = e.clientX - lastPointerX;
  const dy = e.clientY - lastPointerY;
  draggedDist += Math.hypot(dx, dy);
  lastPointerX = e.clientX;
  lastPointerY = e.clientY;

  state.userRotOffset += dx * 0.0085;
  state.userRotVel = dx * 0.04;
  state.targetCamPitch = THREE.MathUtils.clamp(state.targetCamPitch + dy * 0.004, -0.22, 0.58);
  if (state.mode === 'globe') {
    state.swirlBoost = Math.min(2.4, state.swirlBoost + Math.hypot(dx, dy) * 0.045);
  }
}

function onPointerUp(e) {
  if (!isDragging) return;
  isDragging = false;

  // Treat tap/click as Polaroid selection in gesture mode (or shake boost in globe mode)
  if (draggedDist < 8) {
    if (state.mode === 'globe') {
      state.swirlBoost = 2.2;
      showToast('❄️ 轻轻摇晃：水晶球雪花飞舞！', 1800);
      return;
    }
    if (state.mode === 'gesture') {
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const targets = polaroidCards.map((c) => c.userData.face);
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData.polaroidIndex;
        setFocusedPolaroid(state.focusedPolaroid === hitIdx ? -1 : hitIdx);
      } else if (state.focusedPolaroid >= 0) {
        setFocusedPolaroid(-1);
      }
    }
  }
}

window.addEventListener('pointerdown', onPointerDown);
window.addEventListener('pointermove', onPointerMove);
window.addEventListener('pointerup', onPointerUp);
window.addEventListener('pointercancel', () => { isDragging = false; });

window.addEventListener('wheel', (e) => {
  if (e.target.closest('dialog')) return;
  state.targetCamDist = THREE.MathUtils.clamp(state.targetCamDist + e.deltaY * 0.0055, 5.5, 20.5);
}, { passive: true });

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  if (e.key === 'h' || e.key === 'H') setUiHidden(!state.uiHidden);
  if (e.key === 'Escape' && state.focusedPolaroid >= 0) setFocusedPolaroid(-1);
  if (e.key === '1') setMode('nebula');
  if (e.key === '2') setMode('gesture');
  if (e.key === '3') setMode('ascii');
  if (e.key === '4') setMode('globe');
});

// --- UI Button Bindings ---
document.querySelectorAll('[data-mode-btn]').forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.modeBtn));
});

document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.themeBtn);
    showToast(`已切换主题：${THEMES[btn.dataset.themeBtn].label}`, 1600);
  });
});

document.getElementById('btn-cat-ears')?.addEventListener('click', () => {
  setCatEars(!state.catEars);
  showToast(state.catEars ? '🐱 哈基米猫耳星冠已戴上！' : '已切换回经典星芒树顶', 1800);
});

// --- ✏️ 刻名 (Real UI Engraving onto Walnut Snow Globe Brass Plaque & Header Blessing!) ---
const DEFAULT_PLAQUE = 'HAKIMI · 2026';
const DEFAULT_SUBTITLE = '4-in-1 Interactive · 2026';
const brandSubtitleEl = document.querySelector('.brand-subtitle');
const engraveDialog = document.getElementById('engrave-dialog');
const engraveForm = document.getElementById('engrave-form');
const engraveNameInput = document.getElementById('engrave-name-input');
const engraveGreetingInput = document.getElementById('engrave-greeting-input');

let currentPlaqueName = DEFAULT_PLAQUE;
let currentGreeting = '';

function applyEngraving(name, greeting = '', silent = false) {
  const cleanName = String(name || '').trim().slice(0, 20) || DEFAULT_PLAQUE;
  const cleanGreeting = String(greeting || '').trim().slice(0, 28);
  currentPlaqueName = cleanName;
  currentGreeting = cleanGreeting;

  snowGlobe.setPlaqueText(cleanName);
  if (brandSubtitleEl) {
    if (cleanGreeting) {
      brandSubtitleEl.textContent = `${cleanName} · ${cleanGreeting}`;
    } else if (cleanName !== DEFAULT_PLAQUE) {
      brandSubtitleEl.textContent = `FOR ${cleanName} · 2026`;
    } else {
      brandSubtitleEl.textContent = DEFAULT_SUBTITLE;
    }
  }
  try {
    localStorage.setItem('hakimi_xmas_engrave', JSON.stringify({ name: cleanName, greeting: cleanGreeting }));
  } catch {
    // Ignore storage error under strict privacy / file:// contexts
  }
  if (!silent) {
    showToast(`✏️ 已刻上「${cleanName}」！切到水晶球即可查看底座铜牌 ✨`, 2800);
  }
}

function openEngraveDialog() {
  if (!engraveDialog) return;
  if (engraveNameInput) engraveNameInput.value = currentPlaqueName === DEFAULT_PLAQUE ? '' : currentPlaqueName;
  if (engraveGreetingInput) engraveGreetingInput.value = currentGreeting;
  if (typeof engraveDialog.showModal === 'function') {
    engraveDialog.showModal();
    engraveNameInput?.focus();
  }
}

document.getElementById('btn-engrave')?.addEventListener('click', openEngraveDialog);
document.getElementById('btn-globe-engrave')?.addEventListener('click', openEngraveDialog);
document.getElementById('btn-engrave-cancel')?.addEventListener('click', () => engraveDialog?.close());
document.getElementById('btn-engrave-reset')?.addEventListener('click', () => {
  applyEngraving(DEFAULT_PLAQUE, '', false);
  engraveDialog?.close();
});
engraveForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  applyEngraving(engraveNameInput?.value || DEFAULT_PLAQUE, engraveGreetingInput?.value || '', false);
  engraveDialog?.close();
});

// Restore engraved dedication from URL (?name=...&wish=...) or localStorage
try {
  const params = new URLSearchParams(window.location.search);
  const urlName = params.get('name');
  const urlWish = params.get('wish') || '';
  if (urlName) {
    applyEngraving(urlName, urlWish, true);
  } else {
    const saved = JSON.parse(localStorage.getItem('hakimi_xmas_engrave') || 'null');
    if (saved?.name) applyEngraving(saved.name, saved.greeting || '', true);
  }
} catch {
  // Ignore invalid query/storage safely
}

document.getElementById('btn-hide-ui')?.addEventListener('click', () => setUiHidden(true));
document.getElementById('btn-restore-ui')?.addEventListener('click', () => setUiHidden(false));

const pauseBtn = document.getElementById('btn-pause');
pauseBtn?.addEventListener('click', () => {
  state.paused = !state.paused;
  pauseBtn.setAttribute('aria-label', state.paused ? '继续旋转' : '暂停旋转');
  pauseBtn.setAttribute('title', state.paused ? '继续旋转' : '暂停旋转');
  pauseBtn.querySelector('.icon-slot').textContent = state.paused ? '▶' : '⏸';
});

const musicBtn = document.getElementById('btn-music');
musicBtn?.addEventListener('click', async () => {
  const playing = await musicBox.toggle();
  musicBtn.setAttribute('aria-pressed', String(playing));
  const label = musicBtn.querySelector('.btn-label');
  if (label) label.textContent = playing ? '暂停八音盒' : '八音盒';
  showToast(playing ? `🎵 正在播放《${musicBox.currentSongTitle}》` : '已静音八音盒', 2200);
});

document.getElementById('btn-next-song')?.addEventListener('click', async () => {
  const title = musicBox.nextSong();
  if (!musicBox.playing) {
    await musicBox.play();
    musicBtn?.setAttribute('aria-pressed', 'true');
    const label = musicBtn?.querySelector('.btn-label');
    if (label) label.textContent = '暂停八音盒';
  }
  showToast(`🎵 切换曲目《${title}》`, 2200);
});

document.getElementById('btn-shake-globe')?.addEventListener('click', () => {
  state.swirlBoost = 2.4;
  showToast('❄️ 水晶球摇一摇：漫天旋雪！', 1800);
});

// Gesture Mode controls
gestureBtn?.addEventListener('click', async () => {
  if (gestureController.active) {
    gestureController.stop();
    setGestureButtonState(false);
    showToast('已关闭摄像头手势', 1500);
  } else {
    const ok = await gestureController.start();
    setGestureButtonState(ok);
  }
});

document.getElementById('btn-demo-tree')?.addEventListener('click', () => {
  setGestureExpanded(false);
  setFocusedPolaroid(-1);
  showToast('✊ 聚拢成璀璨圣诞树', 1600);
});

document.getElementById('btn-demo-nebula')?.addEventListener('click', () => {
  setGestureExpanded(true);
  setFocusedPolaroid(-1);
  showToast('🖐️ 炸裂成 360° 拍立得星云！', 1800);
});

document.getElementById('btn-demo-pick')?.addEventListener('click', () => {
  setGestureExpanded(true);
  const next = state.focusedPolaroid >= 0
    ? (state.focusedPolaroid + 1) % polaroidCards.length
    : pickFrontPolaroidIndex();
  setFocusedPolaroid(next);
  showToast('👌 已拉近拍立得 · 再次点击换下一张', 2000);
});

document.getElementById('btn-close-polaroid')?.addEventListener('click', () => setFocusedPolaroid(-1));

// Local photo upload (100% browser memory via URL.createObjectURL — zero upload!)
const uploadInput = document.getElementById('photo-upload-input');
document.getElementById('btn-upload-photo')?.addEventListener('click', () => uploadInput?.click());

uploadInput?.addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []).slice(0, 12);
  if (!files.length) return;
  let loaded = 0;
  for (const file of files) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = url;
      });
      const slot = customPhotoCursor % polaroidCards.length;
      customPhotoCursor += 1;
      const card = polaroidCards[slot];
      const nextSpec = {
        ...card.userData.spec,
        caption: file.name.replace(/\.[^.]+$/, '').slice(0, 16) || '我的圣诞回忆',
        title: 'MY MEMORY',
        sub: 'LOCAL ONLY',
      };
      card.userData.spec = nextSpec;
      const canvasCard = createPolaroidCanvas(nextSpec, slot, img);
      const tex = new THREE.CanvasTexture(canvasCard);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.anisotropy = maxAniso;
      const oldMap = card.userData.faceMat.map;
      card.userData.faceMat.map = tex;
      card.userData.faceMat.needsUpdate = true;
      oldMap?.dispose();
      loaded += 1;
    } catch {
      // Ignore invalid image file silently
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  uploadInput.value = '';
  if (loaded > 0) {
    setGestureExpanded(true);
    showToast(`📸 已将 ${loaded} 张本地照片挂上星云（仅在你的浏览器预览）`, 2800);
  }
});

// Copy pure-text ASCII Christmas Tree (Modern Web Guidance copy pattern + safe fallback)
async function copyTextSafe(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for file:// or denied clipboard permission
  }
  const previousFocus = document.activeElement;
  const field = Object.assign(document.createElement('textarea'), { value: text });
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

document.getElementById('btn-copy-ascii')?.addEventListener('click', async () => {
  const treeText = generateCopyableAsciiTree(state.catEars);
  const ok = await copyTextSafe(treeText);
  if (ok) {
    showToast('📋 已复制纯文本圣诞树！快去发微信/评论区吧 ✨', 2600);
  } else {
    const dlg = document.getElementById('ascii-preview-dialog');
    const pre = document.getElementById('ascii-preview-text');
    if (pre) pre.textContent = treeText;
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
  }
});

document.getElementById('btn-preview-ascii')?.addEventListener('click', () => {
  const dlg = document.getElementById('ascii-preview-dialog');
  const pre = document.getElementById('ascii-preview-text');
  if (pre) pre.textContent = generateCopyableAsciiTree(state.catEars);
  if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
});

// Light-dismiss fallback for browsers without <dialog closedby="any">
if (!('closedBy' in HTMLDialogElement.prototype)) {
  document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e)) dialog.close(); });
  });
}

// Toolbar keyboard roving-tabindex fallback for browsers without native focusgroup
if (!('focusGroup' in HTMLElement.prototype)) {
  const bar = document.querySelector('[role="toolbar"]');
  if (bar) {
    const items = Array.from(bar.querySelectorAll('button'));
    items.forEach((b, i) => { b.tabIndex = i ? -1 : 0; });
    bar.addEventListener('focusin', ({ target }) => {
      if (items.includes(target)) items.forEach((b) => { b.tabIndex = b === target ? 0 : -1; });
    });
    bar.addEventListener('keydown', (e) => {
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1].focus();
      }
    });
  }
}

// Honor reduced motion preference softly
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionScale = reducedMotionQuery.matches ? 0.12 : 1.0;
reducedMotionQuery.addEventListener?.('change', (ev) => {
  motionScale = ev.matches ? 0.12 : 1.0;
});

// --- Main Render Loop ---
let prevTimestamp = performance.now();

function renderFrame(dt) {
  const t = state.simTime;
  const targetNebula = state.mode === 'gesture' && state.gestureExpanded ? 1.0 : 0.0;
  const targetGlobe = state.mode === 'globe' ? 1.0 : 0.0;

  const damp = 1 - Math.exp(-dt * 4.2);
  state.morphNebula = THREE.MathUtils.lerp(state.morphNebula, targetNebula, damp);
  state.morphGlobe = THREE.MathUtils.lerp(state.morphGlobe, targetGlobe, damp);
  state.swirlBoost = Math.max(0, state.swirlBoost - dt * 1.15);

  if (!state.paused) {
    state.rotY += (state.targetRotVel * motionScale + state.userRotVel) * dt;
    state.userRotVel *= Math.pow(0.08, dt);
  }

  state.camDist = THREE.MathUtils.lerp(state.camDist, state.targetCamDist, 1 - Math.exp(-dt * 5.0));
  state.camPitch = THREE.MathUtils.lerp(state.camPitch, state.targetCamPitch, 1 - Math.exp(-dt * 5.0));

  const lookY = state.mode === 'globe' ? -0.68 : state.mode === 'gesture' && state.gestureExpanded ? 0.3 : 0.32;
  camera.position.set(
    0,
    lookY + Math.sin(state.camPitch) * state.camDist,
    Math.cos(state.camPitch) * state.camDist,
  );
  camera.lookAt(0, lookY, 0);

  const totalRot = state.rotY + state.userRotOffset;
  worldGroup.rotation.y = totalRot;
  worldGroup.updateMatrixWorld();
  camera.updateMatrixWorld();
  snowGlobe.group.rotation.y = totalRot * 0.55;

  // Morph uniforms for BOTH Normal-blended foliage & Additive sparkle clouds
  foliageMat.uniforms.uTime.value = t;
  foliageMat.uniforms.uMorphNebula.value = state.morphNebula;
  foliageMat.uniforms.uMorphGlobe.value = state.morphGlobe;
  foliagePoints.visible = state.morphGlobe < 0.92;

  heroMat.uniforms.uTime.value = t;
  heroMat.uniforms.uMorphNebula.value = state.morphNebula;
  heroMat.uniforms.uMorphGlobe.value = state.morphGlobe;
  heroMat.uniforms.uSwirlBoost.value = state.swirlBoost;

  // Update solid ornaments / ribbons / volumetric core / star topper visibility gracefully
  const treeVis = Math.max(0, 1 - state.morphGlobe * 1.5);
  const coreFade = treeVis * Math.max(0, 1 - state.morphNebula * 1.45);
  ribbons.materials.forEach(({ mat, baseOpacity }) => {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uOpacity.value = baseOpacity * treeVis * Math.max(0, 1 - state.morphNebula * 1.2);
  });
  treeCore.mesh.visible = coreFade > 0.03;
  treeCore.mat.depthWrite = false;
  treeCore.mat.uniforms.uOpacity.value = 0.72 * coreFade;
  ornaments.updateMorph(state.morphNebula, state.morphGlobe);

  const starScale = Math.max(0.001, treeVis * Math.max(0, 1 - state.morphNebula * 1.25));
  topper.group.visible = starScale > 0.04;
  topper.group.scale.setScalar(starScale);
  topper.starMesh.rotation.y = Math.sin(t * 0.55) * 0.24;
  topper.catCrown.rotation.y = Math.sin(t * 0.8) * 0.14;
  const pulse = 2.50 + Math.sin(t * 2.1) * 0.18;
  topper.glowSprite.scale.set(pulse, pulse, 1);

  // Dreamy photographic optical halation in Mode 1 (Jinji × 硅基拾光 glow!) while keeping Polaroids & Globe razor sharp!
  const polaroidsActive = state.mode === 'gesture' || state.morphNebula > 0.03;
  bloomPass.threshold = polaroidsActive ? 1.42 : state.mode === 'globe' ? 1.15 : 0.66;
  bloomPass.strength = polaroidsActive
    ? (state.focusedPolaroid >= 0 ? 0.14 : 0.18)
    : state.mode === 'globe' ? 0.20 : 0.52;
  bloomPass.radius = polaroidsActive ? 0.30 : 0.68;

  // Mode 1 is now a pure minimalist dark-night light-art tree (zero distracting white Polaroid patches!);
  // Mode 2 showcases all 12 hanging & 360° Polaroids; `coverSinglePolaroid` shows 1 delicate warm-lit miniature Polaroid.
  const isGesture = state.mode === 'gesture';
  const isSingleCoverCard = state.mode === 'nebula' && state.coverSinglePolaroid && state.morphGlobe < 0.05;
  const showCards = isGesture ? 1.0 : (isSingleCoverCard ? 1.0 : 0.0);
  const focusActive = isGesture && state.focusedPolaroid >= 0;
  const isPortraitView = window.innerHeight > window.innerWidth * 1.05;

  polaroidGroup.visible = isGesture || isSingleCoverCard || state.morphNebula > 0.05;
  if (polaroidGroup.visible) {
    const invWorldQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -totalRot, 0));
    const focusDist = 4.6;
    const focusAnchorY = lookY + (isPortraitView ? 0.14 : 0.22);
    const camForward = new THREE.Vector3(0, focusAnchorY, 0).sub(camera.position).normalize();
    const camWorldTarget = camera.position.clone().add(camForward.clone().multiplyScalar(focusDist));
    const focusLocal = worldGroup.worldToLocal(camWorldTarget.clone());

    // Exact responsive framing: ~60% viewport width on 3:4 portrait, capped at ~72% height on 16:9
    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    const visH = 2 * focusDist * Math.tan(vFovRad * 0.5);
    const visW = visH * camera.aspect;
    const targetCardW = Math.min(visW * 0.6, (visH * 0.72) * (CARD_W / CARD_H));
    const focusScale = targetCardW / CARD_W;

    const lRate = state._snapNext ? 1.0 : 0.18;

    // Warm golden radial halo right behind the focused hero Polaroid
    focusHalo.sprite.visible = focusActive || focusHalo.mat.opacity > 0.02;
    if (focusHalo.sprite.visible) {
      const haloPos = camera.position.clone().add(camForward.clone().multiplyScalar(focusDist + 0.35));
      focusHalo.sprite.position.copy(haloPos);
      const haloSize = targetCardW * 2.15;
      focusHalo.sprite.scale.set(haloSize, haloSize * 1.15, 1);
      focusHalo.mat.opacity = THREE.MathUtils.lerp(focusHalo.mat.opacity, focusActive ? 0.58 : 0.0, lRate);
    }

    const tmpWorld = new THREE.Vector3();
    const tmpTiltQ = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i < polaroidCards.length; i += 1) {
      const card = polaroidCards[i];
      const ud = card.userData;
      const isFocused = focusActive && i === state.focusedPolaroid;
      const bob = Math.sin(t * 1.1 + ud.phase) * 0.08;

      const baseTarget = new THREE.Vector3().lerpVectors(ud.treePos, ud.nebPos, state.morphNebula);
      baseTarget.y += bob;

      // In focus mode, part background cards cleanly outside hero card frame so zero overlap occurs
      if (focusActive && !isFocused) {
        tmpWorld.copy(baseTarget).applyAxisAngle(new THREE.Vector3(0, 1, 0), totalRot);
        if (Math.abs(tmpWorld.x) < 3.85) {
          const sign = tmpWorld.x >= 0 ? 1 : -1;
          tmpWorld.x = sign * Math.max(4.0, Math.abs(tmpWorld.x) + 1.35);
          tmpWorld.z -= 1.25;
          baseTarget.copy(tmpWorld).applyAxisAngle(new THREE.Vector3(0, 1, 0), -totalRot);
        }
      }

      if (isFocused) {
        card.visible = true;
        card.position.lerp(focusLocal, lRate);
        tmpTiltQ.setFromAxisAngle(zAxis, ud.tiltRad * 0.42);
        const focusQuat = camera.quaternion.clone().multiply(tmpTiltQ).premultiply(invWorldQ);
        card.quaternion.slerp(focusQuat, lRate);
        card.scale.lerp(new THREE.Vector3(focusScale, focusScale, focusScale), lRate);
        card.renderOrder = 20;
        ud.face.renderOrder = 20;
        ud.faceMat.depthTest = false;
        ud.faceMat.depthWrite = true;
        ud.faceMat.color.lerp(COLOR_CARD_CRISP, lRate);
        ud.faceMat.opacity = THREE.MathUtils.lerp(ud.faceMat.opacity, 1.0, lRate);
        ud.rimMat.opacity = THREE.MathUtils.lerp(ud.rimMat.opacity, 0.0, lRate);
        ud.shadowMat.opacity = THREE.MathUtils.lerp(ud.shadowMat.opacity, 0.0, lRate);
        ud.twineMat.opacity = THREE.MathUtils.lerp(ud.twineMat.opacity, 0.0, lRate);
        ud.claspMat.opacity = THREE.MathUtils.lerp(ud.claspMat.opacity, 0.0, lRate);
        ud.twineGroup.visible = false;
      } else {
        card.position.lerp(baseTarget, lRate);
        const activeTilt = state.morphNebula > 0.25 ? ud.tiltRad : ud.treeTiltRad;
        tmpTiltQ.setFromAxisAngle(zAxis, activeTilt);
        const faceCam = camera.quaternion.clone().multiply(tmpTiltQ).premultiply(invWorldQ);
        card.quaternion.slerp(faceCam, lRate);

        // Compute world-space Z so when hanging on the tree, ONLY the 2 crisp opaque front-facing Polaroids show!
        tmpWorld.copy(baseTarget).applyAxisAngle(new THREE.Vector3(0, 1, 0), totalRot);
        const allowCard = isSingleCoverCard ? (i === 2) : ud.isTreeOrnament;
        const frontArcVis = allowCard
          ? THREE.MathUtils.smoothstep(tmpWorld.z, 1.05, 1.48)
          : 0.0;
        const onTreeMode = state.morphNebula < 0.25;
        // Delicate jewelry-sized miniature Polaroid when blended into Cover B (0.54 scale — poetic, zero patch feel!)
        const treeScale = isSingleCoverCard ? 0.54 : 0.72;
        const baseS = state.morphNebula > 0.2 ? (focusActive ? 0.84 : 1.08) : treeScale;
        card.scale.lerp(new THREE.Vector3(baseS, baseS, baseS), lRate);

        const targetOp = showCards * (onTreeMode
          ? frontArcVis * (isSingleCoverCard ? 0.94 : 1.0) * treeVis
          : (focusActive ? 0.86 : 1.0));
        card.visible = targetOp > 0.03;

        const frontPinned = onTreeMode && !isSingleCoverCard && frontArcVis > 0.80;
        card.renderOrder = onTreeMode ? (isSingleCoverCard ? 5 : 12) : 1;
        ud.shadowMesh.renderOrder = onTreeMode ? (isSingleCoverCard ? 4 : 10) : 0;
        ud.rimMesh.renderOrder = onTreeMode ? (isSingleCoverCard ? 5 : 11) : 0;
        ud.twineGroup.renderOrder = onTreeMode ? (isSingleCoverCard ? 5 : 11) : 0;
        ud.face.renderOrder = onTreeMode ? (isSingleCoverCard ? 5 : 12) : 1;
        // For single blended cover card, depthTest=true lets delicate foreground golden bokeh kiss its edges naturally!
        ud.faceMat.depthTest = !frontPinned;
        ud.shadowMat.depthTest = !frontPinned;
        ud.rimMat.depthTest = !frontPinned;
        ud.twineMat.depthTest = !frontPinned;
        ud.claspMat.depthTest = !frontPinned;
        ud.faceMat.depthWrite = targetOp > 0.55;
        const targetCardColor = focusActive ? COLOR_CARD_DIM : (isSingleCoverCard ? COLOR_CARD_WARM_TREE : COLOR_CARD_CRISP);
        ud.faceMat.color.lerp(targetCardColor, lRate);
        ud.faceMat.opacity = THREE.MathUtils.lerp(ud.faceMat.opacity, targetOp, lRate);
        ud.rimMat.opacity = THREE.MathUtils.lerp(ud.rimMat.opacity, onTreeMode ? targetOp * (isSingleCoverCard ? 0.68 : 0.42) : 0.0, lRate);
        ud.shadowMat.opacity = THREE.MathUtils.lerp(ud.shadowMat.opacity, onTreeMode ? targetOp * 0.86 : 0.0, lRate);
        const twineOp = onTreeMode ? targetOp * 0.85 : 0.0;
        ud.twineMat.opacity = THREE.MathUtils.lerp(ud.twineMat.opacity, twineOp, lRate);
        ud.claspMat.opacity = THREE.MathUtils.lerp(ud.claspMat.opacity, twineOp, lRate);
        ud.twineGroup.visible = ud.twineMat.opacity > 0.03;
      }
    }
  } else if (focusHalo.sprite.visible) {
    focusHalo.sprite.visible = false;
    focusHalo.mat.opacity = 0;
  }

  // Snow globe visibility, subtle floating transition & sparkle/Hakimi animation
  snowGlobe.group.visible = state.morphGlobe > 0.03;
  if (snowGlobe.group.visible) {
    const gs = 0.76 + 0.24 * state.morphGlobe;
    snowGlobe.group.scale.setScalar(gs);
    snowGlobe.group.position.y = Math.sin(t * 0.9) * 0.05 - (1 - state.morphGlobe) * 0.8;
    snowGlobe.update(t, renderer.getPixelRatio());
  }

  // Rolling Winter Snow Slope, Distant Fireworks, Mirror Floor (Mode 4), Sky & 2-Depth Bokeh Snow
  const landscapeVis = Math.max(0, 1 - state.morphGlobe * 1.6) * Math.max(0, 1 - state.morphNebula * 1.25);
  snowLandscape.mesh.visible = landscapeVis > 0.02;
  snowLandscape.mat.uniforms.uTime.value = t;
  snowLandscape.mat.uniforms.uOpacity.value = landscapeVis;

  // Rigid symmetrical dandelion fireworks disabled in v2.3 minimalist luxury mode (pure starry bokeh winter night!)
  fireworks.points.visible = false;
  fireworks.mat.uniforms.uOpacity.value = 0.0;

  floor.mat.uniforms.uTime.value = t;
  floor.mat.uniforms.uGlobeMode.value = state.mode === 'globe' ? 1.0 : 0.0;
  floor.mat.uniforms.uOpacity.value = state.mode === 'globe' ? 0.68 : 0.0;
  floor.mesh.visible = floor.mat.uniforms.uOpacity.value > 0.01;
  floor.mesh.position.y = state.mode === 'globe' ? -2.96 : TREE_BASE_Y - 0.74;

  underFill.intensity = state.mode === 'globe' ? 0.22 : 0.95;
  keyLight.intensity = state.mode === 'globe' ? 1.15 : 1.95;
  sky.mat.uniforms.uTime.value = t;
  ambientSnow.mat.uniforms.uTime.value = t;
  ambientSnow.mat.uniforms.uBokehFade.value = state.mode === 'globe' ? 0.28 : (state.focusedPolaroid >= 0 ? 0.35 : 1.0);

  if (state.mode === 'ascii') {
    asciiRenderer.render(t, totalRot, THEMES[state.themeId], state.catEars);
  } else {
    composer.render();
  }
}

function animate(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - prevTimestamp) / 1000));
  prevTimestamp = now;
  if (!state.paused) state.simTime += dt;
  renderFrame(dt);
  requestAnimationFrame(animate);
}

// Initial deterministic setup & start
setMode('nebula');
applyTheme('emerald');
requestAnimationFrame(animate);

// Public debug/automation handle (zero private info — used for QA verification & exports)
window.__HAKIMI_TREE__ = {
  setMode(mode) { setMode(mode); },
  setTheme(themeId) { applyTheme(themeId); },
  setCatEars(on) { setCatEars(on); },
  setCoverSinglePolaroid(on) { state.coverSinglePolaroid = Boolean(on); },
  setUiHidden(hidden) { setUiHidden(hidden); },
  setGestureExpanded(expanded) {
    setGestureExpanded(expanded);
    state.morphNebula = expanded ? 1.0 : 0.0;
    updateCameraTargetForMode();
    state.camDist = state.targetCamDist;
  },
  setGlobeImmediate(on) {
    state.morphGlobe = on ? 1.0 : 0.0;
    updateCameraTargetForMode();
    state.camDist = state.targetCamDist;
  },
  setFocusedPolaroid(idx) { setFocusedPolaroid(idx); },
  setEngraving(name, greeting = '') { applyEngraving(name, greeting, true); },
  setRotation(rad) { state.rotY = rad; state.userRotOffset = 0; state.userRotVel = 0; },
  setPaused(p) { state.paused = Boolean(p); },
  advance(seconds, steps = 10) {
    const dt = seconds / steps;
    for (let i = 0; i < steps; i += 1) {
      state.simTime += dt;
      renderFrame(dt);
    }
  },
  snap() {
    state.morphNebula = state.mode === 'gesture' && state.gestureExpanded ? 1.0 : 0.0;
    state.morphGlobe = state.mode === 'globe' ? 1.0 : 0.0;
    updateCameraTargetForMode();
    state.camDist = state.targetCamDist;
    state.camPitch = state.targetCamPitch;
    state._snapNext = true;
    renderFrame(0.016);
    state._snapNext = false;
  },
  async whenReady() {
    await Promise.all([
      whenPolaroidsReady(),
      globeHakimiReady,
      document.fonts?.ready?.catch(() => {}) || Promise.resolve(),
    ]);
    polaroidTextures.forEach((tex) => { tex.needsUpdate = true; });
    renderFrame(0.016);
    return true;
  },
  getCopyableAscii() { return generateCopyableAsciiTree(state.catEars); },
  getState() { return { ...state }; },
};
