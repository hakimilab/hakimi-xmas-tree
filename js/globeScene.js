import * as THREE from 'three';
import { GLASS_VERTEX, GLASS_FRAGMENT } from './shaders.js';

/**
 * Mode 4: Enchanted Crystal Snow Globe & Miniature Alpine Forest.
 * Uses a custom Fresnel + studio specular glass shader so it ALWAYS renders
 * crystal-clear and luminous across desktop GPUs, mobile WebGL, and SwiftShader.
 */
export function buildSnowGlobe(theme) {
  const group = new THREE.Group();
  group.position.y = 0.0;
  group.visible = false;

  const GLOBE_CENTER_Y = 0.35;
  const GLOBE_RADIUS = 2.18;

  // --- Turned Walnut Wood & Antique Brass Pedestal ---
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x2a160c,
    roughness: 0.45,
    metalness: 0.14,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: theme.globeRing,
    roughness: 0.26,
    metalness: 0.88,
    emissive: theme.globeGlow,
    emissiveIntensity: 0.08,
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
  const baseGeo = new THREE.LatheGeometry(profile, 48);
  const pedestal = new THREE.Mesh(baseGeo, woodMat);
  group.add(pedestal);

  // Brass collar rings
  const ringTop = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.068, 14, 60), brassMat);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.y = -1.49;
  const ringMid = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.036, 12, 60), brassMat);
  ringMid.rotation.x = Math.PI / 2;
  ringMid.position.y = -1.89;
  const ringFoot = new THREE.Mesh(new THREE.TorusGeometry(1.98, 0.044, 12, 60), brassMat);
  ringFoot.rotation.x = Math.PI / 2;
  ringFoot.position.y = -2.82;
  group.add(ringTop, ringMid, ringFoot);

  // Glowing engraved brass nameplate on front
  const plaqueCanvas = document.createElement('canvas');
  plaqueCanvas.width = 512;
  plaqueCanvas.height = 128;
  const pctx = plaqueCanvas.getContext('2d');
  const pg = pctx.createLinearGradient(0, 0, 512, 128);
  pg.addColorStop(0, '#c89b4b');
  pg.addColorStop(0.5, '#f4d996');
  pg.addColorStop(1, '#b58438');
  pctx.fillStyle = pg;
  pctx.beginPath();
  pctx.roundRect(8, 8, 496, 112, 22);
  pctx.fill();
  pctx.strokeStyle = '#6c4918';
  pctx.lineWidth = 5;
  pctx.stroke();
  pctx.fillStyle = '#3a220c';
  pctx.font = '700 42px "Georgia", serif';
  pctx.textAlign = 'center';
  pctx.fillText('HAKIMI · 2026', 256, 78);

  const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.3,
    metalness: 0.72,
    emissive: 0x3b260c,
    emissiveIntensity: 0.25,
  });
  const plaque = new THREE.Mesh(new THREE.CylinderGeometry(1.77, 1.77, 0.28, 32, 1, true, -0.34, 0.68), plaqueMat);
  plaque.position.y = -2.14;
  group.add(plaque);

  // --- Interior Snowy Landscape ---
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xc2cfe0,
    roughness: 0.85,
    metalness: 0.02,
    emissive: 0x0c1420,
    emissiveIntensity: 0.18,
  });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1.88, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.45), snowMat);
  mound.scale.set(1.0, 0.48, 1.0);
  mound.position.y = -1.78;
  group.add(mound);

  // Dark velvety backdrop disc behind cabin so silhouette reads razor-sharp
  const cabinWood = new THREE.MeshStandardMaterial({ color: 0x3b2012, roughness: 0.82 });
  const cabin = new THREE.Group();
  cabin.position.set(-0.55, -0.92, 0.18);
  cabin.rotation.y = 0.42;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.52), cabinWood);
  cabin.add(walls);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.36, 4), new THREE.MeshStandardMaterial({ color: 0xd4dfec, roughness: 0.72 }));
  roof.position.y = 0.38;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.08, 1, 0.92);
  cabin.add(roof);

  // Glowing warm amber windows & doorway
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffc666 });
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), winMat);
  win1.position.set(-0.14, 0.02, 0.265);
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), winMat);
  win2.position.set(0.14, 0.02, 0.265);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.22), winMat);
  door.position.set(0, -0.1, 0.265);
  const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.13), winMat);
  sideWin.position.set(0.335, 0.02, 0);
  sideWin.rotation.y = Math.PI / 2;
  cabin.add(win1, win2, door, sideWin);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), cabinWood);
  chimney.position.set(0.18, 0.46, -0.1);
  cabin.add(chimney);
  group.add(cabin);

  // --- Miniature Enchanted Pine Grove + Central Hero Mini Tree ---
  const pineMat = new THREE.MeshStandardMaterial({
    color: theme.globePine,
    roughness: 0.72,
    metalness: 0.06,
    emissive: theme.globePine,
    emissiveIntensity: 0.08,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xc8d8ea,
    roughness: 0.8,
    emissive: 0x0a1422,
    emissiveIntensity: 0.08,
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
    makeMiniPine(0.35, -1.02, 0.22, 1.38, true), // Hero mini Christmas tree
    makeMiniPine(-1.12, -1.16, -0.45, 0.92),
    makeMiniPine(1.08, -1.2, -0.35, 0.85),
    makeMiniPine(-0.18, -1.1, -0.82, 1.02),
    makeMiniPine(0.84, -1.14, 0.72, 0.7),
    makeMiniPine(-0.96, -1.18, 0.72, 0.64),
  );

  // Tiny glowing path lanterns
  const lanternGeo = new THREE.SphereGeometry(0.048, 10, 8);
  const lanternMat = new THREE.MeshBasicMaterial({ color: theme.globeGlow });
  [
    [-0.18, -0.94, 0.64],
    [0.08, -0.98, 0.95],
    [0.36, -1.02, 1.18],
  ].forEach(([lx, ly, lz]) => {
    const l = new THREE.Mesh(lanternGeo, lanternMat);
    l.position.set(lx, ly, lz);
    group.add(l);
  });

  // Warm interior under-glow point light (balanced for crisp contrast!)
  const interiorLight = new THREE.PointLight(theme.globeGlow, 1.45, 5.5, 1.8);
  interiorLight.position.set(-0.35, -0.42, 0.55);
  group.add(interiorLight);

  // --- Refractive Fresnel Crystal Glass Shell ---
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
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 48, 36), glassMat);
  sphere.position.y = GLOBE_CENTER_Y;
  sphere.renderOrder = 10;
  group.add(sphere);

  function updateTheme(nextTheme) {
    brassMat.color.set(nextTheme.globeRing);
    brassMat.emissive.set(nextTheme.globeGlow);
    pineMat.color.set(nextTheme.globePine);
    pineMat.emissive.set(nextTheme.globePine);
    interiorLight.color.set(nextTheme.globeGlow);
  }

  return { group, sphere, updateTheme };
}
