/**
 * Scroll-driven shooting star & comet trail weaving from top to bottom of <main>,
 * styled to match the space / black-hole palette (#ffffff, #22d3ee, #6366f1).
 */

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export function initShootingStar() {
  const canvas = document.getElementById('shooting-star-canvas');
  const mainEl = document.querySelector('main');
  if (!canvas || !mainEl) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let maxScroll = 1;
  let pathPoints = [];
  let sparks = [];

  const WAYPOINTS = [
    { x: 0.44, y: 0.0 },
    { x: 0.22, y: 0.14 },
    { x: 0.84, y: 0.30 },
    { x: 0.14, y: 0.48 },
    { x: 0.86, y: 0.66 },
    { x: 0.20, y: 0.83 },
    { x: 0.50, y: 1.0 }
  ];

  function buildPath() {
    const startDocY = height * 0.16;
    const endDocY = maxScroll + height * 0.78;
    const spanY = Math.max(endDocY - startDocY, 1);

    const pts = WAYPOINTS.map((wp) => ({
      x: wp.x * width,
      y: startDocY + wp.y * spanY
    }));

    const samples = [];
    const segs = pts.length - 1;
    const stepsPerSeg = 48;

    for (let s = 0; s < segs; s++) {
      const p0 = pts[Math.max(s - 1, 0)];
      const p1 = pts[s];
      const p2 = pts[s + 1];
      const p3 = pts[Math.min(s + 2, pts.length - 1)];

      const count = s === segs - 1 ? stepsPerSeg + 1 : stepsPerSeg;
      for (let i = 0; i < count; i++) {
        const t = i / stepsPerSeg;
        samples.push({
          x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
          y: catmullRom(p0.y, p1.y, p2.y, p3.y, t)
        });
      }
    }

    // Arc-length parameterization for smooth travel speed
    const cumLen = [0];
    let totalLen = 0;
    for (let i = 1; i < samples.length; i++) {
      const dx = samples[i].x - samples[i - 1].x;
      const dy = samples[i].y - samples[i - 1].y;
      totalLen += Math.hypot(dx, dy);
      cumLen.push(totalLen);
    }

    const uniformCount = 360;
    const uniform = [];
    let j = 0;
    for (let k = 0; k <= uniformCount; k++) {
      const targetLen = (k / uniformCount) * totalLen;
      while (j < cumLen.length - 2 && cumLen[j + 1] < targetLen) j++;
      const segLen = Math.max(cumLen[j + 1] - cumLen[j], 1e-5);
      const alpha = (targetLen - cumLen[j]) / segLen;
      uniform.push({
        x: samples[j].x + (samples[j + 1].x - samples[j].x) * alpha,
        y: samples[j].y + (samples[j + 1].y - samples[j].y) * alpha
      });
    }

    pathPoints = uniform;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mainBottom = mainEl.offsetTop + mainEl.offsetHeight;
    maxScroll = Math.max(mainBottom - height * 0.72, 1);
    buildPath();
  }

  function sampleAt(progress) {
    if (!pathPoints.length) return { x: width * 0.5, y: height * 0.2, angle: Math.PI / 2 };
    const clamped = clamp(progress, 0, 1);
    const maxIdx = pathPoints.length - 1;
    const exact = clamped * maxIdx;
    const idx = Math.min(Math.floor(exact), maxIdx - 1);
    const frac = exact - idx;
    const a = pathPoints[idx];
    const b = pathPoints[idx + 1] || a;
    return {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      angle: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }

  let targetP = 0;
  let currentP = 0;
  let lastHead = null;
  let rafId = 0;
  let lastTime = performance.now();

  function syncTarget() {
    targetP = clamp(window.scrollY / maxScroll, 0, 1);
  }

  function spawnSpark(x, y, vx, vy) {
    if (sparks.length > 48) sparks.shift();
    sparks.push({
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 34,
      vy: vy + (Math.random() - 0.5) * 34,
      life: 1,
      decay: 1.5 + Math.random() * 1.1,
      size: 0.9 + Math.random() * 1.5,
      cyan: Math.random() > 0.45
    });
  }

  function drawStarHead(x, y, angle, pulse) {
    // Outer indigo-cyan bloom
    const bloomR = 26 + pulse * 4;
    const bloom = ctx.createRadialGradient(x, y, 0, x, y, bloomR);
    bloom.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    bloom.addColorStop(0.22, 'rgba(165, 243, 252, 0.55)');
    bloom.addColorStop(0.55, 'rgba(99, 102, 241, 0.22)');
    bloom.addColorStop(1, 'rgba(99, 102, 241, 0)');
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(x, y, bloomR, 0, Math.PI * 2);
    ctx.fill();

    // 4-point diffraction star flare aligned with travel direction
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const drawRay = (len, thick, alpha) => {
      const grad = ctx.createLinearGradient(-len, 0, len, 0);
      grad.addColorStop(0, 'rgba(99, 102, 241, 0)');
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, len, thick, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    drawRay(18 + pulse * 3, 1.4, 0.9);
    ctx.rotate(Math.PI / 2);
    drawRay(12 + pulse * 2, 1.1, 0.7);
    ctx.restore();

    // Crisp white core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function render(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (prefersReducedMotion) {
      currentP = targetP;
    } else {
      currentP += (targetP - currentP) * 0.12;
      if (Math.abs(targetP - currentP) < 0.0002) {
        currentP = targetP;
      }
    }

    const scrollY = window.scrollY;
    ctx.clearRect(0, 0, width, height);

    if (!pathPoints.length) return;

    const maxIdx = pathPoints.length - 1;
    const headIdxFloat = clamp(currentP, 0, 1) * maxIdx;
    const head = sampleAt(currentP);
    const headScreenX = head.x;
    const headScreenY = head.y - scrollY;

    // 1. Subtle faint orbit guide path drawn up to the current position
    const endIdx = Math.floor(headIdxFloat);
    if (endIdx >= 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pathPoints[0].x, pathPoints[0].y - scrollY);
      for (let i = 1; i <= endIdx; i++) {
        ctx.lineTo(pathPoints[i].x, pathPoints[i].y - scrollY);
      }
      ctx.lineTo(headScreenX, headScreenY);
      ctx.strokeStyle = 'rgba(165, 180, 252, 0.16)';
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // 2. Tapered luminous shooting-star comet tail behind the head
    const tailSpan = 56; // ~15% of the path length
    const startTailFloat = Math.max(0, headIdxFloat - tailSpan);
    const startTailIdx = Math.floor(startTailFloat);
    const segCount = Math.max(1, endIdx - startTailIdx + 1);

    if (headIdxFloat > 0.5) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      let prevX = pathPoints[startTailIdx].x;
      let prevY = pathPoints[startTailIdx].y - scrollY;

      for (let step = 1; step <= segCount; step++) {
        const pt =
          step === segCount
            ? { x: headScreenX, y: headScreenY }
            : {
                x: pathPoints[startTailIdx + step].x,
                y: pathPoints[startTailIdx + step].y - scrollY
              };

        const t = step / segCount; // 0 at tail end, 1 at star head
        const alphaOuter = t * t * 0.34;
        const alphaCore = t * t * t * 0.9;

        // Soft indigo-cyan outer tail
        ctx.strokeStyle = `rgba(99, 102, 241, ${alphaOuter.toFixed(3)})`;
        ctx.lineWidth = 1 + t * 5.5;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();

        // Bright cyan-white inner core
        ctx.strokeStyle =
          t > 0.65
            ? `rgba(255, 255, 255, ${alphaCore.toFixed(3)})`
            : `rgba(34, 211, 238, ${(alphaCore * 0.85).toFixed(3)})`;
        ctx.lineWidth = 0.5 + t * 2.2;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();

        prevX = pt.x;
        prevY = pt.y;
      }
      ctx.restore();
    }

    // 3. Emit & update star-dust sparks when moving
    if (!prefersReducedMotion && lastHead) {
      const dx = head.x - lastHead.x;
      const dy = head.y - lastHead.y;
      const moved = Math.hypot(dx, dy);
      if (moved > 1.5) {
        const spawnCount = Math.min(3, Math.ceil(moved / 10));
        for (let i = 0; i < spawnCount; i++) {
          spawnSpark(head.x, head.y, -dx * 1.4, -dy * 1.4);
        }
      }
    }
    lastHead = { x: head.x, y: head.y };

    if (sparks.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= sp.decay * dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.cyan
          ? `rgba(34, 211, 238, ${(sp.life * 0.75).toFixed(3)})`
          : `rgba(255, 255, 255, ${(sp.life * 0.8).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y - scrollY, sp.size * sp.life, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. Draw shooting star head if inside viewport
    if (headScreenY > -40 && headScreenY < height + 40) {
      const pulse = prefersReducedMotion ? 0 : 0.5 + 0.5 * Math.sin(now * 0.005);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawStarHead(headScreenX, headScreenY, head.angle, pulse);
      ctx.restore();
    }

    const stillMoving =
      !prefersReducedMotion &&
      (Math.abs(targetP - currentP) > 0.0002 || sparks.length > 0 || (headScreenY > -40 && headScreenY < height + 40));

    if (stillMoving && !document.hidden) {
      rafId = window.requestAnimationFrame(render);
    } else {
      rafId = 0;
    }
  }

  function ensureRunning() {
    if (!rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(render);
    }
  }

  resize();
  syncTarget();
  currentP = targetP;
  render(performance.now());

  window.addEventListener(
    'scroll',
    () => {
      syncTarget();
      ensureRunning();
    },
    { passive: true }
  );

  window.addEventListener(
    'resize',
    () => {
      resize();
      syncTarget();
      ensureRunning();
    },
    { passive: true }
  );

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => {
      resize();
      syncTarget();
      ensureRunning();
    });
    ro.observe(mainEl);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      ensureRunning();
    }
  });
}
