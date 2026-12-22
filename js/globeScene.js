import * as THREE from 'three';
import { GLASS_VERTEX, GLASS_FRAGMENT } from './shaders.js';

function createWalnutTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Rich turned walnut gradient with warm espresso-to-chestnut depth
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4d2914');
  grad.addColorStop(0.28, '#381c0d');
  grad.addColorStop(0.55, '#593018');
  grad.addColorStop(0.82, '#2d1509');
  grad.addColorStop(1, '#442311');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Fine lathe wood grain rings & warm honey streaks
  for (let i = 0; i < 90; i += 1) {
    const y = (i / 90) * 256;
    const warm = i % 3 === 0;
    ctx.strokeStyle = warm ? 'rgba(138, 82, 42, 0.22)' : 'rgba(20, 9, 4, 0.28)';
    ctx.lineWidth = 1 + (i % 4) * 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.025 + i * 0.65) * 2.4 + Math.cos(x * 0.06 - i) * 1.1;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSnowHillTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Moonlit alpine snow: crisp snowy crest fading into cool arctic-blue shadow skirt
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#f4f9ff');
  grad.addColorStop(0.42, '#dce9f8');
  grad.addColorStop(0.78, '#9eb9da');
  grad.addColorStop(1, '#6f8eb6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Soft sculpted wind-blown snowdrift bands
  for (let i = 0; i < 18; i += 1) {
    const y = 18 + i * 13;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(105, 138, 182, 0.16)';
    ctx.lineWidth = 4 + (i % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.03 + i * 0.9) * 5);
    }
    ctx.stroke();
  }

  // Fine frosty micro-sparkle flecks baked into the snow texture
  let s = 42071;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i += 1) {
    const x = rand() * 512;
    const y = rand() * 210;
    const r = 0.6 + rand() * 1.4;
    ctx.fillStyle = rand() > 0.25 ? 'rgba(255,255,255,0.65)' : 'rgba(180,224,255,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createHakimiFallbackCanvas() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Subtle cozy holiday aura behind chibi Hakimi
  const halo = ctx.createRadialGradient(128, 128, 18, 128, 128, 114);
  halo.addColorStop(0, 'rgba(255, 232, 186, 0.34)');
  halo.addColorStop(1, 'rgba(255, 232, 186, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 256, 256);

  // Cute round chibi cat-girl head (instant crisp fallback until PNG sticker loads)
  ctx.save();
  ctx.translate(128, 134);

  // Cozy crimson holiday scarf / capelet
  ctx.fillStyle = '#d6455d';
  ctx.beginPath();
  ctx.ellipse(0, 56, 56, 36, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(56, 80);
  ctx.quadraticCurveTo(0, 92, -56, 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff5e4';
  ctx.beginPath();
  ctx.roundRect(-42, 34, 84, 18, 9);
  ctx.fill();

  // Cat ears
  const ear = (side) => {
    ctx.fillStyle = '#fff4f8';
    ctx.beginPath();
    ctx.moveTo(side * 16, -34);
    ctx.quadraticCurveTo(side * 42, -92, side * 56, -74);
    ctx.quadraticCurveTo(side * 60, -40, side * 44, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9ec8';
    ctx.beginPath();
    ctx.moveTo(side * 22, -34);
    ctx.quadraticCurveTo(side * 40, -72, side * 48, -62);
    ctx.quadraticCurveTo(side * 50, -38, side * 38, -20);
    ctx.closePath();
    ctx.fill();
  };
  ear(-1);
  ear(1);

  // Chibi face
  ctx.fillStyle = '#fff6f0';
  ctx.beginPath();
  ctx.arc(0, -2, 54, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheeks + sparkling eyes + happy :3 mouth
  ctx.fillStyle = 'rgba(255, 140, 180, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-28, 12, 11, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(28, 12, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#2d1c2e';
  ctx.beginPath();
  ctx.arc(-18, -2, 7.5, 0, Math.PI * 2);
  ctx.arc(18, -2, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-20.5, -4.5, 2.8, 0, Math.PI * 2);
  ctx.arc(15.5, -4.5, 2.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#6c3c48';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-5, 12, 5, 0, Math.PI);
  ctx.arc(5, 12, 5, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
  return c;
}

const SNOW_SPARKLE_VERTEX = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vTwinkle;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.5, -mvPos.z);
    float blink = pow(max(0.0, sin(uTime * (2.2 + fract(aPhase * 9.3) * 2.4) + aPhase * 38.0)), 4.0);
    vTwinkle = 0.22 + 0.78 * blink;
    gl_PointSize = clamp(aSize * uPixelRatio * (115.0 / dist) * (0.75 + 0.65 * blink), 1.5, 10.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SNOW_SPARKLE_FRAGMENT = /* glsl */ `
  varying float vTwinkle;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;
    float r = sqrt(d2) * 2.0;
    float core = exp(-r * r * 7.5);
    float crossX = exp(-abs(uv.x) * 26.0) * exp(-abs(uv.y) * 7.0);
    float crossY = exp(-abs(uv.y) * 26.0) * exp(-abs(uv.x) * 7.0);
    float a = (core * 0.85 + (crossX + crossY) * 0.4) * smoothstep(1.0, 0.32, r) * vTwinkle;
    gl_FragColor = vec4(vec3(0.86, 0.93, 1.0), a * 0.52);
  }
`;

/**
 * Mode 4: Enchanted Crystal Snow Globe & Miniature Alpine Forest featuring Hakimi.
 * Uses a custom curved studio-window Fresnel glass shader so it renders
 * crystal-clear and luminous across desktop GPUs, mobile WebGL, and SwiftShader.
 */
export function buildSnowGlobe(theme) {
  const group = new THREE.Group();
  group.position.y = 0.0;
  group.visible = false;

  const GLOBE_CENTER_Y = 0.35;
  const GLOBE_RADIUS = 2.18;

  // --- Turned Walnut Wood & Antique Brass Pedestal ---
  const woodTex = createWalnutTexture();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: 0xc28a62,
    roughness: 0.36,
    metalness: 0.14,
    envMapIntensity: 1.05,
    emissive: 0x1b0b04,
    emissiveIntensity: 0.22,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: theme.globeRing,
    roughness: 0.22,
    metalness: 0.9,
    envMapIntensity: 1.45,
    emissive: theme.globeGlow,
    emissiveIntensity: 0.1,
  });

  // Lathe silhouette for museum-grade stepped base
  const profile = [
    new THREE.Vector2(0.01, -2.92),
    new THREE.Vector2(1.96, -2.92),
    new THREE.Vector2(2.04, -2.82),
    new THREE.Vector2(1.92, -2.62),
    new THREE.Vector2(1.62, -2.42),
    new THREE.Vector2(1.56, -2.14),
    new THREE.Vector2(1.74, -1.9),
    new THREE.Vector2(1.74, -1.62),
    new THREE.Vector2(1.56, -1.46),
    new THREE.Vector2(0.01, -1.46),
  ];
  const baseGeo = new THREE.LatheGeometry(profile, 56);
  const pedestal = new THREE.Mesh(baseGeo, woodMat);
  group.add(pedestal);

  // Focused warm rim lights strictly illuminating the turned walnut pedestal (tight decay so snow/trees stay crisp!)
  const pedestalRimLeft = new THREE.PointLight(0xffb45c, 1.65, 3.6, 2.0);
  pedestalRimLeft.position.set(-2.35, -2.08, 1.05);
  group.add(pedestalRimLeft);

  const pedestalRimRight = new THREE.PointLight(0xffd28e, 1.35, 3.5, 2.0);
  pedestalRimRight.position.set(2.25, -2.25, 1.25);
  group.add(pedestalRimRight);

  // Brass collar rings
  const ringTop = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.068, 16, 64), brassMat);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.y = -1.49;
  const ringMid = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.036, 14, 64), brassMat);
  ringMid.rotation.x = Math.PI / 2;
  ringMid.position.y = -1.89;
  const ringFoot = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.044, 14, 64), brassMat);
  ringFoot.rotation.x = Math.PI / 2;
  ringFoot.position.y = -2.82;
  group.add(ringTop, ringMid, ringFoot);

  // Glowing engraved brass nameplate with cute cat emblem on front (dynamically editable via ✏️ 刻名!)
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 128;
  const pctx = plaqueCanvas.getContext('2d');
  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  plaqueTex.colorSpace = THREE.SRGBColorSpace;

  function drawPlaque(rawText) {
    const label = String(rawText || 'HAKIMI · 2026').trim().slice(0, 22) || 'HAKIMI · 2026';
    pctx.clearRect(0, 0, 512, 128);
    const pg = pctx.createLinearGradient(0, 0, 512, 128);
    pg.addColorStop(0, '#c89b4b');
    pg.addColorStop(0.5, '#f6de9d');
    pg.addColorStop(1, '#b58438');
    pctx.fillStyle = pg;
    pctx.beginPath();
    pctx.roundRect(8, 8, 496, 112, 22);
    pctx.fill();
    pctx.strokeStyle = '#6c4918';
    pctx.lineWidth = 5;
    pctx.stroke();

    // Small engraved cat-head emblem left of lettering
    pctx.save();
    pctx.translate(72, 67);
    pctx.fillStyle = '#3a220c';
    pctx.beginPath();
    pctx.arc(0, 2, 18, 0, Math.PI * 2);
    pctx.fill();
    pctx.beginPath();
    pctx.moveTo(-15, -6);
    pctx.lineTo(-18, -25);
    pctx.lineTo(-3, -13);
    pctx.moveTo(15, -6);
    pctx.lineTo(18, -25);
    pctx.lineTo(3, -13);
    pctx.fill();
    pctx.restore();

    // Auto-fit font size cleanly for both Chinese and Latin names
    let fontSize = 40;
    const maxW = 368;
    pctx.fillStyle = '#3a220c';
    pctx.textAlign = 'center';
    pctx.textBaseline = 'middle';
    while (fontSize > 22) {
      pctx.font = `700 ${fontSize}px "Georgia", "PingFang SC", "Microsoft YaHei", serif`;
      if (pctx.measureText(label).width <= maxW) break;
      fontSize -= 2;
    }
    pctx.fillText(label, 286, 66);
    plaqueTex.needsUpdate = true;
  }

  drawPlaque('HAKIMI · 2026');
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.28,
    metalness: 0.72,
    envMapIntensity: 1.3,
    emissive: 0x3b260c,
    emissiveIntensity: 0.28,
  });
  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(1.77, 1.77, 0.28, 32, 1, true, -0.34, 0.68), plaqueMat);
  plaque.position.y = -2.14;
  group.add(plaque);

  // --- Interior Moonlit Snowy Landscape + Subtle Shimmering Frost Sparkles ---
  const snowTex = createSnowHillTexture();
  const snowMat = new THREE.MeshStandardMaterial({
    map: snowTex,
    color: 0xa6bed8, // safely below bloom threshold — crisp snow relief without whiteout glare!
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.12,
    emissive: 0x071224,
    emissiveIntensity: 0.14,
  });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1.88, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.45), snowMat);
  mound.scale.set(1.0, 0.48, 1.0);
  mound.position.y = -1.78;
  group.add(mound);

  // Subtle sparkling diamond-frost glints scattered gently along the snow mound surface
  const SPARKLE_COUNT = 88;
  const sPos = new Float32Array(SPARKLE_COUNT * 3);
  const sPhase = new Float32Array(SPARKLE_COUNT);
  const sSize = new Float32Array(SPARKLE_COUNT);
  let spSeed = 918273;
  const spRand = () => {
    spSeed = (spSeed * 16807) % 2147483647;
    return (spSeed - 1) / 2147483646;
  };
  for (let i = 0; i < SPARKLE_COUNT; i += 1) {
    const a = spRand() * Math.PI * 2;
    const r = Math.sqrt(spRand()) * 1.62;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const ySurf = -1.78 + Math.sqrt(Math.max(0.01, 1.88 * 1.88 - r * r)) * 0.48 + 0.025;
    sPos[i * 3] = x;
    sPos[i * 3 + 1] = ySurf;
    sPos[i * 3 + 2] = z;
    sPhase[i] = spRand();
    sSize[i] = 0.07 + spRand() * 0.11;
  }
  const sparkleGeo = new THREE.BufferGeometry();
  sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sparkleGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));
  sparkleGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  const sparkleMat = new THREE.ShaderMaterial({
    vertexShader: SNOW_SPARKLE_VERTEX,
    fragmentShader: SNOW_SPARKLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
  });
  const snowSparkles = new THREE.Points(sparkleGeo, sparkleMat);
  group.add(snowSparkles);

  // --- Cozy Lit Alpine Cabin ---
  const cabinWood = new THREE.MeshStandardMaterial({ color: 0x3b1f10, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.12 });
  const cabin = new THREE.Group();
  cabin.position.set(-0.74, -0.94, 0.04);
  cabin.rotation.y = 0.46;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.42, 0.5), cabinWood);
  cabin.add(walls);

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 0.35, 4),
    new THREE.MeshStandardMaterial({ color: 0xaec0d4, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.12 }),
  );
  roof.position.y = 0.37;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1, 0.92);
  cabin.add(roof);

  // Glowing warm amber windows & doorway
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffc668 });
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), winMat);
  win1.position.set(-0.14, 0.02, 0.255);
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), winMat);
  win2.position.set(0.14, 0.02, 0.255);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.21), winMat);
  door.position.set(0, -0.1, 0.255);
  const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.12), winMat);
  sideWin.position.set(0.325, 0.02, 0);
  sideWin.rotation.y = Math.PI / 2;
  cabin.add(win1, win2, door, sideWin);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), cabinWood);
  chimney.position.set(0.18, 0.45, -0.1);
  cabin.add(chimney);
  group.add(cabin);

  // --- Miniature Enchanted Pine Grove + Central Hero Mini Tree (Deep Saturated Evergreen!) ---
  const pineMat = new THREE.MeshStandardMaterial({
    color: theme.globePine,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.1, // prevents RoomEnvironment IBL from washing pine green to milky mint!
    emissive: theme.globePine,
    emissiveIntensity: 0.04,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xaec2d8,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.12,
    emissive: 0x081220,
    emissiveIntensity: 0.06,
  });

  function makeMiniPine(x, y, z, scale, hasLights = false) {
    const t = new THREE.Group();
    t.position.set(x, y, z);
    t.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.28, 8), cabinWood);
    trunk.position.y = 0.14;
    t.add(trunk);

    for (let i = 0; i < 4; i += 1) {
      const r = 0.44 - i * 0.095;
      const h = 0.48 - i * 0.04;
      const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), pineMat);
      tier.position.y = 0.34 + i * 0.28;
      t.add(tier);
      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.94, h * 0.36, 9), capMat);
      snowCap.position.y = tier.position.y + h * 0.3;
      t.add(snowCap);
    }

    if (hasLights) {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: theme.starCore }),
      );
      star.position.y = 1.48;
      t.add(star);

      // Tiny fairy bulbs encircling mini hero tree
      const bulbGeo = new THREE.SphereGeometry(0.032, 8, 6);
      const bulbMat = new THREE.MeshBasicMaterial({ color: theme.garlandWarm });
      for (let i = 0; i < 20; i += 1) {
        const f = i / 20;
        const a = f * Math.PI * 6;
        const rr = (1 - f) * 0.38 + 0.06;
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(Math.cos(a) * rr, 0.26 + f * 1.02, Math.sin(a) * rr);
        t.add(bulb);
      }
    }
    return t;
  }

  group.add(
    makeMiniPine(0.46, -1.02, 0.16, 1.36, true), // Hero mini Christmas tree
    makeMiniPine(-1.14, -1.16, -0.45, 0.92),
    makeMiniPine(1.08, -1.2, -0.35, 0.85),
    makeMiniPine(-0.14, -1.1, -0.84, 1.02),
    makeMiniPine(0.92, -1.16, 0.68, 0.68),
    makeMiniPine(-1.02, -1.18, 0.68, 0.62),
  );

  // --- Hero Miniature Hakimi Front-and-Center on the Snow Hill! ---
  const fallbackTex = new THREE.CanvasTexture(createHakimiFallbackCanvas());
  fallbackTex.colorSpace = THREE.SRGBColorSpace;
  const hakimiMat = new THREE.SpriteMaterial({
    map: fallbackTex,
    color: 0xd8d2ce, // gently warm-tinted to integrate naturally into the night-lit crystal snow globe
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.04,
  });
  const hakimiSprite = new THREE.Sprite(hakimiMat);
  const HAKIMI_BASE_Y = -0.33;
  hakimiSprite.position.set(-0.04, HAKIMI_BASE_Y, 0.96);
  hakimiSprite.scale.set(1.42, 1.42, 1);
  hakimiSprite.renderOrder = 9; // renders cleanly AFTER swirling snow particles (renderOrder 2) with zero milky haze!
  group.add(hakimiSprite);

  // Soft snow contact shadow right underneath Hakimi so she feels grounded in the snow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d');
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 58);
  shGrad.addColorStop(0, 'rgba(28, 48, 82, 0.46)');
  shGrad.addColorStop(1, 'rgba(28, 48, 82, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.54),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.set(-0.04, -0.975, 0.96);
  group.add(shadowMesh);

  function setHakimiTexture(imageOrTex) {
    if (!imageOrTex) return;
    let nextTex = imageOrTex;
    if (!(imageOrTex instanceof THREE.Texture)) {
      nextTex = new THREE.Texture(imageOrTex);
      nextTex.colorSpace = THREE.SRGBColorSpace;
      nextTex.generateMipmaps = true;
      nextTex.minFilter = THREE.LinearMipmapLinearFilter;
      nextTex.needsUpdate = true;
    }
    const iw = imageOrTex.naturalWidth || imageOrTex.width || 1;
    const ih = imageOrTex.naturalHeight || imageOrTex.height || 1;
    const aspect = iw / Math.max(1, ih);
    const h = 1.42;
    hakimiSprite.scale.set(h * aspect, h, 1);
    const oldMap = hakimiMat.map;
    hakimiMat.map = nextTex;
    hakimiMat.needsUpdate = true;
    if (oldMap && oldMap !== nextTex) oldMap.dispose();
  }

  // Tiny glowing path lanterns flanking Hakimi & leading from cabin to hero tree
  const lanternGeo = new THREE.SphereGeometry(0.042, 10, 8);
  const lanternMat = new THREE.MeshBasicMaterial({ color: theme.globeGlow });
  [
    [-0.64, -0.98, 0.72],
    [0.54, -1.0, 0.98],
    [0.82, -1.06, 1.08],
  ].forEach(([lx, ly, lz]) => {
    const l = new THREE.Mesh(lanternGeo, lanternMat);
    l.position.set(lx, ly, lz);
    group.add(l);
  });

  // Gentle warm cabin-glow interior light (restrained so snow hill never clips white!)
  const interiorLight = new THREE.PointLight(theme.globeGlow, 0.72, 4.2, 1.8);
  interiorLight.position.set(-0.32, -0.68, 0.62);
  group.add(interiorLight);

  // --- Refractive Fresnel Crystal Glass Shell (Sharp Studio Window Highlights) ---
  const glassMat = new THREE.ShaderMaterial({
    vertexShader: GLASS_VERTEX,
    fragmentShader: GLASS_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uTint: { value: new THREE.Color('#9fd6ff') },
      uOpacity: { value: 0.92 },
    },
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 56, 40), glassMat);
  sphere.position.y = GLOBE_CENTER_Y;
  sphere.renderOrder = 10;
  group.add(sphere);

  function update(t, pixelRatio) {
    sparkleMat.uniforms.uTime.value = t;
    if (pixelRatio) sparkleMat.uniforms.uPixelRatio.value = pixelRatio;
    // Gentle cozy festive bob for mini Hakimi inside the snow globe
    hakimiSprite.position.y = HAKIMI_BASE_Y + Math.sin(t * 2.1) * 0.022;
  }

  function updateTheme(nextTheme) {
    brassMat.color.set(nextTheme.globeRing);
    brassMat.emissive.set(nextTheme.globeGlow);
    pineMat.color.set(nextTheme.globePine);
    pineMat.emissive.set(nextTheme.globePine);
    interiorLight.color.set(nextTheme.globeGlow);
    lanternMat.color.set(nextTheme.globeGlow);
  }

  return { group, sphere, hakimiSprite, setHakimiTexture, setPlaqueText: drawPlaque, update, updateTheme };
}
