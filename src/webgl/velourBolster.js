const MAX_DPR = 2;
const PIXEL_CAP = 2.6e6;
const STEP = 1 / 120;
const MARGIN = 0.8;
const GRID_PITCH = 0.05;
const QUALITY_FLOOR = 0.6;

const TEXT_SIZE = 0.34;
const TEXT_LIFT = 0;
const TEXT_MAX_W = 0.84;
const TEXT_MAX_H = 0.9;
const LINE_H = 1.12;

const RIM_H = 0.045;
const RIM_W = 0.075;
const DOME_H = 0.2;
const DOME_W0 = 0.34;
const DOME_W1 = 0.3;
const HOVER_GROW = 0.065;
const REST_PUFF = 0.35;
const LIGHT_FALLOFF = 0.3;
const SHOULDER = 0.3;
const HOVER_HYST = 0.02;

const SWELL_SIGMA = 0.45;
const SWELL_XY = 0.34;
const SWELL_Z = 0.3;
const FAR_SHRINK = 0.03;
const RIM_ZONE = 0.3;
const PRESS_SIGMA = 0.3;
const PRESS_Z = 0.36;
const PRESS_SQUASH = 0.03;

const MEM_W = 13;
const INF_W = 12;
const DWELL_SHARE = 0.22;
const DWELL_TAU = 0.6;
const WAKE_GAIN = 0.08;
const WAKE_MAX = 0.4;

const MEM_T = 3;
const CRAWL_REST = 1.0;
const CRAWL_ACTIVE = 1.0;
const CRAWL_CYCLE = 1024;
const IDLE_DIVISOR = 2;
const IDLE_DIVISOR_MAX = 4;

const RIPPLE_SPEED = 1.6;
const RIPPLE_DAMP = 9;
const RIPPLE_SIGMA = 0.12;
const RIPPLE_GAIN = 1.4;
const FOLD_DRIFT = 0.45;

const CLOTH_W = 256;
const CLOTH_H = 128;
const CLOTH_TX = 3.2;
const CLOTH_TY = 1.6;

const PRESET_RESPONSE = {
  reach: 0,
  puff: 5,
  bulge: 5,
  press: 5,
  wobble: 5,
  drag: 5,
  ripple: 5,
  release: 0.7
};

const PRESET_ADVANCED = {
  nap: 100,
  pile: 100,
  wrinkles: 100,
  sheen: 100,
  fuzz: 0.45,
  hem: 5,
  lightAngle: 35,
  lightHeight: 41,
  shadow: 28,
  glow: 0
};

const SANS = '"Plus Jakarta Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';

function clamp(x, a, b) {
  return x < a ? a : x > b ? b : x;
}

function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function srgbToLin(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function resolveRGB(el, c) {
  const prev = el.style.color;
  el.style.color = '';
  el.style.color = c;
  const out = getComputedStyle(el).color;
  el.style.color = prev;
  const m = out.match(/[\d.]+/g);
  if (!m || m.length < 3) return [0, 0, 0];
  return [+m[0] / 255, +m[1] / 255, +m[2] / 255];
}

let clothCache = null;

function bakeCloth() {
  if (clothCache) return clothCache;
  const W = CLOTH_W;
  const H = CLOTH_H;
  const rnd = mulberry(20261026);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const nap = new Float32Array(W * H);
  const fold = new Float32Array(W * H);
  const fx = new Float32Array(W * H);
  const fy = new Float32Array(W * H);
  const cu = new Float32Array(W);
  const su = new Float32Array(W);
  const cv = new Float32Array(H);
  const sv = new Float32Array(H);

  const addModes = (count, fyMean, fySpread, fxSpread, target, grads) => {
    for (let k = 0; k < count; k++) {
      const n = Math.max(1, Math.round(Math.abs(fyMean + fySpread * gauss()) * CLOTH_TY));
      const m = Math.round(fxSpread * gauss() * CLOTH_TX);
      const ph = rnd() * Math.PI * 2;
      const a = 0.5 + rnd();
      for (let i = 0; i < W; i++) {
        const t = (2 * Math.PI * m * i) / W + ph;
        cu[i] = Math.cos(t);
        su[i] = Math.sin(t);
      }
      for (let j = 0; j < H; j++) {
        const t = (2 * Math.PI * n * j) / H;
        cv[j] = Math.cos(t);
        sv[j] = Math.sin(t);
      }
      const gx = (a * 2 * Math.PI * m) / CLOTH_TX;
      const gy = (a * 2 * Math.PI * n) / CLOTH_TY;
      for (let j = 0; j < H; j++) {
        const row = j * W;
        const c2 = cv[j];
        const s2 = sv[j];
        for (let i = 0; i < W; i++) {
          const c = cu[i] * c2 - su[i] * s2;
          target[row + i] += a * c;
          if (grads) {
            const s = su[i] * c2 + cu[i] * s2;
            fx[row + i] -= gx * s;
            fy[row + i] -= gy * s;
          }
        }
      }
    }
  };

  addModes(96, 3.0, 1.1, 0.8, nap, false);
  addModes(36, 3.6, 1.2, 0.25, fold, true);
  const norm = (a) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * a[i];
    return 1 / Math.sqrt(s / a.length || 1);
  };
  const kn = norm(nap);
  const kf = norm(fold);
  const out = new Float32Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    out[i * 4] = clamp(nap[i] * kn, -2.5, 2.5);
    out[i * 4 + 1] = fold[i] * kf;
    out[i * 4 + 2] = fx[i] * kf;
    out[i * 4 + 3] = fy[i] * kf;
  }
  clothCache = out;
  return out;
}

function bakeNoise() {
  const N = 256;
  const rnd = mulberry(77);
  const w = new Float32Array(N * N);
  for (let i = 0; i < w.length; i++) w[i] = rnd();
  const out = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const r = (w[k] + w[j * N + ((i + 1) % N)]) * 0.5;
      out[k * 4] = Math.round(clamp((r - 0.5) * 1.6 + 0.5, 0, 1) * 255);
      out[k * 4 + 1] = Math.floor(rnd() * 256);
      out[k * 4 + 2] = Math.floor(rnd() * 256);
      out[k * 4 + 3] = Math.floor(rnd() * 256);
    }
  }
  return out;
}

