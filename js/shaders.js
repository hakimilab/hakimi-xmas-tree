/**
 * Custom GLSL shaders for Hakimi Xmas Tree v2.0 Cinema Masterpiece.
 * STRICT GLSL ES COMPLIANCE: Every smoothstep(lo, hi, x) uses lo < hi (NEVER inverted edge0 > edge1!)
 * so ZERO square pixel artifacts appear on SwiftShader, ANGLE, desktop, or mobile GPUs!
 */

export const FOLIAGE_VERTEX = /* glsl */ `
  attribute vec3 aPosNebula;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aShade; // 0: deep interior foliage tuft, 1: sunlit/frosted outer pine tip

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMorphNebula;
  uniform float uMorphGlobe;
  uniform float uSizeScale;
  uniform float uBrightnessBoost;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vShade;

  void main() {
    float t = uTime;

    vec3 treePos = position;
    float breathe = sin(t * 0.92 + aPhase * 6.2831 + treePos.y * 0.45) * 0.018;
    treePos.x += breathe * (0.35 + 0.1 * max(0.0, treePos.y + 3.0));
    treePos.z += cos(t * 0.80 + aPhase * 6.2831) * 0.015;

    vec3 nebPos = aPosNebula;
    float nebAngle = t * (0.07 + fract(aPhase * 7.3) * 0.055);
    float cs = cos(nebAngle);
    float sn = sin(nebAngle);
    nebPos.xz = mat2(cs, -sn, sn, cs) * nebPos.xz;
    nebPos.y += sin(t * 0.65 + aPhase * 12.0) * 0.14;

    vec3 morphed = mix(treePos, nebPos, uMorphNebula);
    vec4 mvPosition = modelViewMatrix * vec4(morphed, 1.0);
    float dist = max(1.5, -mvPosition.z);

    // Rich directional moonlight + warm internal lantern depth shading across the boughs
    vec3 worldNorm = normalize(normalMatrix * normalize(vec3(treePos.x, 0.52, treePos.z) + vec3(0.0001)));
    float keyLit = clamp(dot(worldNorm, normalize(vec3(-0.30, 0.55, 0.78))) * 0.5 + 0.5, 0.0, 1.0);
    float shimmer = 0.94 + 0.12 * sin(t * 1.6 + aPhase * 22.0 + treePos.y * 0.9);

    vec3 col = aColor * (0.68 + 0.52 * keyLit) * shimmer * uBrightnessBoost;

    float vis = 1.0 - smoothstep(0.0, 0.42, uMorphGlobe);
    float nebThin = 1.0;
    if (uMorphNebula > 0.08 && fract(aPhase * 23.7) > 0.22) {
      nebThin = 1.0 - smoothstep(0.08, 0.72, uMorphNebula);
    }
    float alpha = mix(0.94, 0.42, uMorphNebula) * vis * nebThin;

    float ptSize = aSize * uPixelRatio * uSizeScale * (188.0 / dist);
    gl_PointSize = clamp(ptSize, 0.0, 34.0 * uPixelRatio);
    gl_Position = projectionMatrix * mvPosition;

    vColor = col;
    vAlpha = alpha;
    vShade = aShade;
  }
`;

export const FOLIAGE_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShade;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;

    float r = sqrt(d2) * 2.0;
    // Soft plush overlapping pine tuft (strict lo < hi smoothstep!)
    float tuft = 1.0 - smoothstep(0.15, 0.98, r);
    float core = exp(-r * r * 3.0);
    float shape = mix(tuft * 0.88, core * 0.95 + tuft * 0.35, vShade);

    vec3 col = vColor + vec3(0.06, 0.07, 0.08) * core * vShade;
    gl_FragColor = vec4(col, clamp(shape, 0.0, 1.0) * vAlpha);
  }
