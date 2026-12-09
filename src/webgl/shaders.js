/**
 * GLSL shader sources for the Gargantua black hole, gravitational lensing,
 * tilted accretion disk, orbiting micro-particles, and deep-space starfield.
 */

const NOISE_GLSL = `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += amp * vnoise(p);
      p = rot * p * 2.03;
      amp *= 0.5;
    }
    return v;
  }
`;

export const STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uScrollY;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.08 + aSeed) * 0.08;
    p.y = mod(p.y + cos(uTime * 0.06 + aSeed) * 0.08 + uScrollY + 10.0, 20.0) - 10.0;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uPixelRatio * (10.0 / -mv.z);
    vAlpha = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.4 + aSeed * 3.0));
    gl_Position = projectionMatrix * mv;
  }
`;

export const STAR_FRAGMENT_SHADER = `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(0.88, 0.92, 1.0, glow * vAlpha * 0.85);
  }
`;

export const QUAD_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LENSING_FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec2 vUv;
  ${NOISE_GLSL}
  void main() {
    float tilt = -0.14;
    mat2 R = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt));
    vec2 p = R * vUv;

    float r = length(p);
    float angle = atan(p.y, p.x);
    float rShadow = 0.215;

    float dRing = abs(r - rShadow * 1.05);
    float photonRing = exp(-dRing * 52.0) * 1.45 + exp(-dRing * 16.0) * 0.55;
    float beam = 0.85 + 0.25 * cos(angle + 0.6);

    vec2 warped = vec2(p.x * (0.58 + 0.42 * smoothstep(0.0, 0.55, abs(p.y))), p.y * 1.18);
    float rWarp = length(warped);

    float a1 = angle - uTime * 0.14 + rWarp * 2.2;
    float a2 = angle + uTime * 0.11 - rWarp * 3.1;
    float swirl = fbm(vec2(cos(a1) * 2.2 + rWarp * 6.0, sin(a1) * 2.2 - uTime * 0.15));
    float wisps = fbm(vec2(cos(a2) * 3.8 + rWarp * 8.5, sin(a2) * 3.8 + uTime * 0.12));

    float haloBand = exp(-abs(rWarp - 0.265) * 11.0);
    float outerHalo = exp(-max(rWarp - 0.22, 0.0) * 5.2) * (0.45 + 0.55 * swirl);

    float outsideCore = smoothstep(rShadow * 0.94, rShadow * 1.04, r);
    float edgeFade = smoothstep(0.98, 0.42, r);

    float intensity = (photonRing * beam + haloBand * (0.55 + 0.65 * wisps) + outerHalo * 0.5) * outsideCore * edgeFade;
    vec3 col = mix(vec3(0.68, 0.76, 0.92), vec3(1.0, 1.0, 1.0), clamp(photonRing + haloBand * 0.6, 0.0, 1.0));
    gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
  }
`;

export const DISK_FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec2 vUv;
  ${NOISE_GLSL}
  void main() {
    float r = length(vUv);
    if (r < 0.22 || r > 0.98) discard;

    float angle = atan(vUv.y, vUv.x);
    float speed = uTime * (0.85 / (r + 0.15));
    float n1 = fbm(vec2(cos(angle + speed) * 2.4 + r * 6.0, sin(angle + speed) * 2.4 - uTime * 0.12));
    float a2 = angle + speed * 0.9 + r * 3.5;
    float n2 = fbm(vec2(cos(a2) * 3.6 + r * 8.0, sin(a2) * 3.6 - r * 5.0));

    float innerMask = smoothstep(0.22, 0.285, r);
    float outerMask = smoothstep(0.98, 0.36, r);
    float brightCore = exp(-max(r - 0.28, 0.0) * 6.5);

    float rings = 0.72 + 0.28 * sin(r * 55.0 - uTime * 1.2 + n1 * 3.0);
    float density = (brightCore * 0.9 + n1 * n2 * 1.15) * innerMask * outerMask * rings;

    float doppler = 0.8 + 0.3 * cos(angle + 2.6);
    density *= doppler;

    vec3 col = mix(vec3(0.55, 0.65, 0.82), vec3(0.98, 0.99, 1.0), clamp(brightCore * 1.2 + n2 * 0.5, 0.0, 1.0));
    gl_FragColor = vec4(col * density * 1.3, clamp(density, 0.0, 1.0));
  }
`;

export const DISK_PARTICLE_VERTEX_SHADER = `
  attribute float aRadius;
  attribute float aAngle;
  attribute float aSpeed;
  attribute float aHeight;
  attribute float aSize;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vAlpha;
  void main() {
    float ang = aAngle + uTime * aSpeed;
    vec3 pos = vec3(cos(ang) * aRadius, aHeight, sin(ang) * aRadius);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * uPixelRatio * (9.0 / -mv.z);
    float radFade = smoothstep(4.6, 1.4, aRadius);
    vAlpha = 0.25 + 0.75 * radFade;
    gl_Position = projectionMatrix * mv;
  }
`;

export const DISK_PARTICLE_FRAGMENT_SHADER = `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float g = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(0.94, 0.97, 1.0, g * vAlpha * 0.85);
  }
`;
