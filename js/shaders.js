/**
 * Custom GLSL shaders tuned for ACES Filmic + subtle high-threshold Bloom.
 * Produces rich jewel-like saturated colors, zero blown-out white mush,
 * and zero hard square pixel artifacts anywhere.
 */

export const PARTICLE_VERTEX = /* glsl */ `
  attribute vec3 aPosNebula;
  attribute vec3 aPosGlobe;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 0: pine needle, 1: fairy light, 2: halo dust, 3: globe swirl

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMorphNebula;
  uniform float uMorphGlobe;
  uniform float uSwirlBoost;
  uniform float uSizeScale;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;

  void main() {
    float t = uTime;

    // Gentle organic breeze on sculpted tree boughs
    vec3 treePos = position;
    float breathe = sin(t * 1.05 + aPhase * 6.2831 + treePos.y * 0.52) * 0.024;
    treePos.x += breathe * (0.45 + 0.1 * max(0.0, treePos.y + 3.0));
    treePos.z += cos(t * 0.88 + aPhase * 6.2831) * 0.02;

    // Gently swirling 360 nebula galaxy
    vec3 nebPos = aPosNebula;
    float nebAngle = t * (0.075 + fract(aPhase * 7.3) * 0.06);
    float cs = cos(nebAngle);
    float sn = sin(nebAngle);
    nebPos.xz = mat2(cs, -sn, sn, cs) * nebPos.xz;
    nebPos.y += sin(t * 0.65 + aPhase * 12.0) * 0.14;

    // Gentle snow swirl confined strictly inside the crystal globe (r <= 2.0)
    vec3 globePos = aPosGlobe;
    if (aKind > 2.5) {
      float gAngle = t * (0.28 + uSwirlBoost * 1.45) + aPhase * 6.2831;
      float gc = cos(gAngle * 0.5);
      float gs = sin(gAngle * 0.5);
      globePos.xz = mat2(gc, -gs, gs, gc) * globePos.xz;
      globePos.y = mod(globePos.y - t * (0.22 + uSwirlBoost * 0.68) + 1.45, 2.95) - 1.15;
      vec3 rel = globePos - vec3(0.0, 0.35, 0.0);
      float rr = length(rel);
      if (rr > 1.98) globePos = vec3(0.0, 0.35, 0.0) + normalize(rel) * 1.96;
    }

    vec3 morphed = mix(treePos, nebPos, uMorphNebula);
    morphed = mix(morphed, globePos, uMorphGlobe);

    // Subtle upward shimmer wave along boughs
    float wave = smoothstep(0.45, 1.0, sin(treePos.y * 0.85 - t * 1.65 + aPhase * 1.6) * 0.5 + 0.5);
    float twinkle = 0.72 + 0.28 * sin(t * (1.8 + fract(aPhase * 13.7) * 3.0) + aPhase * 25.0);

    vec4 mvPosition = modelViewMatrix * vec4(morphed, 1.0);
    float dist = max(1.5, -mvPosition.z);

    float kindSize = aSize;
    float alpha = 0.45;
    vec3 col = aColor;

    if (aKind < 0.5) {
      // Lush saturated jewel pine needles — rich glow without washing to white!
      col *= (1.02 + wave * 0.34) * (0.88 + 0.22 * twinkle);
      alpha = mix(0.68, 0.42, uMorphNebula) * (1.0 - smoothstep(0.0, 0.5, uMorphGlobe));
    } else if (aKind < 1.5) {
      // Crisp jewel fairy lights (sparkle gently above bloom threshold)
      float glowPulse = 0.55 + 0.65 * pow(max(0.0, sin(t * 2.4 + aPhase * 31.0)), 2.0);
      kindSize *= (0.98 + 0.26 * glowPulse);
      col *= (1.2 + glowPulse * 0.72);
      alpha = mix(0.96, 0.85, uMorphNebula) * (1.0 - smoothstep(0.0, 0.45, uMorphGlobe));
    } else if (aKind < 2.5) {
      // Whisper-soft outer ambient bokeh dust
      kindSize *= (0.95 + 0.22 * twinkle);
      alpha = mix(0.36, 0.4, uMorphNebula) * (0.5 + 0.5 * twinkle) * (1.0 - smoothstep(0.0, 0.35, uMorphGlobe));
    } else {
      // Sparkling delicate snow motes swirling clearly inside the crystal globe
      kindSize *= 0.88;
      alpha = smoothstep(0.35, 1.0, uMorphGlobe) * (0.62 + 0.32 * twinkle);
      if (fract(aPhase * 17.3) > 0.52) alpha = 0.0;
    }

    float ptSize = kindSize * uPixelRatio * uSizeScale * (175.0 / dist);
    gl_PointSize = clamp(ptSize, 0.0, aKind > 1.5 && aKind < 2.5 ? 36.0 : 28.0);
    gl_Position = projectionMatrix * mvPosition;

    vColor = col;
    vAlpha = alpha;
    vKind = aKind;
  }
`;