`;

export const PARTICLE_VERTEX = /* glsl */ `
  attribute vec3 aPosNebula;
  attribute vec3 aPosGlobe;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind; // 1: fairy light, 2: ambient stardust, 3: globe swirl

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

    vec3 treePos = position;
    float breathe = sin(t * 0.95 + aPhase * 6.2831 + treePos.y * 0.48) * 0.018;
    treePos.x += breathe * (0.4 + 0.1 * max(0.0, treePos.y + 3.0));
    treePos.z += cos(t * 0.82 + aPhase * 6.2831) * 0.015;

    vec3 nebPos = aPosNebula;
    float nebAngle = t * (0.075 + fract(aPhase * 7.3) * 0.06);
    float cs = cos(nebAngle);
    float sn = sin(nebAngle);
    nebPos.xz = mat2(cs, -sn, sn, cs) * nebPos.xz;
    nebPos.y += sin(t * 0.65 + aPhase * 12.0) * 0.14;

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

    float twinkle = 0.64 + 0.36 * sin(t * (2.1 + fract(aPhase * 13.7) * 3.4) + aPhase * 29.0);

    vec4 mvPosition = modelViewMatrix * vec4(morphed, 1.0);
    float dist = max(1.5, -mvPosition.z);

    float kindSize = aSize;
    float alpha = 0.5;
    vec3 col = aColor;

    if (aKind < 1.5) {
      // Kind 1: Intensely sparkling warm jewel fairy-light micro-bulbs!
      float spark = pow(max(0.0, sin(t * (2.3 + fract(aPhase * 7.1) * 2.5) + aPhase * 37.0)), 2.2);
      kindSize *= (1.06 + 0.42 * spark);
      col *= (1.42 + spark * 1.10);
      alpha = mix(0.99, 0.78, uMorphNebula) * (1.0 - smoothstep(0.0, 0.45, uMorphGlobe));
    } else if (aKind < 2.5) {
      // Kind 2: Creamy floating atmospheric stardust bokeh
      kindSize *= (0.95 + 0.25 * twinkle);
      alpha = mix(0.40, 0.32, uMorphNebula) * (0.52 + 0.48 * twinkle) * (1.0 - smoothstep(0.0, 0.35, uMorphGlobe));
    } else {
      // Kind 3: Mode 4 Snow Globe snowflakes
      kindSize *= 1.05;
      float zDepth = smoothstep(-2.0, 1.6, globePos.z);
      col *= (0.76 + 0.18 * twinkle);
      alpha = smoothstep(0.32, 1.0, uMorphGlobe) * (0.52 + 0.30 * twinkle) * (0.35 + 0.65 * zDepth);
      if (fract(aPhase * 17.3) > 0.34) alpha = 0.0;
    }

    float ptSize = kindSize * uPixelRatio * uSizeScale * (186.0 / dist);
    float maxPt = aKind > 2.5 ? 5.2 * uPixelRatio : (aKind > 1.5 ? 28.0 * uPixelRatio : 24.0 * uPixelRatio);
    gl_PointSize = clamp(ptSize, (aKind > 2.5 && alpha > 0.05) ? 1.5 * uPixelRatio : 0.0, maxPt);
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
    float circleMask = pow(1.0 - smoothstep(0.16, 0.96, r), 1.45);
    vec3 finalCol = vColor;
    float intensity = 0.0;

    if (vKind < 1.5) {
      float core = exp(-r * r * 10.5);
      float halo = exp(-r * r * 2.6) * 0.58;
      float ax = exp(-abs(uv.x) * 32.0) * exp(-abs(uv.y) * 10.0);
      float ay = exp(-abs(uv.y) * 32.0) * exp(-abs(uv.x) * 10.0);
      intensity = (core * 1.25 + halo + (ax + ay) * 0.45) * circleMask;
      finalCol = mix(vColor, vec3(1.0, 0.99, 0.94), core * 0.48);
    } else if (vKind < 2.5) {
      float disk = (1.0 - smoothstep(0.45, 0.98, r)) * 0.45;
      float center = exp(-r * r * 4.2) * 0.36;
      intensity = (disk + center) * circleMask;
    } else {
      float snowCore = exp(-r * r * 5.8);
      float snowHalo = (1.0 - smoothstep(0.28, 0.98, r)) * 0.28;
      intensity = (snowCore * 0.88 + snowHalo) * (1.0 - smoothstep(0.36, 0.98, r));
      finalCol = mix(vColor, vec3(0.95, 0.97, 1.0), snowCore * 0.35);
    }

    gl_FragColor = vec4(finalCol, intensity * vAlpha);
  }
