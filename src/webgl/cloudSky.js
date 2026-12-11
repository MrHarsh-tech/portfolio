const MAX_DPR = 2;

const PUFF_UP = 0.34;
const PUFF_DOWN = 0.19;
const ERODE = 0.7;
const SHADOW_STEP = 0.085;
const NEAR_CELL = 1.05;
const FAR_CELL = 2.15;
const FAR_MIX = 0.55;
const NEAR_DRIFT = 0.055;
const FAR_DRIFT = 0.026;
const CIRRUS_DRIFT = 0.014;
const PUFF_WMAX = 2.15;
const SHADE_BLEND = 12.0;

const VERT_SRC = `
attribute vec2 a_pos;
void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uRes;
uniform float uNearX, uFarX, uCirrusX;
uniform float uCoverage, uSize, uSoftness, uShadow, uCirrus;
uniform vec3 uZenith, uHorizon, uCloud;
uniform vec4 uGlow;
uniform vec2 uSun;
uniform float uSunScale;
uniform vec2 uParallax;

vec2 hash22(vec2 p){
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float hash12(vec2 p){
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float vnoise(vec2 x){
  vec2 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++){
    s += a * vnoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}

vec2 blobs(vec2 uv, float seed){
  vec2 id = floor(uv), f = fract(uv);
  float best = -1e4;
  float wsum = 0.0, ysum = 0.0;
  float wMax = min(${PUFF_WMAX.toFixed(3)}, 0.72 * uSize);
  float reach = min(2.0, ceil(wMax + 0.85) - 1.0);
  for (int j = -2; j <= 2; j++){
    for (int i = -2; i <= 2; i++){
      vec2 o = vec2(float(i), float(j));
      if (max(abs(o.x), abs(o.y)) > reach) continue;
      vec2 h = hash22(id + o + seed);
      if (fract(h.x * 37.1) > uCoverage) continue;
      vec2 c = o + 0.15 + h * 0.7;
      float w = min(${PUFF_WMAX.toFixed(3)}, (0.30 + 0.42 * fract(h.y * 19.7)) * uSize);
      vec2 d = f - c;
      float ry = (d.y > 0.0 ? ${PUFF_UP.toFixed(3)} : ${PUFF_DOWN.toFixed(3)}) * uSize * (0.8 + 0.5 * fract(h.y * 7.3));
      float e = length(vec2(d.x / max(w, 1e-3), d.y / max(ry, 1e-3)));
      float val = 1.0 - e;
      float yN = d.y / max(ry, 1e-3);
      if (val > best){
        float k = exp(${SHADE_BLEND.toFixed(1)} * (best - val));
        wsum = wsum * k + 1.0;
        ysum = ysum * k + yN;
        best = val;
      } else {
        float g = exp(${SHADE_BLEND.toFixed(1)} * (val - best));
        wsum += g;
        ysum += g * yN;
      }
    }
  }
  return vec2(best, ysum / max(wsum, 1e-4));
}

vec2 cloudField(vec2 uv, float seed, float detailScale){
  vec2 b = blobs(uv, seed);
  float n = fbm(uv * detailScale + seed * 3.1) * 0.72
          + fbm(uv * detailScale * 3.3 + seed * 7.7) * 0.28;
  return vec2(b.x - (1.0 - n) * ${ERODE.toFixed(3)}, b.y);
}

vec3 shadeCloud(float dyNorm, vec3 sky){
  float t = smoothstep(-0.95, 0.25, dyNorm);
  vec3 base = mix(uCloud * 0.52, sky, 0.34);
  return mix(mix(uCloud, base, uShadow), uCloud, t);
}

void main(){
  vec2 frag = gl_FragCoord.xy / max(uRes.y, 1.0);
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 p = vec2(frag.x, frag.y);

  vec3 sky = mix(uHorizon, uZenith, smoothstep(-0.15, 1.05, p.y));
  vec2 sunP = vec2(uSun.x * aspect, uSun.y) + uParallax * 0.16;
  float sd = length(p - sunP);

  // Atmospheric sun scattering (warm golden-apricot aura fading into CloudSky blue)
  float sunR = 0.040 * max(uSunScale, 0.45);
  float dEdge = max(sd - sunR * 0.92, 0.0);
  float wideAtmo = exp(-sd * 1.9);
  float midAureole = exp(-sd * 4.5);
  float innerCorona = exp(-dEdge * 14.0);
  float limbBloom = exp(-dEdge * 46.0);
  float sunDisc = 1.0 - smoothstep(sunR * 0.86, sunR * 1.08, sd);

  vec3 sunGold = vec3(0.98, 0.78, 0.46);
  vec3 sunCream = vec3(1.0, 0.92, 0.72);
  vec3 sunCore = vec3(1.0, 0.99, 0.96);

  float warmMix = clamp(wideAtmo * 0.62 + midAureole * 0.35, 0.0, 0.88);
  vec3 aureoleTint = mix(sunGold, sunCream, innerCorona);
  vec3 skyWithSun = mix(sky, aureoleTint, warmMix);
  skyWithSun += vec3(0.20, 0.16, 0.07) * midAureole;
  skyWithSun += sunCream * innerCorona * 0.28;
  skyWithSun += sunCore * (limbBloom * 0.82 + sunDisc * 1.45);

  vec3 col = skyWithSun;
  float cloudMask = 0.0;

  if (uCirrus > 0.0) {
    vec2 cuv = vec2(p.x * 1.4 + uCirrusX, p.y * 5.5);
    float veil = fbm(cuv) * fbm(cuv * 2.3 + 9.0);
    veil = smoothstep(0.24, 0.55, veil) * smoothstep(0.15, 0.7, p.y);
    float ca = veil * uCirrus * 0.5;
    vec3 cirrusCol = mix(uCloud, sunCream, clamp(midAureole * 0.45, 0.0, 0.45));
    col = mix(col, cirrusCol, ca);
    cloudMask = max(cloudMask, ca * 0.45);
  }

  vec2 fuv = vec2(p.x + uFarX, p.y) * ${FAR_CELL.toFixed(3)} + uParallax * 0.4;
  vec2 fd = cloudField(fuv, 17.0, 11.0);
  float fa = clamp(fd.x * uSoftness, 0.0, 1.0);
  if (fa > 0.0) {
    vec3 lit = shadeCloud(fd.y, sky);
    lit = mix(lit, sunCream, clamp(midAureole * 0.45, 0.0, 0.50));
    lit += sunCream * innerCorona * 0.18;
    col = mix(col, mix(lit, skyWithSun, ${FAR_MIX.toFixed(3)}), fa);
    cloudMask = max(cloudMask, fa * (1.0 - ${FAR_MIX.toFixed(3)}));
  }

  vec2 nuv = vec2(p.x + uNearX, p.y) * ${NEAR_CELL.toFixed(3)} + uParallax;
  vec2 nd = cloudField(nuv, 3.0, 8.5);
  float na = clamp(nd.x * uSoftness, 0.0, 1.0);
  if (na > 0.0) {
    vec3 lit = shadeCloud(nd.y, sky);
    float above = clamp(cloudField(nuv + vec2(0.0, ${SHADOW_STEP.toFixed(3)}), 3.0, 8.5).x * uSoftness, 0.0, 1.0);
    lit *= 1.0 - 0.18 * uShadow * above;
    lit = mix(lit, vec3(1.0, 0.89, 0.66), clamp(midAureole * 0.55, 0.0, 0.60));
    lit += uGlow.rgb * uGlow.a * 0.12 * exp(-sd * 2.0);
    lit += sunCream * innerCorona * 0.22;
    col = mix(col, lit, na);
    cloudMask = max(cloudMask, na);
  }

  // Forward-scattered solar disc & tight optical bloom shining through clouds
  float glareTransmit = mix(1.0, 0.48, clamp(cloudMask, 0.0, 1.0));
  col += sunCore * (sunDisc * 0.90 + limbBloom * 0.45) * glareTransmit;
  col += sunCream * innerCorona * 0.14 * mix(1.0, 0.45, cloudMask);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const PRESET = {
  background: '#0075FF',
  baseColor: '#B4D2F0',
  accentColor: '#FFFFFF',
  density: 100,
  speed: 100,
  size: 130,
  clouds: { softness: 200, shadow: 70, cirrus: 100 },
  sun: { x: 100, y: 100, glow: '#FFFFFF' },
  pointer: { parallax: 300, wind: 300, damping: 50 }
};

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error('CloudSky shader:', gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function parseColor(input, fb) {
  if (!input) return fb;
  const str = String(input).trim();
  if (str.charAt(0) === '#') {
    let hex = str.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2] + (hex.length === 4 ? hex[3] + hex[3] : '');
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r / 255, g / 255, b / 255, a];
    }
    return fb;
  }
  const m = str.match(/[\d.]+/g);
  if (m && m.length >= 3) {
    return [
      Math.min(255, parseFloat(m[0])) / 255,
      Math.min(255, parseFloat(m[1])) / 255,
      Math.min(255, parseFloat(m[2])) / 255,
      m.length >= 4 ? Math.min(1, parseFloat(m[3])) : 1
    ];
  }
  return fb;
}

const BH_FOV_RAD = (42 * Math.PI) / 180;
const BH_CAM_Y = 0.25;
const BH_CAM_Z = 11.5;
const BH_VISIBLE_WORLD_H = 2 * Math.tan(BH_FOV_RAD / 2) * BH_CAM_Z;
const BH_HALF_WORLD_H = BH_VISIBLE_WORLD_H / 2;

function getSunPlacement(cw, ch, scrollY) {
  const aspect = cw / Math.max(ch, 1);
  const halfWorldW = BH_HALF_WORLD_H * aspect;

  let baseY = 0.12;
  let worldX = 0;
  let scale = 0.9;

  if (cw <= 768) {
    baseY = 0.85;
    worldX = 0;
    scale = 0.66;
  } else {
    baseY = 0.12;
    worldX = Math.max(3.15, halfWorldW * 0.48);
    scale = cw < 1150 ? 0.78 : 0.9;
  }

  const ndcX = worldX / Math.max(halfWorldW, 1e-4);
  const sunX = 0.5 + 0.5 * ndcX;
  const scrollNorm = scrollY / Math.max(ch, 1);
  const sunY = 0.5 + (baseY - BH_CAM_Y) / BH_VISIBLE_WORLD_H + scrollNorm;

  return { sunX, sunY, scale };
}

function clampN(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function initCloudSky() {
  const canvas = document.getElementById('cloudsky-canvas');
  if (!canvas) return { setActive() {} };

  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) {
    console.error('CloudSky: WebGL unavailable');
    return { setActive() {} };
  }

  const vs = compile(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return { setActive() {} };

  const prog = gl.createProgram();
  if (!prog) return { setActive() {} };
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('CloudSky link:', gl.getProgramInfoLog(prog));
    return { setActive() {} };
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const locs = {};
  const u = (name) => {
    if (!(name in locs)) locs[name] = gl.getUniformLocation(prog, name);
    return locs[name];
  };

  const v = {
    zen: parseColor(PRESET.background, [0, 0.459, 1, 1]),
    hor: parseColor(PRESET.baseColor, [0.706, 0.824, 0.941, 1]),
    cld: parseColor(PRESET.accentColor, [1, 1, 1, 1]),
    glow: parseColor(PRESET.sun.glow, [1, 1, 1, 1]),
    coverage: clampN(PRESET.density, 0, 100) / 100,
    speed: clampN(PRESET.speed, 0, 100) / 50,
    size: clampN(PRESET.size, 20, 300) / 100,
    softness: 4.5 / Math.max(0.15, clampN(PRESET.clouds.softness, 20, 300) / 100),
    shadow: clampN(PRESET.clouds.shadow, 0, 200) / 100,
    cirrus: clampN(PRESET.clouds.cirrus, 0, 100) / 100,
    parallax: clampN(PRESET.pointer.parallax, 0, 300) / 100,
    wind: clampN(PRESET.pointer.wind, 0, 300) / 100,
    damping: clampN(PRESET.pointer.damping, 1, 100)
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ptr = { x: 0, y: 0, inside: false };

  let active = false;
  let raf = 0;
  let last = performance.now();
  let nearX = 0;
  let farX = 0;
  let cirrusX = 0;
  let leanX = 0;
  let leanY = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!active) return;
      ptr.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      ptr.y = 1 - (e.clientY / Math.max(window.innerHeight, 1)) * 2;
      ptr.inside = true;
    },
    { passive: true }
  );
  const resetPointer = () => {
    ptr.inside = false;
  };
  document.addEventListener('mouseleave', resetPointer);
  window.addEventListener('blur', resetPointer);

  const render = (now) => {
    if (!active) {
      raf = 0;
      return;
    }

    const dt = prefersReducedMotion ? 0 : Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    if (!prefersReducedMotion) {
      const k = 1 - Math.exp(-v.damping * 0.12 * dt);
      leanX += ((ptr.inside ? ptr.x : 0) - leanX) * k;
      leanY += ((ptr.inside ? ptr.y : 0) - leanY) * k;

      const gust = 1 + leanX * v.wind;
      const rate = v.speed * gust;
      nearX = (nearX - NEAR_DRIFT * rate * dt) % 1000;
      farX = (farX - FAR_DRIFT * rate * dt) % 1000;
      cirrusX = (cirrusX - CIRRUS_DRIFT * rate * dt) % 1000;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const cw = window.innerWidth || canvas.clientWidth || 1200;
    const ch = window.innerHeight || canvas.clientHeight || 800;
    const bw = Math.max(1, Math.round(cw * dpr));
    const bh = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    gl.viewport(0, 0, bw, bh);

    gl.uniform2f(u('uRes'), bw, bh);
    gl.uniform1f(u('uNearX'), nearX);
    gl.uniform1f(u('uFarX'), farX);
    gl.uniform1f(u('uCirrusX'), cirrusX);
    gl.uniform1f(u('uCoverage'), v.coverage);
    gl.uniform1f(u('uSize'), v.size);
    gl.uniform1f(u('uSoftness'), v.softness);
    gl.uniform1f(u('uShadow'), v.shadow);
    gl.uniform1f(u('uCirrus'), v.cirrus);
    const sun = getSunPlacement(cw, ch, window.scrollY || 0);
    gl.uniform2f(u('uSun'), sun.sunX, sun.sunY);
    gl.uniform1f(u('uSunScale'), sun.scale);
    gl.uniform2f(u('uParallax'), -leanX * v.parallax * 0.07, -leanY * v.parallax * 0.05);
    gl.uniform3f(u('uZenith'), v.zen[0], v.zen[1], v.zen[2]);
    gl.uniform3f(u('uHorizon'), v.hor[0], v.hor[1], v.hor[2]);
    gl.uniform3f(u('uCloud'), v.cld[0], v.cld[1], v.cld[2]);
    gl.uniform4f(u('uGlow'), v.glow[0], v.glow[1], v.glow[2], v.glow[3]);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!prefersReducedMotion && !document.hidden) {
      raf = requestAnimationFrame(render);
    } else {
      raf = 0;
    }
  };

  const startLoop = () => {
    if (!active || raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(render);
  };

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (active && !prefersReducedMotion) {
      startLoop();
    }
  });

  window.addEventListener('resize', () => {
    if (active && prefersReducedMotion) render(performance.now());
  });

  window.addEventListener(
    'scroll',
    () => {
      if (active && prefersReducedMotion) render(performance.now());
    },
    { passive: true }
  );

  return {
    setActive(nextActive) {
      active = Boolean(nextActive);
      if (!active) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        return;
      }
      if (prefersReducedMotion) {
        render(performance.now());
      } else {
        startLoop();
      }
    }
  };
}