export const PARTICLE_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;

    float r = sqrt(d2) * 2.0;
    float core = exp(-r * r * (vKind < 0.5 ? 4.2 : 8.5));
    float halo = exp(-r * r * (vKind < 0.5 ? 1.85 : 2.8)) * (vKind < 0.5 ? 0.52 : 0.38);
    float edgeFade = smoothstep(1.0, 0.42, r);

    float intensity = (core * 0.92 + halo) * edgeFade;
    vec3 finalCol = vColor;

    if (vKind > 0.5 && vKind < 1.5) {
      // Fairy jewel cross sparkle (tiny & crisp)
      float ax = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 10.0);
      float ay = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 10.0);
      intensity = (core * 1.1 + halo * 0.75 + (ax + ay) * 0.45) * edgeFade;
      finalCol = mix(vColor, vec3(1.0, 0.98, 0.92), core * 0.42);
    } else if (vKind > 1.5 && vKind < 2.5) {
      // Soft creamy ambient orb
      intensity = smoothstep(1.0, 0.25, r) * 0.42 + exp(-r * r * 5.0) * 0.3;
    } else if (vKind > 2.5) {
      // Tiny crisp globe snow speck
      intensity = exp(-r * r * 6.5) * edgeFade;
    }

    gl_FragColor = vec4(finalCol, intensity * vAlpha);
  }
`;

export const SNOW_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vAlpha;
  varying float vBlur;

  void main() {
    vec3 p = position;
    float fall = mod(uTime * aSpeed + aPhase * 20.0, 20.0);
    p.y = 10.5 - fall;
    p.x += sin(uTime * 0.32 + aPhase * 14.0 + p.y * 0.32) * 0.65;
    p.z += cos(uTime * 0.26 + aPhase * 11.0 + p.y * 0.22) * 0.55;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float dist = max(1.8, -mvPos.z);

    gl_PointSize = clamp(aSize * uPixelRatio * (135.0 / dist), 1.4, 24.0);
    gl_Position = projectionMatrix * mvPos;

    vBlur = smoothstep(8.0, 3.0, dist);
    float heightFade = smoothstep(-6.2, -3.5, p.y) * smoothstep(10.5, 7.6, p.y);
    vAlpha = (0.28 + 0.38 * fract(aPhase * 5.7)) * heightFade;
  }
`;

export const SNOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vBlur;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float r = length(uv) * 2.0;
    if (r > 1.0) discard;
    float sharp = exp(-r * r * 6.0);
    float bokeh = smoothstep(1.0, 0.35, r) * 0.48;
    float shape = mix(sharp, bokeh, vBlur);
    gl_FragColor = vec4(uColor, shape * vAlpha);
  }