`;

export const SNOW_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aLayer; // 0: crisp snow, 1: dreamy cinema bokeh orb

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBokehFade;

  varying float vAlpha;
  varying float vLayer;
  varying float vWarmMix;

  void main() {
    vec3 p = position;
    float span = aLayer > 0.5 ? 16.0 : 21.0;
    float fall = mod(uTime * aSpeed + aPhase * span, span);
    p.y = (aLayer > 0.5 ? 8.0 : 11.0) - fall;
    p.x += sin(uTime * (aLayer > 0.5 ? 0.20 : 0.34) + aPhase * 14.0 + p.y * 0.26) * (aLayer > 0.5 ? 0.8 : 0.58);
    p.z += cos(uTime * 0.24 + aPhase * 11.0 + p.y * 0.22) * 0.48;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float dist = max(1.8, -mvPos.z);

    float rawSize = aSize * uPixelRatio * (aLayer > 0.5 ? (172.0 / dist) : (115.0 / dist));
    gl_PointSize = aLayer > 0.5
      ? clamp(rawSize, 4.5 * uPixelRatio, 40.0 * uPixelRatio)
      : clamp(rawSize, 1.1 * uPixelRatio, 6.8 * uPixelRatio);
    gl_Position = projectionMatrix * mvPos;

    float heightFade = smoothstep(-5.0, -2.0, p.y) * (1.0 - smoothstep(7.2, 10.8, p.y));
    float nearFade = smoothstep(2.8, 6.0, dist);
    float twinkle = 0.68 + 0.32 * sin(uTime * 1.3 + aPhase * 23.0);

    if (aLayer > 0.5) {
      float centerSoft = smoothstep(0.8, 3.2, length(p.xy - vec2(0.0, 0.8)));
      vAlpha = (0.16 + 0.22 * fract(aPhase * 7.3)) * heightFade * nearFade * twinkle * (0.40 + 0.60 * centerSoft) * uBokehFade;
    } else {
      vAlpha = (0.28 + 0.42 * fract(aPhase * 5.7)) * heightFade * nearFade;
    }
    vLayer = aLayer;
    vWarmMix = fract(aPhase * 11.3);
  }
`;

export const SNOW_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uBokehWarm;
  varying float vAlpha;
  varying float vLayer;
  varying float vWarmMix;

  void main() {
    if (vAlpha <= 0.003) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;
    float r = sqrt(d2) * 2.0;

    float mask = pow(1.0 - smoothstep(0.14, 0.96, r), 1.4);
    if (vLayer > 0.5) {
      float body = (1.0 - smoothstep(0.48, 0.96, r)) * 0.56;
      float ring = exp(-pow((r - 0.65) * 5.0, 2.0)) * 0.32;
      float center = exp(-r * r * 3.8) * 0.26;
      vec3 col = mix(uColor, uBokehWarm, smoothstep(0.20, 0.80, vWarmMix));
      gl_FragColor = vec4(col, (body + ring + center) * mask * vAlpha);
    } else {
      float sharp = exp(-r * r * 6.0);
      float halo = (1.0 - smoothstep(0.22, 0.96, r)) * 0.24;
      gl_FragColor = vec4(uColor, (sharp + halo) * mask * vAlpha);
    }
  }
