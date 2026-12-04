import {
  STAR_VERTEX_SHADER,
  STAR_FRAGMENT_SHADER,
  QUAD_VERTEX_SHADER,
  LENSING_FRAGMENT_SHADER,
  DISK_FRAGMENT_SHADER,
  DISK_PARTICLE_VERTEX_SHADER,
  DISK_PARTICLE_FRAGMENT_SHADER
} from './shaders.js';

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

function initFallbackStars(canvas, prefersReducedMotion) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  const stars = Array.from({ length: 180 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 1.4 + 0.3,
    a: Math.random() * 0.7 + 0.2,
    s: Math.random() * 0.00015 + 0.00005
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const scrollNorm = (window.scrollY * 0.15) / Math.max(h, 1);
    for (const st of stars) {
      if (!prefersReducedMotion) st.y = (st.y - st.s + 1) % 1;
      const drawY = (((st.y - scrollNorm) % 1) + 1) % 1;
      ctx.fillStyle = `rgba(226, 232, 240, ${st.a})`;
      ctx.beginPath();
      ctx.arc(st.x * w, drawY * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!prefersReducedMotion && !document.hidden) requestAnimationFrame(draw);
  }

  draw();
}

function createStarfield(THREE, dpr) {
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starSeeds = new Float32Array(starCount);

  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 34;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
    starPos[i * 3 + 2] = -Math.random() * 18 - 1.5;
    starSizes[i] = Math.random() * 2.2 + 0.6;
    starSeeds[i] = Math.random() * 6.2831;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(starSeeds, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScrollY: { value: 0 },
      uPixelRatio: { value: dpr }
    },
    vertexShader: STAR_VERTEX_SHADER,
    fragmentShader: STAR_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  return { points: new THREE.Points(geo, mat), material: mat };
}

function createDiskParticles(THREE, dpr) {
  const count = 2200;
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const speeds = new Float32Array(count);
  const heights = new Float32Array(count);
  const sizes = new Float32Array(count);
  const pos = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const t = Math.pow(Math.random(), 1.6);
    const rad = 1.22 + t * 3.35;
    radii[i] = rad;
    angles[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.55 / Math.pow(rad, 1.15);
    heights[i] = (Math.random() - 0.5) * (0.08 + t * 0.22);
    sizes[i] = Math.random() * 2.0 + 0.6;
    pos[i * 3] = Math.cos(angles[i]) * rad;
    pos[i * 3 + 1] = heights[i];
    pos[i * 3 + 2] = Math.sin(angles[i]) * rad;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr }
    },
    vertexShader: DISK_PARTICLE_VERTEX_SHADER,
    fragmentShader: DISK_PARTICLE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = 5;
  return { points, material: mat };
}

/**
 * Initializes the Gargantua WebGL black hole & starfield canvas, with 2D fallback.
 */
export async function initBlackHole() {
  const canvas = document.getElementById('blackhole-canvas');
  if (!canvas) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

  let THREE;
  let renderer;
  try {
    THREE = await import(THREE_CDN);
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    initFallbackStars(canvas, prefersReducedMotion);
    return;
  }

  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.25, 11.5);

  const bhGroup = new THREE.Group();
  scene.add(bhGroup);

  // 1. Starfield
  const { points: starPoints, material: starMat } = createStarfield(THREE, dpr);
  scene.add(starPoints);

  // 2. Event Horizon & Faint Geodesic Wireframe
  const coreRadius = 1.06;
  const coreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(coreRadius, 48, 48),
    new THREE.MeshBasicMaterial({ color: 0x000000 })
  );
  coreMesh.renderOrder = 2;
  bhGroup.add(coreMesh);

  const wireCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(coreRadius * 1.006, 2),
    new THREE.MeshBasicMaterial({ color: 0xdbe4ff, wireframe: true, transparent: true, opacity: 0.065 })
  );
  wireCore.renderOrder = 3;
  bhGroup.add(wireCore);

  // 3. Gravitational Lensing & Photon Ring Billboard
  const lensingMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: QUAD_VERTEX_SHADER,
    fragmentShader: LENSING_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const lensingPlane = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 10.2), lensingMat);
  lensingPlane.position.z = -0.15;
  lensingPlane.renderOrder = 1;
  bhGroup.add(lensingPlane);

  // 4. Tilted Swirling Accretion Disk + Particles + Wireframe Orbital Rings
  const diskGroup = new THREE.Group();
  diskGroup.rotation.x = 1.31;
  diskGroup.rotation.z = -0.16;
  bhGroup.add(diskGroup);

  const diskMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    side: THREE.DoubleSide,
    vertexShader: QUAD_VERTEX_SHADER,
    fragmentShader: DISK_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const diskPlane = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), diskMat);
  diskPlane.rotation.x = Math.PI / 2;
  diskPlane.renderOrder = 4;
  diskGroup.add(diskPlane);

  const { points: diskParticles, material: particleMat } = createDiskParticles(THREE, dpr);
  diskGroup.add(diskParticles);

  [1.36, 1.85, 2.55, 3.45, 4.25].forEach((rad, idx) => {
    const segs = 128;
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad));
    }
    const loop = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: idx === 0 ? 0.16 : 0.065 })
    );
    loop.renderOrder = 5;
    diskGroup.add(loop);
  });

  // Responsive layout & scroll synchronization
  let baseY = 0.12;
  let worldPerPx = 0.01;

  function updateLayout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);

    const fovRad = (camera.fov * Math.PI) / 180;
    const visibleWorldHeight = 2 * Math.tan(fovRad / 2) * camera.position.z;
    const halfWorldWidth = (visibleWorldHeight * camera.aspect) / 2;
    worldPerPx = visibleWorldHeight / Math.max(h, 1);

    if (w <= 768) {
      baseY = 0.85;
      bhGroup.position.x = 0;
      bhGroup.scale.setScalar(0.66);
    } else {
      baseY = 0.12;
      bhGroup.position.x = Math.max(3.15, halfWorldWidth * 0.48);
      bhGroup.scale.setScalar(w < 1150 ? 0.78 : 0.9);
    }
    bhGroup.position.y = baseY + window.scrollY * worldPerPx;
  }

  updateLayout();
  window.addEventListener('resize', updateLayout);

  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );

  let clockTime = 0;
  let lastTimestamp = performance.now();
  let rafId = null;

  function renderFrame(now) {
    const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
    lastTimestamp = now;
    if (!prefersReducedMotion) clockTime += dt;

    mouseX += (targetMouseX - mouseX) * 0.04;
    mouseY += (targetMouseY - mouseY) * 0.04;

    const scrollWorld = window.scrollY * worldPerPx;
    bhGroup.position.y = baseY + scrollWorld;
    starMat.uniforms.uScrollY.value = scrollWorld * 0.25;

    starMat.uniforms.uTime.value = clockTime;
    lensingMat.uniforms.uTime.value = clockTime;
    diskMat.uniforms.uTime.value = clockTime;
    particleMat.uniforms.uTime.value = clockTime;

    wireCore.rotation.y = clockTime * 0.08;
    wireCore.rotation.x = clockTime * 0.04;

    bhGroup.rotation.y = mouseX * 0.14;
    bhGroup.rotation.x = -mouseY * 0.1;
    starPoints.rotation.y = -mouseX * 0.025;
    starPoints.rotation.x = mouseY * 0.02;

    renderer.render(scene, camera);

    if (!prefersReducedMotion && !document.hidden) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (prefersReducedMotion) renderFrame(performance.now());
    },
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!prefersReducedMotion) {
      lastTimestamp = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }
  });

  rafId = requestAnimationFrame(renderFrame);
}