`;

export const RIBBON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const RIBBON_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    // Graceful silky taper on both ends so ribbon dissolves seamlessly
    float ends = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
    float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
    edge = pow(max(0.0, edge), 1.9);

    float flow = sin(vUv.x * 32.0 - uTime * 2.1) * 0.5 + 0.5;
    float sparkle = pow(max(0.0, sin(vUv.x * 78.0 - uTime * 3.4)), 12.0);

    vec3 col = mix(uColorA, uColorB, 0.25 + 0.5 * flow) + uColorB * sparkle * 0.65;
    float alpha = ends * edge * (0.48 + 0.52 * flow) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const FLOOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const FLOOR_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uGlow;
  uniform vec3 uAccent;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float innerMirror = exp(-r * r * 9.5) * 0.58;
    float widePool = exp(-r * r * 2.8) * 0.36;
    float rings = (sin(r * 22.0 - uTime * 0.7) * 0.5 + 0.5) * exp(-r * 4.2) * 0.16;

    // Circular micro ice-crystal glints (always positive brightness — ZERO dark dots!)
    vec2 scaled = p * 38.0;
    vec2 cell = floor(scaled);
    vec2 local = fract(scaled) - 0.5;
    float h = hash(cell);
    vec2 jitter = (vec2(hash(cell + 1.3), hash(cell + 7.1)) - 0.5) * 0.42;
    float d = length(local - jitter);
    float star = exp(-d * d * 42.0);
    float blink = 0.3 + 0.7 * (sin(uTime * 2.4 + h * 55.0) * 0.5 + 0.5);
    float glint = step(0.955, h) * star * blink * exp(-r * 2.2);

    vec3 col = uGlow * (widePool + rings) + uAccent * (innerMirror * 0.55 + glint * 1.15);
    float fade = smoothstep(1.0, 0.28, r);
    gl_FragColor = vec4(col, fade * (innerMirror + widePool + rings + glint * 0.9) * uOpacity);
  }
`;

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uAuroraA;
  uniform vec3 uAuroraB;
  varying vec3 vDir;

  void main() {
    float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.32, 0.56, h));
    col = mix(col, uTop, smoothstep(0.56, 0.92, h));

    float band = sin(vDir.x * 3.4 + uTime * 0.14) * 0.1 + cos(vDir.z * 2.6 - uTime * 0.1) * 0.05;
    float ay = smoothstep(0.1, 0.28, vDir.y - band) * smoothstep(0.7, 0.3, vDir.y - band);
    float curtain = sin(vDir.x * 10.0 + vDir.z * 4.5 + uTime * 0.24) * 0.5 + 0.5;
    float aurora = ay * (0.24 + 0.76 * curtain) * 0.12;
    col += mix(uAuroraA, uAuroraB, smoothstep(-0.6, 0.6, vDir.x)) * aurora;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const GLASS_VERTEX = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const GLASS_FRAGMENT = /* glsl */ `
  uniform vec3 uTint;
  uniform float uOpacity;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float ndv = max(0.0, abs(dot(N, V)));
    // Razor-clean optical rim so interior stays crystal transparent!
    float fresnel = pow(1.0 - ndv, 3.8);
    float rim = pow(1.0 - ndv, 8.5);

    // Crisp curved window reflections (kept toned down below white blowout)
    vec3 L1 = normalize(vec3(-0.56, 0.64, 0.52));
    vec3 H1 = normalize(L1 + V);
    float spec1 = pow(max(0.0, dot(N, H1)), 140.0);

    vec3 L2 = normalize(vec3(0.68, 0.24, 0.68));
    vec3 H2 = normalize(L2 + V);
    float spec2 = pow(max(0.0, dot(N, H2)), 48.0) * 0.35;

    // Curved vertical window sheen on upper left quadrant
    float sheenX = smoothstep(-0.78, -0.52, N.x) * smoothstep(-0.22, -0.44, N.x);
    float sheenY = smoothstep(0.12, 0.36, N.y) * smoothstep(0.86, 0.58, N.y);
    float arc = sheenX * sheenY * 0.28;

    vec3 col = uTint * (0.25 + fresnel * 0.9) + vec3(1.0, 0.97, 0.92) * (rim * 0.95 + spec1 * 1.15 + spec2 + arc);
    float alpha = (0.015 + fresnel * 0.36 + rim * 0.42 + spec1 * 0.72 + spec2 * 0.3 + arc * 0.42) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
  }
`;