`;

/**
 * Radiant Distant Night-Sky Fireworks (100% strict lo < hi smoothstep -> ZERO square boxes!)
 */
export const FIREWORK_VERTEX = /* glsl */ `
  attribute vec3 aOrigin;
  attribute vec3 aDir;
  attribute float aTrailFrac; // 0 = bright head, 1 = tail end
  attribute float aCycleOffset;
  attribute float aRadius;
  attribute vec3 aColor;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uOpacity;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float cycle = fract(uTime * 0.18 + aCycleOffset);
    float headT = clamp(cycle / 0.86, 0.0, 1.0);
    float trailLag = aTrailFrac * 0.26;
    float t = clamp(headT - trailLag, 0.0, 1.0);
    float expand = 1.0 - pow(1.0 - t, 2.45);

    vec3 p = aOrigin + aDir * (expand * aRadius);
    p.y -= t * t * (0.28 * aRadius);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    float dist = max(4.0, -mvPos.z);

    float birth = smoothstep(0.02, 0.14, headT);
    float fadeOut = 1.0 - smoothstep(0.58, 0.98, cycle);
    float trailFade = pow(1.0 - aTrailFrac, 1.35);
    float shimmer = 0.78 + 0.22 * sin(uTime * 10.5 + aSeed * 50.0);

    float isHead = 1.0 - smoothstep(0.0, 0.22, aTrailFrac);
    float pt = (isHead * 0.34 + (1.0 - aTrailFrac) * 0.14 + 0.045) * uPixelRatio * (275.0 / dist);
    gl_PointSize = clamp(pt, 1.4 * uPixelRatio, 20.0 * uPixelRatio);
    gl_Position = projectionMatrix * mvPos;

    // Silky self-luminous sparks (kept cleanly under UnrealBloomPass single-pixel box artifact spike!)
    vColor = mix(aColor, vec3(1.0, 0.99, 0.94), isHead * 0.55) * (0.88 + isHead * 0.34);
    vAlpha = birth * fadeOut * trailFade * shimmer * uOpacity;
  }
`;

export const FIREWORK_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.004) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;
    float r = sqrt(d2) * 2.0;

    float maskLin = max(0.0001, 1.0 - smoothstep(0.10, 0.94, r));
    float circleMask = pow(maskLin, 1.5);
    float core = exp(-r * r * 7.5);
    float halo = exp(-r * r * 2.2) * 0.65;
    gl_FragColor = vec4(vColor, (core * 1.15 + halo) * circleMask * vAlpha);
  }
`;

export const SNOW_SLOPE_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const SNOW_SLOPE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSnowBase;
  uniform vec3 uSnowHighlight;
  uniform vec3 uSnowShadow;
  uniform vec3 uBounce;
  uniform vec3 uBounceAccent;
  uniform vec3 uHorizonSky;
  uniform float uOpacity;

  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying vec2 vUv;

  float hash21(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    if (uOpacity <= 0.005) discard;

    vec3 N = normalize(vNormalWorld);
    vec3 moonDir = normalize(vec3(-0.26, 0.80, 0.54));
    float ndl = clamp(dot(N, moonDir) * 0.5 + 0.5, 0.0, 1.0);

    float distCenter = length(vWorldPos.xz);

    // Rich moonlit alpine snowdrift palette (dreamy twilight blue-silver -> crisp snowy white foreground!)
    float driftWave = sin(vWorldPos.x * 0.45 + vWorldPos.z * 0.35) * 0.5 + 0.5;
    float frontLift = smoothstep(-2.5, 6.5, vWorldPos.z);
    vec3 snowCol = mix(uSnowShadow, uSnowBase, smoothstep(0.16, 0.78, ndl * 0.75 + frontLift * 0.32));
    snowCol = mix(snowCol, uSnowHighlight, smoothstep(0.45, 0.96, ndl * 0.65 + frontLift * 0.38 + driftWave * 0.16) * 0.82);

    // Soft grounded contact shadow tucked naturally beneath the bottom pine boughs
    float treeShadow = 1.0 - exp(-distCenter * distCenter * 0.22) * 0.38;
    snowCol *= treeShadow;

    // Warm golden/rose festive light spilling across the snow around the tree!
    float innerBounce = exp(-distCenter * distCenter * 0.085);
    float outerBounce = exp(-distCenter * distCenter * 0.025);
    snowCol += uBounce * (innerBounce * 0.34 + outerBounce * 0.13);
    snowCol += uBounceAccent * (innerBounce * 0.14);

    // Twinkling diamond snow-crystal glints
    vec2 cellCoord = vWorldPos.xz * 4.8;
    vec2 cell = floor(cellCoord);
    vec2 local = fract(cellCoord) - 0.5;
    float h = hash21(cell);
    vec2 jit = (vec2(hash21(cell + 3.1), hash21(cell + 8.7)) - 0.5) * 0.55;
    float d = length(local - jit);
    float glint = step(0.92, h) * exp(-d * d * 60.0);
    float blink = 0.35 + 0.65 * (sin(uTime * 2.5 + h * 62.0) * 0.5 + 0.5);
    float glintFade = exp(-distCenter * 0.085);
    snowCol += mix(vec3(0.96, 0.98, 1.0), uBounce, 0.38) * glint * blink * glintFade * 0.82;

    // Smooth atmospheric dusk mist along the curved horizon hill crest
    float backFog = smoothstep(2.5, 13.5, -vWorldPos.z);
    float sideFog = smoothstep(10.0, 23.0, abs(vWorldPos.x));
    float fogAmt = clamp(max(backFog * 0.82, sideFog * 0.75), 0.0, 1.0);
    snowCol = mix(snowCol, uHorizonSky, fogAmt * 0.88);

    float crestFade = 1.0 - smoothstep(6.0, 13.0, -vWorldPos.z);
    float radFade = 1.0 - smoothstep(16.0, 24.0, distCenter);
    snowCol = min(snowCol, vec3(0.74));
    gl_FragColor = vec4(snowCol, clamp(crestFade * radFade, 0.0, 1.0) * uOpacity);
  }
