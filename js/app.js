import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { THEMES, THEME_ORDER, applyThemeCss } from './themes.js';
import { PARTICLE_VERTEX, PARTICLE_FRAGMENT } from './shaders.js';
import {
  buildHeroParticleData,
  recolorHeroParticles,
  buildSilkRibbons,
  buildOrnamentsAndGifts,
  buildStarTopper,
  buildFloorMirror,
  buildSkyDome,
  buildAmbientSnow,
  buildAsciiSamplePoints,
  treeOuterRadius,
  TREE_BASE_Y,
  TREE_HEIGHT,
} from './geometry.js';
import { buildSnowGlobe } from './globeScene.js';
import { getDefaultPolaroidSpecs, createPolaroidCanvas } from './polaroids.js';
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
renderer.toneMappingExposure = 0.96;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 120);
camera.position.set(0, 1.35, 12.2);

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
  0.34, // strength (silky, zero whiteout!)
  0.42, // radius
  0.76, // threshold (protects cream Polaroids & snow globe!)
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
const heroPoints = new THREE.Points(heroData.geometry, heroMat);
worldGroup.add(heroPoints);

const ribbons = buildSilkRibbons(initialTheme);
worldGroup.add(ribbons.group);

const ornaments = buildOrnamentsAndGifts(initialTheme);
worldGroup.add(ornaments.group);

const topper = buildStarTopper(initialTheme);
worldGroup.add(topper.group);

const floor = buildFloorMirror(initialTheme);
scene.add(floor.mesh);

const ambientSnow = buildAmbientSnow(initialTheme);
scene.add(ambientSnow.points);

const snowGlobe = buildSnowGlobe(initialTheme);
scene.add(snowGlobe.group);

// --- 12 Glowing Polaroid Keepsake Frames (Mode 2 star attraction!) ---
const polaroidSpecs = getDefaultPolaroidSpecs();
const polaroidGroup = new THREE.Group();
const polaroidCards = [];
const polaroidTextures = [];
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let customPhotoCursor = 0;