const VERT = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 uCanvas;
uniform vec2 uOrigin;
uniform float uUpp;
uniform float uUcss;
uniform vec2 uHalf;
uniform float uRad;
uniform vec4 uGrid;
uniform float uDeform;
uniform float uInflate;
uniform float uScale;
uniform float uPhase;
uniform float uActive;
uniform vec3 uFabric;
uniform vec3 uSheenCol;
uniform vec3 uInk;
uniform float uInkOn;
uniform vec3 uLight;
uniform vec4 uLook;
uniform vec4 uEdge;
uniform sampler2D uGridTex;
uniform sampler2D uGridGrad;
uniform sampler2D uCloth;
uniform sampler2D uNoise;
uniform sampler2D uLabel;
out vec4 outColor;

float sdRR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec2 nRR(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  if (q.x > 0.0 && q.y > 0.0) return normalize(q) * s;
  return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
}

vec2 crawlOffset(float k) {
  k = mod(k, ${CRAWL_CYCLE.toFixed(1)});
  return fract(vec2(sin(k * 12.9898), sin(k * 78.233)) * 43758.5453);
}

vec4 cubicW(float v) {
  vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
  vec4 s = n * n * n;
  float x = s.x;
  float y = s.y - 4.0 * s.x;
  float z = s.z - 4.0 * s.y + 6.0 * s.x;
  return vec4(x, y, z, 6.0 - x - y - z) * (1.0 / 6.0);
}

vec4 lattice(sampler2D tex, vec2 q) {
  vec2 size = vec2(textureSize(tex, 0));
  vec2 t = (q - uGrid.xy) / uGrid.zw * (size - 1.0);
  vec2 f = fract(t);
  t -= f;
  vec4 xc = cubicW(f.x);
  vec4 yc = cubicW(f.y);
  vec4 c = t.xxyy + vec2(-0.5, 1.5).xyxy + 0.5;
  vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
  vec4 o = (c + vec4(xc.yw, yc.yw) / s) / size.xxyy;
  vec4 s0 = texture(tex, o.xz);
  vec4 s1 = texture(tex, o.yz);
  vec4 s2 = texture(tex, o.xw);
  vec4 s3 = texture(tex, o.yw);
  float sx = s.x / (s.x + s.y);
  float sy = s.z / (s.z + s.w);
  return mix(mix(s3, s2, sx), mix(s1, s0, sx), sy);
}

float pillow(float e) {
  float t0 = clamp(e / ${RIM_W.toFixed(4)}, 0.0, 1.0);
  float z = ${RIM_H.toFixed(4)} * sqrt(1.0 - (1.0 - t0) * (1.0 - t0));
  float w1 = max(0.05, ${DOME_W0.toFixed(4)} + ${DOME_W1.toFixed(4)} * uInflate);
  float t1 = clamp(e / w1, 0.0, 1.0);
  float u = 1.0 - t1;
  z += ${DOME_H.toFixed(4)} * uInflate * sqrt(1.0 - u * u * u);
  return z;
}