`;

export const RIBBON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const RIBBON_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    float ends = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
    float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
    edge = pow(max(0.0, edge), 2.2);

    float facing = abs(dot(normalize(vNormalView), normalize(vViewPos)));
    float grazingDamp = mix(0.20, 1.0, smoothstep(0.05, 0.45, facing));

    float flow = sin(vUv.x * 32.0 - uTime * 1.8) * 0.5 + 0.5;
    float sparkle = pow(max(0.0, sin(vUv.x * 78.0 - uTime * 3.0)), 12.0) * facing;

    vec3 col = mix(uColorA, uColorB, 0.28 + 0.45 * flow) + uColorB * sparkle * 0.5;
    float alpha = ends * edge * grazingDamp * (0.38 + 0.62 * flow) * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Whisper-soft inner depth core (completely feathered at top, bottom & edges so ZERO geometric cone is ever visible!)
 */
export const TREE_CORE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const TREE_CORE_FRAGMENT = /* glsl */ `
  uniform vec3 uColorInner;
  uniform vec3 uColorMid;
  uniform vec3 uColorGlow;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    if (uOpacity <= 0.005) discard;
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float ndv = max(0.0, abs(dot(N, V)));

    vec3 col = mix(uColorInner, uColorMid, 0.3 + 0.45 * vUv.y);
    col += uColorGlow * exp(-pow(vUv.y - 0.48, 2.0) * 3.5) * pow(ndv, 1.8) * 0.35;

    // Heavily feathered edge & bottom so ZERO smooth geometric rim can ever show!
    float edgeFeather = pow(smoothstep(0.18, 0.85, ndv), 1.6);
    float vFade = smoothstep(0.04, 0.22, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
    gl_FragColor = vec4(col, edgeFeather * vFade * uOpacity);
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
  uniform float uGlobeMode;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    if (uOpacity <= 0.004) discard;
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float innerMirror = exp(-r * r * 9.5) * 0.58;
    float widePool = exp(-r * r * 2.8) * 0.36;
    float rings = (sin(r * 22.0 - uTime * 0.7) * 0.5 + 0.5) * exp(-r * 4.2) * 0.16;

    vec2 scaled = p * 38.0;
    vec2 cell = floor(scaled);
    vec2 local = fract(scaled) - 0.5;
    float h = hash(cell);
    vec2 jitter = (vec2(hash(cell + 1.3), hash(cell + 7.1)) - 0.5) * 0.42;
    float d = length(local - jitter);
    float star = exp(-d * d * 42.0);
    float blink = 0.3 + 0.7 * (sin(uTime * 2.4 + h * 55.0) * 0.5 + 0.5);
    float glint = step(0.955, h) * star * blink * exp(-r * 2.2);

    vec3 treeCol = uGlow * (widePool + rings) + uAccent * (innerMirror * 0.55 + glint * 1.15);
    vec3 globeCol = uGlow * (innerMirror * 0.85 + widePool * 1.15 + rings * 0.9) + uAccent * (glint * 1.25);
    vec3 col = mix(treeCol, globeCol, uGlobeMode);
    float fade = 1.0 - smoothstep(0.28, 1.0, r);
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

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.38, 0.58, h));
    col = mix(col, uTop, smoothstep(0.58, 0.90, h));

    float band = sin(d.x * 3.2 + uTime * 0.12) * 0.09 + cos(d.z * 2.4 - uTime * 0.09) * 0.05;
    float ay = smoothstep(0.06, 0.28, d.y - band) * (1.0 - smoothstep(0.28, 0.72, d.y - band));
    float curtain = sin(d.x * 9.5 + d.z * 4.2 + uTime * 0.22) * 0.5 + 0.5;
    float aurora = ay * (0.25 + 0.75 * curtain) * 0.10;
    col += mix(uAuroraA, uAuroraB, smoothstep(-0.6, 0.6, d.x)) * aurora;

    if (d.y > -0.08) {
      vec2 skyUv = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0)));
      vec2 grid = skyUv * vec2(88.0, 88.0);
      vec2 cell = floor(grid);
      vec2 local = fract(grid) - 0.5;
      float r1 = hash31(vec3(cell, 1.7));
      if (r1 > 0.942) {
        vec2 offset = (vec2(hash31(vec3(cell, 4.3)), hash31(vec3(cell, 9.1))) - 0.5) * 0.55;
        float dist = length(local - offset);
        float star = exp(-dist * dist * 68.0);
        float tw = 0.55 + 0.45 * sin(uTime * (1.8 + r1 * 4.0) + r1 * 90.0);
        float horizonMask = smoothstep(-0.06, 0.18, d.y);
        vec3 starCol = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.94, 0.80), fract(r1 * 23.1));
        col += starCol * star * tw * horizonMask * (0.48 + 0.45 * fract(r1 * 51.7));
      }
    }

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
    float fresnel = pow(1.0 - ndv, 4.4);
    float rim = pow(1.0 - ndv, 9.2);

    float rad = length(N.xy);
    float ang = atan(N.y, N.x);

    float wRad = smoothstep(0.57, 0.60, rad) * (1.0 - smoothstep(0.72, 0.75, rad));
    float wAng = smoothstep(1.94, 2.02, ang) * (1.0 - smoothstep(2.66, 2.74, ang));
    float mullion = 1.0 - 0.80 * exp(-pow((ang - 2.34) / 0.032, 2.0));
    float paneGradient = 0.52 + 0.48 * smoothstep(1.96, 2.68, ang);
    float studioWindow = wRad * wAng * mullion * paneGradient * 0.64;

    float sliverRad = smoothstep(0.47, 0.49, rad) * (1.0 - smoothstep(0.51, 0.53, rad));
    float sliverAng = smoothstep(2.04, 2.12, ang) * (1.0 - smoothstep(2.56, 2.64, ang));
    float sliver = sliverRad * sliverAng * 0.18;

    float subRad = smoothstep(0.68, 0.71, rad) * (1.0 - smoothstep(0.74, 0.77, rad));
    float subAng = smoothstep(-0.92, -0.82, ang) * (1.0 - smoothstep(-0.46, -0.36, ang));
    float subCatch = subRad * subAng * 0.28;

    float highlights = studioWindow + sliver + subCatch;
    vec3 col = uTint * (fresnel * 0.82) + vec3(0.96, 0.98, 1.0) * (rim * 0.88 + highlights * 0.92);
    float alpha = (fresnel * 0.30 + rim * 0.44 + highlights * 0.72) * uOpacity;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
  }
`;