function createPolaroidCardMesh(spec, idx) {
  const texCanvas = createPolaroidCanvas(spec, idx);
  const tex = new THREE.CanvasTexture(texCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  polaroidTextures.push(tex);

  const cardGroup = new THREE.Group();
  const faceGeo = new THREE.PlaneGeometry(1.12, 1.36);
  const faceMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xc2bcb3, // safely below bloom threshold for ultra-crisp text & art!
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.userData.polaroidIndex = idx;

  // Soft golden hairline backing frame glow
  const rimGeo = new THREE.PlaneGeometry(1.17, 1.41);
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0xc9a362,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.position.z = -0.015;
  cardGroup.add(rim, face);

  // Orbit positions: subtly tucked on tree skirt vs wide 360 nebula gallery
  const frac = idx / polaroidSpecs.length;
  const treeAngle = frac * Math.PI * 2 + 0.4;
  const treeH = 0.14 + (idx % 4) * 0.17;
  const treeR = treeOuterRadius(treeH) + 0.42;

  const nebAngle = frac * Math.PI * 2;
  const nebRadius = 4.65 + (idx % 2) * 0.65;
  const nebY = 0.55 + Math.sin(frac * Math.PI * 4) * 0.95;

  cardGroup.userData = {
    idx,
    face,
    faceMat,
    rimMat,
    spec,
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
  bloomPass.setSize(w, h);

  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  heroMat.uniforms.uPixelRatio.value = dpr;
  ambientSnow.mat.uniforms.uPixelRatio.value = dpr;

  // Frame tree gracefully in both wide 16:9 AND narrow 3:4 portrait!
  const isPortrait = h > w * 1.05;
  heroMat.uniforms.uSizeScale.value = isPortrait ? 0.92 : 1.0;
  updateCameraTargetForMode();

  asciiRenderer.resize(w, h, dpr);
}

function updateCameraTargetForMode() {
  const isPortrait = window.innerHeight > window.innerWidth * 1.05;
  if (state.mode === 'globe') {
    state.targetCamDist = isPortrait ? 13.8 : 10.6;
    state.targetCamPitch = 0.14;
  } else if (state.mode === 'gesture' && state.gestureExpanded) {
    state.targetCamDist = isPortrait ? 15.2 : 11.4;
    state.targetCamPitch = 0.05;
  } else {
    state.targetCamDist = isPortrait ? 17.8 : 15.6;
    state.targetCamPitch = 0.06;
  }
}

window.addEventListener('resize', handleResize);
handleResize();

// --- State Mutators ---
function applyTheme(themeId) {
  if (!THEMES[themeId]) return;
  state.themeId = themeId;
  const theme = applyThemeCss(themeId);

  recolorHeroParticles(heroData.geometry, heroData.roleFlags, theme);
  ribbons.materials.forEach(({ mat }) => {
    mat.uniforms.uColorA.value.set(theme.ribbonA);
    mat.uniforms.uColorB.value.set(theme.ribbonB);
  });
  ornaments.updateTheme(theme);
  topper.updateTheme(theme);
  floor.mat.uniforms.uGlow.value.set(theme.floorGlow);
  floor.mat.uniforms.uAccent.value.set(theme.floorAccent);
  sky.mat.uniforms.uTop.value.set(theme.bgTop);
  sky.mat.uniforms.uMid.value.set(theme.bgMid);
  sky.mat.uniforms.uHorizon.value.set(theme.bgHorizon);
  sky.mat.uniforms.uAuroraA.value.set(theme.auroraA);
  sky.mat.uniforms.uAuroraB.value.set(theme.auroraB);
  ambientSnow.mat.uniforms.uColor.value.set(theme.snowTint);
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

  const lookY = state.mode === 'globe' ? -0.68 : state.mode === 'gesture' && state.gestureExpanded ? 0.3 : 0.22;
  camera.position.set(
    0,
    lookY + Math.sin(state.camPitch) * state.camDist,
    Math.cos(state.camPitch) * state.camDist,
  );
  camera.lookAt(0, lookY, 0);

  const totalRot = state.rotY + state.userRotOffset;
  worldGroup.rotation.y = totalRot;
  snowGlobe.group.rotation.y = totalRot * 0.55;

  // Morph uniforms
  heroMat.uniforms.uTime.value = t;
  heroMat.uniforms.uMorphNebula.value = state.morphNebula;
  heroMat.uniforms.uMorphGlobe.value = state.morphGlobe;
  heroMat.uniforms.uSwirlBoost.value = state.swirlBoost;

  // Update solid ornaments / ribbons / star topper visibility gracefully
  const treeVis = Math.max(0, 1 - state.morphGlobe * 1.5);
  ribbons.materials.forEach(({ mat, baseOpacity }) => {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uOpacity.value = baseOpacity * treeVis * Math.max(0, 1 - state.morphNebula * 1.2);
  });
  ornaments.updateMorph(state.morphNebula, state.morphGlobe);

  const starScale = Math.max(0.001, treeVis * Math.max(0, 1 - state.morphNebula * 1.25));
  topper.group.visible = starScale > 0.04;
  topper.group.scale.setScalar(starScale);
  topper.starMesh.rotation.y = Math.sin(t * 0.55) * 0.35; // keep faceted front visible cleanly!
  topper.catCrown.rotation.y = Math.sin(t * 0.8) * 0.14;
  const pulse = 2.4 + Math.sin(t * 2.1) * 0.25;
  topper.glowSprite.scale.set(pulse, pulse, 1);

  // Polaroid animation (Mode 2)
  const isGesture = state.mode === 'gesture';
  const showCards = isGesture ? 1.0 : 0.0;
  const focusActive = state.focusedPolaroid >= 0;

  polaroidGroup.visible = isGesture || state.morphNebula > 0.05;
  if (polaroidGroup.visible) {
    const invWorldQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -totalRot, 0));
    const camDir = new THREE.Vector3(0, 0, 1);
    const localTargetPos = new THREE.Vector3(0, lookY + 0.18, state.camDist - 3.65).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      -totalRot,
    );
    // Project camera-forward position for focused polaroid (centered cleanly above bottom dock!)
    const focusAnchorY = lookY + (window.innerHeight > window.innerWidth ? 0.35 : 0.52);
    const camWorldTarget = camera.position.clone().add(
      new THREE.Vector3(0, focusAnchorY, 0).sub(camera.position).normalize().multiplyScalar(4.45),
    );
    const focusLocal = worldGroup.worldToLocal(camWorldTarget.clone());

    for (let i = 0; i < polaroidCards.length; i += 1) {
      const card = polaroidCards[i];
      const ud = card.userData;
      const isFocused = i === state.focusedPolaroid;
      const bob = Math.sin(t * 1.1 + ud.phase) * 0.09;

      const baseTarget = new THREE.Vector3().lerpVectors(ud.treePos, ud.nebPos, state.morphNebula);
      baseTarget.y += bob;

      const lRate = state._snapNext ? 1.0 : 0.18;
      if (isFocused) {
        card.position.lerp(focusLocal, lRate);
        card.quaternion.slerp(camera.quaternion.clone().premultiply(invWorldQ), lRate);
        card.scale.lerp(new THREE.Vector3(1.1, 1.1, 1.1), lRate);
        ud.faceMat.opacity = THREE.MathUtils.lerp(ud.faceMat.opacity, 1.0, lRate);
        ud.rimMat.opacity = THREE.MathUtils.lerp(ud.rimMat.opacity, 0.38, lRate);
      } else {
        card.position.lerp(baseTarget, lRate);
        const faceCam = camera.quaternion.clone().premultiply(invWorldQ);
        card.quaternion.slerp(faceCam, lRate);
        const s = state.morphNebula > 0.2 ? 0.96 : 0.42;
        card.scale.lerp(new THREE.Vector3(s, s, s), lRate);
        const targetOp = showCards * (focusActive ? 0.32 : state.morphNebula > 0.2 ? 0.98 : 0.72);
        ud.faceMat.opacity = THREE.MathUtils.lerp(ud.faceMat.opacity, targetOp, lRate);
        ud.rimMat.opacity = THREE.MathUtils.lerp(ud.rimMat.opacity, targetOp * 0.35, lRate);
      }
      void camDir;
      void localTargetPos;
    }
  }

  // Snow globe visibility & subtle floating scale transition
  snowGlobe.group.visible = state.morphGlobe > 0.03;
  if (snowGlobe.group.visible) {
    const gs = 0.76 + 0.24 * state.morphGlobe;
    snowGlobe.group.scale.setScalar(gs);
    snowGlobe.group.position.y = Math.sin(t * 0.9) * 0.06 - (1 - state.morphGlobe) * 0.8;
  }

  // Floor & sky & ambient snow
  floor.mat.uniforms.uTime.value = t;
  floor.mat.uniforms.uOpacity.value = state.mode === 'globe' ? 0.42 : (0.76 * (1 - state.morphNebula * 0.78));
  floor.mesh.position.y = state.mode === 'globe' ? -2.96 : TREE_BASE_Y - 0.74;
  // Slightly soften ambient fill in Snow Globe mode so walnut wood & glowing cabin pop dramatically!
  underFill.intensity = state.mode === 'globe' ? 0.32 : 0.85;
  sky.mat.uniforms.uTime.value = t;
  ambientSnow.mat.uniforms.uTime.value = t;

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
  getCopyableAscii() { return generateCopyableAsciiTree(state.catEars); },
  getState() { return { ...state }; },
};