vec3 toSrgb(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 velour(vec3 N, vec3 albedo, float nap, float grain, float illum) {
  float NoL = dot(N, uLight);
  float NoV = clamp(N.z, 0.0, 1.0);
  float diff = clamp((NoL + 0.4) / 1.4, 0.0, 1.0);
  vec3 col = albedo * (0.12 + 1.137 * diff * diff) * illum;
  float napL = nap > 0.0 ? nap * 1.35 : nap * 0.55;
  col *= (1.0 + 0.3 * uLook.x * napL) * (1.0 + 0.75 * uLook.y * grain);
  float rim = pow(1.0 - NoV, 2.4);
  float lit = 0.1 + 1.05 * clamp(NoL + 0.3, 0.0, 1.3);
  col += uSheenCol * uLook.w * rim * lit * illum * (1.0 + 0.4 * uLook.x * napL) * (1.0 + 0.75 * uLook.y * grain);
  float toward = max(NoL - uLight.z * 0.97, 0.0);
  col += uSheenCol * uLook.w * ${SHOULDER.toFixed(2)} * toward * illum * (1.0 + 0.75 * uLook.y * grain);
  return col;
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 p = uOrigin + fc * uUpp;

  vec2 q = p / uScale;
  vec4 D = vec4(0.0);
  if (uDeform > 0.0) {
    D = lattice(uGridTex, q);
    q = (p - D.xy) / uScale;
  }
  float hem = uEdge.y;
  float aa = uUpp;
  vec3 dither = texelFetch(uNoise, ivec2(gl_FragCoord.xy) & 255, 0).rgb - 0.5;

  float lift = 0.035 + 0.05 * uInflate;
  float dSh = max(sdRR(q - vec2(0.012, lift), uHalf + vec2(0.0, 0.01), uRad), 0.0);
  float shadow = uEdge.z * (0.55 * exp(-dSh / 0.03) + 0.45 * exp(-dSh / (0.14 + 0.06 * uInflate)));
  float sdOut = min(sdRR(q, uHalf, uRad), sdRR(q - vec2(0.0, hem * 0.5), uHalf + vec2(0.0, hem * 0.5), uRad));
  float dg = max(sdOut, 0.0) / 0.25;
  vec3 glow = toSrgb(uSheenCol * uEdge.w * 0.022 * exp(-dg * dg));
  vec2 toEdge = min(p - uOrigin, uOrigin + uCanvas * uUpp - p);
  float win = smoothstep(0.0, 0.22, min(toEdge.x, toEdge.y));
  glow *= win;
  shadow *= win;

  float far = 4.0 * uEdge.x * uUcss + 2.0 * aa;
  if (sdOut - uDeform / uScale > far) {
    outColor = vec4(glow + dither / 255.0, shadow);
    return;
  }
  if (uDeform > 0.0) {
    for (int i = 0; i < 2; i++) {
      D = lattice(uGridTex, q);
      q = (p - D.xy) / uScale;
    }
  }

  float sd = sdRR(q, uHalf, uRad);
  float sdHem = sdRR(q - vec2(0.0, hem * 0.5), uHalf + vec2(0.0, hem * 0.5), uRad);
  sdOut = min(sd, sdHem);
  if (sdOut > far) {
    outColor = vec4(glow + dither / 255.0, shadow);
    return;
  }

  vec4 nz = texture(uNoise, q / uUcss / 256.0);
  float grain = nz.r - 0.5;

  float fz = (texture(uNoise, q / (uUcss * 0.9) / 256.0 + 0.37).b - 0.35) * uEdge.x * uUcss;
  float cover = clamp(0.5 - (sdOut + fz) / aa, 0.0, 1.0);

  vec2 cuv = (q + vec2(0.0, ${FOLD_DRIFT.toFixed(2)} * D.z)) / vec2(${CLOTH_TX.toFixed(2)}, ${CLOTH_TY.toFixed(2)});
  vec4 cA = texture(uCloth, cuv);
  float th = uPhase + 0.35 * sin(1.3 * q.x + 0.7) + 0.25 * sin(2.1 * q.y - 0.9 * q.x);
  float k0 = floor(th);
  float sw = (th - k0) * 1.5707963;
  vec4 cB = texture(uCloth, cuv + crawlOffset(k0)) * cos(sw) + texture(uCloth, cuv + crawlOffset(k0 + 1.0)) * sin(sw);
  float napFix = mix(0.8, 0.3, uActive);
  float nap = napFix * cA.r + sqrt(1.0 - napFix * napFix) * cB.r;
  vec4 cl = vec4(nap, cB.gba);

  float e = max(-sd, 0.0);
  float eps = max(uUpp * 1.5, 0.002);
  float z0 = pillow(e);
  float zx = pillow(max(-sdRR(q + vec2(eps, 0.0), uHalf, uRad), 0.0));
  float zy = pillow(max(-sdRR(q + vec2(0.0, eps), uHalf, uRad), 0.0));
  vec2 g = vec2(zx - z0, zy - z0) / eps;
  if (uDeform > 0.0) g += lattice(uGridGrad, q).xy;
  float wr = uLook.z * (0.006 + 0.018 * max(uInflate - ${REST_PUFF.toFixed(2)}, 0.0) + 0.035 * D.w) * smoothstep(0.0, 0.08, e);
  wr *= clamp(0.65 + 0.45 * nap, 0.15, 1.5);
  g += wr * cl.ba;
  vec3 N = normalize(vec3(-g, 1.0));
  vec2 lxy = normalize(uLight.xy + 1e-5);
  float illum = clamp(1.0 + ${LIGHT_FALLOFF.toFixed(3)} * dot(q, lxy), 0.4, 1.6);
  vec3 face = velour(N, uFabric, nap, grain, illum);
  face *= 1.0 - clamp(-cl.g * wr * (7.0 + 5.0 * D.w), 0.0, 0.5);

  if (uInkOn > 0.5) {
    vec2 luv = q / (uHalf * 2.0) + 0.5;
    float ink = texture(uLabel, luv).a;
    if (ink > 0.002) {
      float pin = smoothstep(0.04, 0.3, nz.g);
      ink *= mix(1.0, pin, min(1.0, 0.75 * uLook.y));
      float NoL = dot(N, uLight);
      float diff = clamp((NoL + 0.5) / 1.5, 0.0, 1.0);
      vec3 inkCol = uInk * (0.55 + 0.6 * diff) * (1.0 + 0.3 * uLook.y * grain);
      face = mix(face, inkCol, ink * smoothstep(0.0, 0.03, e));
    }
  }

  vec3 col = face;
  if (sd > -aa) {
    vec2 n2 = nRR(q, uHalf, uRad);
    float s = clamp(sd / max(hem, 1e-4), 0.0, 1.0);
    float th = mix(1.0, 1.38, s);
    vec3 Nh = normalize(vec3(n2 * sin(th), cos(th)));
    vec3 hc = velour(Nh, uFabric * 0.8, nap, grain, illum);
    hc *= mix(0.45, 1.0, smoothstep(0.0, 0.45, s));
    col = mix(hc, face, clamp(0.5 - sd / aa, 0.0, 1.0));
  }

  vec3 rgb = toSrgb(col);
  float a = cover + (1.0 - cover) * shadow;
  outColor = vec4(rgb * cover + glow * (1.0 - cover) + dither / 255.0, a);
}`;

function makeLattice(hw, r) {
  const spanX = 2 * (hw + MARGIN);
  const spanY = 2 * (0.5 + MARGIN);
  const nx = clamp(Math.round(spanX / GRID_PITCH) + 1, 8, 160);
  const ny = clamp(Math.round(spanY / GRID_PITCH) + 1, 8, 96);
  const n = nx * ny;
  const L = {
    nx,
    ny,
    ox: -spanX / 2,
    oy: -spanY / 2,
    spanX,
    spanY,
    px: new Float32Array(n),
    py: new Float32Array(n),
    dirX: new Float32Array(n),
    dirY: new Float32Array(n),
    d: new Float32Array(n * 3),
    v: new Float32Array(n * 3),
    r: new Float32Array(n),
    rv: new Float32Array(n),
    gx: new Float32Array(nx * 3),
    gy: new Float32Array(ny * 3),
    tex: new Float32Array(n * 4),
    grad: new Float32Array(n * 2),
    key: ''
  };
  const ix = Math.max(0, hw - r);
  const iy = Math.max(0, 0.5 - r);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const x = L.ox + (L.spanX * i) / (nx - 1);
      const y = L.oy + (L.spanY * j) / (ny - 1);
      L.px[k] = x;
      L.py[k] = y;
      const dx = x - clamp(x, -ix, ix);
      const dy = y - clamp(y, -iy, iy);
      const len = Math.hypot(dx, dy);
      const reachIn = clamp((len - (0.5 - RIM_ZONE)) / RIM_ZONE, 0, 1);
      const k2 = (reachIn * reachIn * (3 - 2 * reachIn)) / Math.max(len, 1e-3);
      L.dirX[k] = dx * k2;
      L.dirY[k] = dy * k2;
    }
  }
  return L;
}

export function createVelourButton(hostEl, initialOpts = {}) {
  const hitBtn = hostEl?.querySelector('[data-vb-hit]');
  const fallbackSpan = hitBtn?.querySelector('.theme-toggle-fallback-label');
  if (!hostEl || !hitBtn) {
    return { update() {}, destroy() {} };
  }

  let cfg = {
    text: initialOpts.text ?? 'LIGHT',
    fabric: initialOpts.fabric ?? '#2C2E3B',
    textColor: initialOpts.textColor ?? '#F4F4F5',
    drift: initialOpts.drift ?? 5,
    rs: { ...PRESET_RESPONSE, ...(initialOpts.response || {}) },
    adv: { ...PRESET_ADVANCED, ...(initialOpts.advanced || {}) }
  };

  const setFallbackLabel = () => {
    if (fallbackSpan) fallbackSpan.textContent = cfg.text;
  };
  setFallbackLabel();

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.position = 'absolute';
  canvas.style.left = '50%';
  canvas.style.top = '50%';
  canvas.style.transform = 'translate(-50%, -50%)';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '1';
  hostEl.insertBefore(canvas, hitBtn);

  const glOpts = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false
  };
  let gl = canvas.getContext('webgl2', glOpts);
  const floatLinear = gl ? gl.getExtension('OES_texture_float_linear') : null;

  if (!gl || !floatLinear) {
    canvas.remove();
    hostEl.classList.add('is-fallback');
    return {
      update(next = {}) {
        cfg = { ...cfg, ...next };
        setFallbackLabel();
      },
      destroy() {}
    };
  }

  const state = {
    hov: 0,
    relT: -1,
    relFrom: 0,
    dwell: 0,
    hovTarget: 0,
    cx: 0,
    cy: 0,
    pvx: 0,
    pvy: 0,
    press: 0,
    pressV: 0,
    pressTarget: 0,
    inf: 0,
    infV: 0,
    acc: 0,
    labelKey: '',
    colorKey: '',
    fabric: [0, 0, 0],
    sheen: [0, 0, 0],
    ink: [0, 0, 0],
    quality: 1,
    phase: 0,
    act: 0,
    idle: false,
    idleDiv: IDLE_DIVISOR,
    expectMs: 16.7,
    raiseLocked: false,
    lastRaiseAt: -1,
    lost: false
  };

  const pt = { has: false, x: 0, y: 0, dirty: false, down: false, focus: false, bx: 0, by: 0 };

  let bwPx = hostEl.clientWidth || 104;
  let bhPx = hostEl.clientHeight || 36;
  let lattice = null;
  let reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  let prog = null;
  let texGrid = null;
  let texGrad = null;
  let texCloth = null;
  let texNoise = null;
  let texLabel = null;
  let gridDims = '';
  const loc = {};
  const ucache = {};
  let compiled = false;
  let parallel = null;
  let vs = null;
  let fs = null;
  const labelCanvas = document.createElement('canvas');

  const build = () => {
    const g = gl;
    compiled = false;
    parallel = g.getExtension('KHR_parallel_shader_compile');
    vs = g.createShader(g.VERTEX_SHADER);
    fs = g.createShader(g.FRAGMENT_SHADER);
    prog = g.createProgram();
    if (!vs || !fs || !prog) return;
    g.shaderSource(vs, VERT);
    g.shaderSource(fs, FRAG);
    g.compileShader(vs);
    g.compileShader(fs);
    g.attachShader(prog, vs);
    g.attachShader(prog, fs);
    g.linkProgram(prog);
    gridDims = '';
    for (const k in ucache) delete ucache[k];

    const mk = (filter, wrap) => {
      const t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filter);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap);
      return t;
    };
    texGrid = mk(g.LINEAR, g.CLAMP_TO_EDGE);
    texGrad = mk(g.LINEAR, g.CLAMP_TO_EDGE);
    texCloth = mk(g.LINEAR, g.REPEAT);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, CLOTH_W, CLOTH_H, 0, g.RGBA, g.FLOAT, bakeCloth());
    texNoise = mk(g.LINEAR, g.REPEAT);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 256, 256, 0, g.RGBA, g.UNSIGNED_BYTE, bakeNoise());
    texLabel = mk(g.LINEAR_MIPMAP_LINEAR, g.CLAMP_TO_EDGE);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4));
    state.labelKey = '';
  };

  const finishCompile = () => {
    const g = gl;
    if (compiled) return true;
    if (!prog || !vs || !fs) return false;
    if (parallel && !g.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) return false;
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
      console.warn('VelourBolster:', g.getShaderInfoLog(fs) || g.getProgramInfoLog(prog));
      hostEl.classList.add('is-fallback');
      canvas.style.display = 'none';
      return false;
    }
    g.useProgram(prog);
    const names = [
      'uCanvas', 'uOrigin', 'uUpp', 'uUcss', 'uHalf', 'uRad', 'uGrid', 'uDeform', 'uInflate', 'uScale', 'uPhase', 'uActive',
      'uFabric', 'uSheenCol', 'uInk', 'uInkOn', 'uLight', 'uLook', 'uEdge',
      'uGridTex', 'uCloth', 'uNoise', 'uLabel', 'uGridGrad'
    ];
    for (const n of names) loc[n] = g.getUniformLocation(prog, n);
    g.uniform1i(loc.uGridTex, 0);
    g.uniform1i(loc.uCloth, 1);
    g.uniform1i(loc.uNoise, 2);
    g.uniform1i(loc.uLabel, 3);
    g.uniform1i(loc.uGridGrad, 4);
    g.disable(g.BLEND);
    compiled = true;
    return true;
  };

  const setU = (name, a, b, c, d) => {
    const g = gl;
    let v = ucache[name];
    if (!v) v = ucache[name] = new Float32Array([NaN, NaN, NaN, NaN]);
    const n = d !== undefined ? 4 : c !== undefined ? 3 : b !== undefined ? 2 : 1;
    if (v[0] === a && (n < 2 || v[1] === b) && (n < 3 || v[2] === c) && (n < 4 || v[3] === d)) return;
    v[0] = a;
    if (b !== undefined) v[1] = b;
    if (c !== undefined) v[2] = c;
    if (d !== undefined) v[3] = d;
    const l = loc[name];
    if (n === 1) g.uniform1f(l, a);
    else if (n === 2) g.uniform2f(l, a, b);
    else if (n === 3) g.uniform3f(l, a, b, c);
    else g.uniform4f(l, a, b, c, d);
  };

  build();

  let fontTick = 0;
  const drawLabel = (wPx, hPx, scale) => {
    const g = gl;
    const txt = String(cfg.text || '').trim();
    const lines = txt ? [txt] : [];
    const lk = JSON.stringify([lines, Math.round(wPx * scale), Math.round(hPx * scale), fontTick]);
    if (lk === state.labelKey) return;
    state.labelKey = lk;
    const W = Math.max(1, Math.min(2048, Math.round(wPx * scale)));
    const H = Math.max(1, Math.min(1024, Math.round(hPx * scale)));
    labelCanvas.width = W;
    labelCanvas.height = H;
    const ctx = labelCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    if (lines.length) {
      let fsPx = Math.min(H * TEXT_SIZE, (H * TEXT_MAX_H) / LINE_H);
      ctx.font = `800 ${fsPx.toFixed(2)}px ${SANS}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${(0.06 * fsPx).toFixed(2)}px`;
      const inkW = (l) => {
        const mt = ctx.measureText(l);
        const lft = mt.actualBoundingBoxLeft;
        const rgt = mt.actualBoundingBoxRight;
        return Number.isFinite(lft) && Number.isFinite(rgt) && lft + rgt > 0 ? lft + rgt : mt.width;
      };
      const widest = inkW(lines[0]);
      if (widest > W * TEXT_MAX_W) {
        fsPx *= (W * TEXT_MAX_W) / widest;
        ctx.font = `800 ${fsPx.toFixed(2)}px ${SANS}`;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${(0.06 * fsPx).toFixed(2)}px`;
      }
      const capH = ctx.measureText('H').actualBoundingBoxAscent || fsPx * 0.72;
      const y = H / 2 - capH / 2 + capH - TEXT_LIFT * H;
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      const mt = ctx.measureText(lines[0]);
      const lft = mt.actualBoundingBoxLeft;
      const rgt = mt.actualBoundingBoxRight;
      const x = Number.isFinite(lft) && Number.isFinite(rgt) && lft + rgt > 0 ? W / 2 - (rgt - lft) / 2 : W / 2 - mt.width / 2;
      ctx.fillText(lines[0], x, y);
    }
    g.activeTexture(g.TEXTURE3);
    g.bindTexture(g.TEXTURE_2D, texLabel);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, labelCanvas);
    g.generateMipmap(g.TEXTURE_2D);
  };

  let raf = 0;
  let running = false;
  let visible = true;
  let pageVisible = !document.hidden;
  let last = 0;
  let tickCount = 0;
  let drawnFrames = 0;
  const gaps = new Float32Array(15);
  let gapN = 0;
  const lates = new Float32Array(9);
  let lateN = 0;
  let slowFrames = 0;
  let fastFrames = 0;
  let lastRaf = 0;
  const medTmp = new Float32Array(16);
  let pulseUntil = 0;

  const median = (a, n) => {
    const k = Math.min(n, a.length);
    for (let i = 0; i < k; i++) medTmp[i] = a[i];
    for (let i = 1; i < k; i++) {
      const v = medTmp[i];
      let j = i - 1;
      while (j >= 0 && medTmp[j] > v) {
        medTmp[j + 1] = medTmp[j];
        j--;
      }
      medTmp[j + 1] = v;
    }
    return medTmp[k >> 1];
  };

  const dampScale = () => (reduced ? 1.4 : Math.exp(-0.13 * (clamp(cfg.rs.wobble, 0, 10) - 5)));

  function wake() {
    if (running || !visible || !pageVisible || state.lost) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  const onFontsDone = () => {
    fontTick++;
    wake();
  };
  document.fonts?.addEventListener?.('loadingdone', onFontsDone);

  const onMove = (e) => {
    const r = hostEl.getBoundingClientRect();
    const pad = MARGIN * Math.max(r.height, 24);
    const near =
      e.clientX >= r.left - pad &&
      e.clientX <= r.right + pad &&
      e.clientY >= r.top - pad &&
      e.clientY <= r.bottom + pad;
    if (near) {
      pt.x = e.clientX;
      pt.y = e.clientY;
      pt.has = true;
      pt.dirty = true;
      wake();
    } else if (pt.has) {
      pt.has = false;
      pt.down = false;
      wake();
    }
  };
  const onDown = (e) => {
    pt.x = e.clientX;
    pt.y = e.clientY;
    pt.has = true;
    pt.dirty = true;
    pt.down = true;
    wake();
  };
  const onUp = (e) => {
    pt.down = false;
    if (e.pointerType === 'touch') pt.has = false;
    wake();
  };
  const onFocus = () => {
    pt.focus = hitBtn.matches(':focus-visible');
    wake();
  };
  const onBlur = () => {
    pt.focus = false;
    wake();
  };
  const onHitClick = () => {
    pulseUntil = performance.now() + 140;
    wake();
  };
  const onLeaveWindow = () => {
    if (pt.has || pt.down) {
      pt.has = false;
      pt.down = false;
      wake();
    }
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  hitBtn.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onLeaveWindow);
  document.addEventListener('mouseleave', onLeaveWindow);
  hitBtn.addEventListener('focus', onFocus);
  hitBtn.addEventListener('blur', onBlur);
  hitBtn.addEventListener('click', onHitClick);

  const ro = new ResizeObserver((entries) => {
    const r = entries[0].contentRect;
    if (r.width > 0 && r.height > 0) {
      bwPx = r.width;
      bhPx = r.height;
      wake();
    }
  });
  ro.observe(hostEl);

  const io = new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible) wake();
  });
  io.observe(hostEl);

  const onVis = () => {
    pageVisible = !document.hidden;
    if (pageVisible) wake();
  };
  document.addEventListener('visibilitychange', onVis);

  const onMq = () => {
    reduced = Boolean(mq?.matches);
    wake();
  };
  mq?.addEventListener?.('change', onMq);

  const stepLattice = (L) => {
    const bulge = clamp(cfg.rs.bulge, 0, 10) / 5;
    const pressK = clamp(cfg.rs.press, 0, 10) / 5;
    const dragK = reduced ? 0 : (clamp(cfg.rs.drag, 0, 10) / 5) * 3.8;
    const rippleK = reduced ? 0 : clamp(cfg.rs.ripple, 0, 10) / 5;
    const wl = MEM_W;
    const memK = wl * wl;
    const damp = 2 * wl * dampScale();
    const h = L.spanX / (L.nx - 1);
    const hy = L.spanY / (L.ny - 1);
    const Tx = MEM_T / (h * h);
    const Ty = MEM_T / (hy * hy);
    const Wx = (RIPPLE_SPEED * RIPPLE_SPEED) / (h * h);
    const Wy = (RIPPLE_SPEED * RIPPLE_SPEED) / (hy * hy);
    const inv2s = 1 / (2 * SWELL_SIGMA * SWELL_SIGMA);
    const inv2p = 1 / (2 * PRESS_SIGMA * PRESS_SIGMA);
    const inv2r = 1 / (2 * RIPPLE_SIGMA * RIPPLE_SIGMA);
    const wakeK = 1 + Math.min(WAKE_MAX, WAKE_GAIN * Math.hypot(state.pvx, state.pvy)) * (clamp(cfg.rs.drag, 0, 10) / 5);
    const amp = ((1 - DWELL_SHARE) * state.hov * state.hov + DWELL_SHARE * state.dwell) * bulge * wakeK;
    const pr = state.press * pressK;
    const { nx, ny, d, v, r, rv, dirX, dirY, gx, gy } = L;
    const pvx = clamp(state.pvx, -12, 12);
    const pvy = clamp(state.pvy, -12, 12);
    const dvx = pvx * dragK * state.hov;
    const dvy = pvy * dragK * state.hov;
    const stir = rippleK * state.hov * Math.min(Math.hypot(pvx, pvy), 8) * RIPPLE_GAIN;
    const driven = amp > 1e-5 || pr > 1e-5;
    const active = driven || stir > 0 || dvx !== 0 || dvy !== 0;
    if (active) {
      for (let i = 0; i < nx; i++) {
        const t = L.ox + (L.spanX * i) / (nx - 1) - state.cx;
        const t2 = t * t;
        gx[i * 3] = Math.exp(-t2 * inv2s);
        gx[i * 3 + 1] = Math.exp(-t2 * inv2p);
        gx[i * 3 + 2] = Math.exp(-t2 * inv2r);
      }
      for (let j = 0; j < ny; j++) {
        const t = L.oy + (L.spanY * j) / (ny - 1) - state.cy;
        const t2 = t * t;
        gy[j * 3] = Math.exp(-t2 * inv2s);
        gy[j * 3 + 1] = Math.exp(-t2 * inv2p);
        gy[j * 3 + 2] = Math.exp(-t2 * inv2r);
      }
    }
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        let tx = 0;
        let ty = 0;
        let tz = 0;
        let gs = 0;
        let gr = 0;
        if (active) {
          gs = gx[i * 3] * gy[j * 3];
          gr = gx[i * 3 + 2] * gy[j * 3 + 2];
          if (driven) {
            const gp = gx[i * 3 + 1] * gy[j * 3 + 1];
            const out = amp * (SWELL_XY * gs - FAR_SHRINK * (1 - gs)) + pr * gp * 0.04;
            tx = dirX[k] * out;
            ty = dirY[k] * out;
            tz = amp * gs * SWELL_Z - pr * gp * PRESS_Z;
          }
        }
        const k3 = k * 3;
        const kl = k3 - 3;
        const kr = k3 + 3;
        const ku = k3 - nx * 3;
        const kd = k3 + nx * 3;
        let di = d[k3];
        v[k3] += (memK * (tx - di) + Tx * (d[kl] + d[kr] - 2 * di) + Ty * (d[ku] + d[kd] - 2 * di) - damp * v[k3] + dvx * gs) * STEP;
        di = d[k3 + 1];
        v[k3 + 1] += (memK * (ty - di) + Tx * (d[kl + 1] + d[kr + 1] - 2 * di) + Ty * (d[ku + 1] + d[kd + 1] - 2 * di) - damp * v[k3 + 1] + dvy * gs) * STEP;
        di = d[k3 + 2];
        v[k3 + 2] += (memK * (tz - di) + Tx * (d[kl + 2] + d[kr + 2] - 2 * di) + Ty * (d[ku + 2] + d[kd + 2] - 2 * di) - damp * v[k3 + 2]) * STEP;
        const ri = r[k];
        rv[k] += (Wx * (r[k - 1] + r[k + 1] - 2 * ri) + Wy * (r[k - nx] + r[k + nx] - 2 * ri) - RIPPLE_DAMP * rv[k] - 40 * ri + stir * gr) * STEP;
      }
    }
    for (let k = 0; k < nx * ny; k++) {
      const k3 = k * 3;
      d[k3] += v[k3] * STEP;
      d[k3 + 1] += v[k3 + 1] * STEP;
      d[k3 + 2] += v[k3 + 2] * STEP;
      r[k] += rv[k] * STEP;
    }
  };

  const clothOut = [0, 0];
  const clothPoint = (x, y) => {
    const L = lattice;
    const sc = 1 + HOVER_GROW * state.inf;
    let qx = x / sc;
    let qy = y / sc;
    if (L) {
      for (let it = 0; it < 3; it++) {
        const fx = clamp(((qx - L.ox) / L.spanX) * (L.nx - 1), 0, L.nx - 1.001);
        const fy = clamp(((qy - L.oy) / L.spanY) * (L.ny - 1), 0, L.ny - 1.001);
        const i = Math.floor(fx);
        const j = Math.floor(fy);
        const u = fx - i;
        const w = fy - j;
        const k = j * L.nx + i;
        const d = L.d;
        const n3 = L.nx * 3;
        const dx = (1 - w) * ((1 - u) * d[k * 3] + u * d[k * 3 + 3]) + w * ((1 - u) * d[k * 3 + n3] + u * d[k * 3 + n3 + 3]);
        const dy = (1 - w) * ((1 - u) * d[k * 3 + 1] + u * d[k * 3 + 4]) + w * ((1 - u) * d[k * 3 + n3 + 1] + u * d[k * 3 + n3 + 4]);
        qx = (x - dx) / sc;
        qy = (y - dy) / sc;
      }
    }
    clothOut[0] = qx;
    clothOut[1] = qy;
    return clothOut;
  };

  const frame = (now) => {
    const g = gl;
    if (!g || g.isContextLost()) return 0;
    if (!finishCompile()) return 1;

    const hw = bwPx / Math.max(bhPx, 1) / 2;
    const rr = 0.5;
    const mPx = MARGIN * bhPx;
    const cssW = bwPx + 2 * mPx;
    const cssH = bhPx + 2 * mPx;

    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;

    if (pt.has && pt.dirty) {
      pt.dirty = false;
      const r = hostEl.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        pt.bx = (pt.x - (r.left + r.width / 2)) / bhPx;
        pt.by = (pt.y - (r.top + r.height / 2)) / bhPx;
      }
    }

    const inside = (x, y) => {
      const qx = Math.abs(x) - hw + rr;
      const qy = Math.abs(y) - 0.5 + rr;
      return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - rr;
    };

    const reach = clamp(cfg.rs.reach, 0, 10) * 0.03;
    let target = 0;
    let tx = state.cx;
    let ty = state.cy;
    if (pt.has) {
      const sdp = inside(...clothPoint(pt.bx, pt.by));
      target = sdp <= reach + (state.hovTarget > 0 ? HOVER_HYST : 0) ? 1 : 0;
      tx = pt.bx;
      ty = pt.by;
    } else if (pt.focus) {
      target = 1;
      tx = 0;
      ty = 0;
    }
    state.hovTarget = target;
    const pressing = (pt.down && pt.has && target > 0) || now < pulseUntil;
    state.pressTarget = pressing ? 1 : 0;

    state.acc = Math.min(state.acc + dt, 0.1);
    while (state.acc >= STEP) {
      state.acc -= STEP;
      if (state.hovTarget > state.hov) {
        state.hov += (state.hovTarget - state.hov) * (1 - Math.exp(-STEP / 0.05));
        state.relT = -1;
      } else if (state.hov > 0) {
        if (state.relT < 0) {
          state.relT = 0;
          state.relFrom = state.hov;
        }
        state.relT += STEP;
        const u = Math.min(1, state.relT / Math.max(0.05, cfg.rs.release));
        state.hov = state.relFrom * (1 - u * u * (3 - 2 * u));
      }
      if (state.hovTarget > 0) state.dwell += (state.hov - state.dwell) * (1 - Math.exp(-STEP / DWELL_TAU));
      state.dwell = Math.min(state.dwell, state.hov);
      const kc = 1 - Math.exp(-STEP / 0.05);
      const ncx = state.cx + (tx - state.cx) * kc;
      const ncy = state.cy + (ty - state.cy) * kc;
      const kv = 1 - Math.exp(-STEP / 0.06);
      state.pvx += ((ncx - state.cx) / STEP - state.pvx) * kv;
      state.pvy += ((ncy - state.cy) / STEP - state.pvy) * kv;
      state.cx = ncx;
      state.cy = ncy;

      const wp = 2 * Math.PI * (state.pressTarget > state.press ? 6 : 3.2);
      const zp = Math.min(1, 0.55 * dampScale());
      state.pressV += (wp * wp * (state.pressTarget - state.press) - 2 * zp * wp * state.pressV) * STEP;
      state.press += state.pressV * STEP;

      const puff = clamp(cfg.rs.puff, 0, 10) / 5;
      const it = ((1 - DWELL_SHARE) * state.hov + DWELL_SHARE * state.dwell) * puff - state.press * 0.35 * (clamp(cfg.rs.press, 0, 10) / 5);
      const wi = INF_W;
      state.infV += (wi * wi * (it - state.inf) - 2 * wi * dampScale() * state.infV) * STEP;
      state.inf += state.infV * STEP;

      const act = Math.min(1, Math.max(state.hov, Math.abs(state.inf)));
      state.act = act;
      const crawl = reduced ? 0 : (clamp(cfg.drift, 0, 10) / 5) * (CRAWL_REST + CRAWL_ACTIVE * act);
      state.phase = (state.phase + crawl * STEP) % CRAWL_CYCLE;
      if (lattice) stepLattice(lattice);
    }

    const lk = `${hw.toFixed(4)}|${rr.toFixed(4)}`;
    if (!lattice || lattice.key !== lk) {
      lattice = makeLattice(hw, rr);
      lattice.key = lk;
    }
    const L = lattice;

    const tolD = 0.25 / Math.max(bhPx, 1);
    const tolV = 0.5 / Math.max(bhPx, 1);
    let maxV = 0;
    let maxD = 0;
    let maxXY = 0;
    const n = L.nx * L.ny;
    for (let k = 0; k < n * 3; k++) {
      const a = Math.abs(L.v[k]);
      if (a > maxV) maxV = a;
      const b = Math.abs(L.d[k]);
      if (b > maxD) maxD = b;
      if (k % 3 !== 2 && b > maxXY) maxXY = b;
    }
    let maxR = 0;
    for (let k = 0; k < n; k++) {
      const a = Math.abs(L.rv[k]) * 0.05;
      if (a > maxV) maxV = a;
      const b = Math.abs(L.r[k]);
      if (b > maxR) maxR = b;
    }
    const springsQuiet =
      Math.abs(state.hov - state.hovTarget) < 1e-3 &&
      Math.abs(state.press - state.pressTarget) < 2e-3 &&
      Math.abs(state.pressV) < 0.01 &&
      Math.abs(state.infV) < 0.01 &&
      Math.abs(state.pvx) + Math.abs(state.pvy) < 0.01;
    const latticeQuiet = maxV < tolV;
    let settled = springsQuiet && latticeQuiet;
    if (settled && state.hovTarget === 0 && state.pressTarget === 0) {
      if (maxD < tolD * 4 && maxR < tolD && Math.abs(state.inf) < 0.004) {
        L.d.fill(0);
        L.v.fill(0);
        L.r.fill(0);
        L.rv.fill(0);
        maxR = 0;
        maxD = 0;
        maxXY = 0;
        state.inf = 0;
        state.infV = 0;
        state.press = 0;
        state.pressV = 0;
        state.hov = 0;
      } else settled = false;
    }
    const deformed = maxD > 1e-6 || maxR > 1e-6;

    const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    let scale = Math.min(MAX_DPR, dpr) * state.quality;
    const cap = Math.sqrt(PIXEL_CAP / Math.max(1, cssW * cssH));
    scale = Math.max(1, Math.min(scale, cap));
    const pw = Math.max(1, Math.round(cssW * scale));
    const ph = Math.max(1, Math.round(cssH * scale));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    g.viewport(0, 0, pw, ph);

    const ck = `${cfg.fabric}|${cfg.textColor}`;
    if (ck !== state.colorKey) {
      state.colorKey = ck;
      const f = resolveRGB(hostEl, cfg.fabric).map(srgbToLin);
      const t = resolveRGB(hostEl, cfg.textColor).map(srgbToLin);
      state.fabric = f;
      state.ink = t;
      const mx = Math.max(f[0], f[1], f[2], 1e-4);
      state.sheen = f.map((val) => (val / mx) * 0.95 + 0.008);
    }

    drawLabel(bwPx, bhPx, Math.min(3, scale * 1.25));

    const Lt = L.tex;
    const Lg = L.grad;
    const hx = L.spanX / (L.nx - 1);
    const hy = L.spanY / (L.ny - 1);
    const D3 = L.d;
    const R1 = L.r;
    for (let j = 0; j < L.ny; j++) {
      for (let i = 0; i < L.nx; i++) {
        const k = j * L.nx + i;
        const il = i > 0 ? k - 1 : k;
        const ir = i < L.nx - 1 ? k + 1 : k;
        const ju = j > 0 ? k - L.nx : k;
        const jd = j < L.ny - 1 ? k + L.nx : k;
        const sx = 1 / (hx * (ir - il || 1));
        const sy = 1 / (hy * ((jd - ju) / L.nx || 1));
        const exx = (D3[ir * 3] - D3[il * 3]) * sx;
        const eyy = (D3[jd * 3 + 1] - D3[ju * 3 + 1]) * sy;
        const exy = 0.5 * ((D3[jd * 3] - D3[ju * 3]) * sy + (D3[ir * 3 + 1] - D3[il * 3 + 1]) * sx);
        const dz = D3[k * 3 + 2];
        Lt[k * 4] = D3[k * 3];
        Lt[k * 4 + 1] = D3[k * 3 + 1];
        Lt[k * 4 + 2] = dz;
        Lt[k * 4 + 3] = Math.min(1, 2.6 * Math.sqrt(exx * exx + eyy * eyy + 2 * exy * exy) + 2.2 * Math.abs(dz));
        Lg[k * 2] = (D3[ir * 3 + 2] - D3[il * 3 + 2] + R1[ir] - R1[il]) * sx;
        Lg[k * 2 + 1] = (D3[jd * 3 + 2] - D3[ju * 3 + 2] + R1[jd] - R1[ju]) * sy;
      }
    }
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, texGrid);
    const gd = `${L.nx}x${L.ny}`;
    if (gd !== gridDims) {
      gridDims = gd;
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, L.nx, L.ny, 0, g.RGBA, g.FLOAT, Lt);
      g.activeTexture(g.TEXTURE4);
      g.bindTexture(g.TEXTURE_2D, texGrad);
      g.texImage2D(g.TEXTURE_2D, 0, g.RG16F, L.nx, L.ny, 0, g.RG, g.FLOAT, Lg);
    } else if (deformed || !settled) {
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, L.nx, L.ny, g.RGBA, g.FLOAT, Lt);
      g.activeTexture(g.TEXTURE4);
      g.bindTexture(g.TEXTURE_2D, texGrad);
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, L.nx, L.ny, g.RG, g.FLOAT, Lg);
    }
    g.activeTexture(g.TEXTURE4);
    g.bindTexture(g.TEXTURE_2D, texGrad);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, texCloth);
    g.activeTexture(g.TEXTURE2);
    g.bindTexture(g.TEXTURE_2D, texNoise);
    g.activeTexture(g.TEXTURE3);
    g.bindTexture(g.TEXTURE_2D, texLabel);

    const a = cfg.adv;
    const upp = 1 / (bhPx * scale);
    setU('uCanvas', pw, ph);
    setU('uOrigin', -cssW / 2 / bhPx, -cssH / 2 / bhPx);
    setU('uUpp', upp);
    setU('uUcss', 1 / bhPx);
    setU('uHalf', hw, 0.5);
    setU('uRad', rr);
    setU('uGrid', L.ox, L.oy, L.spanX, L.spanY);
    setU('uDeform', deformed ? Math.max(maxXY * 1.42, 1e-5) : 0);
    setU('uInflate', REST_PUFF + Math.max(-0.5, state.inf));
    setU('uPhase', state.phase);
    setU('uActive', state.act);
    setU('uScale', 1 + HOVER_GROW * state.inf - PRESS_SQUASH * Math.max(0, state.press) * (clamp(cfg.rs.press, 0, 10) / 5));
    setU('uFabric', state.fabric[0], state.fabric[1], state.fabric[2]);
    setU('uSheenCol', state.sheen[0], state.sheen[1], state.sheen[2]);
    setU('uInk', state.ink[0], state.ink[1], state.ink[2]);
    setU('uInkOn', String(cfg.text || '').trim().length ? 1 : 0);
    const la = (a.lightAngle * Math.PI) / 180;
    const le = (clamp(a.lightHeight, 1, 89) * Math.PI) / 180;
    setU('uLight', Math.sin(la) * Math.cos(le), -Math.cos(la) * Math.cos(le), Math.sin(le));
    setU('uLook', a.nap / 100, a.pile / 100, a.wrinkles / 100, a.sheen / 100);
    setU('uEdge', Math.max(0, a.fuzz), (Math.max(0, a.hem) / 100) * (1 + 0.15 * Math.max(0, state.inf)), a.shadow / 100, a.glow / 100);

    g.drawArrays(g.TRIANGLES, 0, 3);
    drawnFrames++;

    const creeping = settled && !reduced && cfg.drift > 0 && state.act <= 0.05;
    lates[lateN % lates.length] = (dt * 1000) / Math.max(8, state.expectMs);
    lateN++;
    if (lateN > 30 && (!settled || creeping)) {
      const med = median(lates, lateN);
      if (creeping && med > 1.4 && state.idleDiv < IDLE_DIVISOR_MAX) {
        state.idleDiv++;
        lateN = 0;
      } else if (med > (creeping ? 1.1 : 1.55)) {
        slowFrames++;
        fastFrames = 0;
        if (slowFrames > 20 && state.quality > QUALITY_FLOOR) {
          state.quality = Math.max(QUALITY_FLOOR, state.quality * 0.85);
          slowFrames = 0;
          if (drawnFrames - state.lastRaiseAt < 120) state.raiseLocked = true;
        }
      } else if (med < 1.14) {
        fastFrames++;
        slowFrames = 0;
        if (fastFrames > 120 && state.quality < 1 && !state.raiseLocked) {
          state.quality = Math.min(1, state.quality / 0.85);
          state.lastRaiseAt = drawnFrames;
          fastFrames = 0;
        }
      }
    }

    if (!settled) return 1;
    if (reduced || cfg.drift <= 0) return 0;
    return state.act > 0.05 ? 1 : 2;
  };

  function tick(now) {
    raf = 0;
    if (!running) return;
    if (lastRaf) {
      gaps[gapN % gaps.length] = now - lastRaf;
      gapN++;
    }
    lastRaf = now;
    tickCount++;
    const period = gapN >= 5 ? median(gaps, gapN) : 16.7;
    const every = Math.max(1, Math.floor(16.7 / Math.max(period, 1) + 0.1)) * (state.idle ? state.idleDiv : 1);
    state.expectMs = 16.7 * (state.idle ? state.idleDiv : 1);
    if (tickCount % every !== 0) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const mode = frame(now);
    state.idle = mode === 2;
    if (mode) raf = requestAnimationFrame(tick);
    else {
      running = false;
      lastRaf = 0;
      gapN = 0;
    }
  }

  wake();

  return {
    update(next = {}) {
      cfg = { ...cfg, ...next };
      setFallbackLabel();
      wake();
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq?.removeEventListener?.('change', onMq);
      document.removeEventListener('visibilitychange', onVis);
      document.fonts?.removeEventListener?.('loadingdone', onFontsDone);
      window.removeEventListener('pointermove', onMove);
      hitBtn.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onLeaveWindow);
      document.removeEventListener('mouseleave', onLeaveWindow);
      hitBtn.removeEventListener('focus', onFocus);
      hitBtn.removeEventListener('blur', onBlur);
      hitBtn.removeEventListener('click', onHitClick);
    }
  };
}