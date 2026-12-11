/**
 * UI interactions: navbar scroll state, mobile drawer, active link observer,
 * scroll-reveal animations, scroll-to-top button, and subtle card cursor spotlight.
 */
export function initInteractions() {
  const navbar = document.getElementById('navbar');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');
  const scrollTopBtn = document.getElementById('scrollTop');
  const scrollProgressEl = document.getElementById('scrollProgress');

  // Hero typewriter animation
  initHeroTypewriter();

  function updateScrollUi() {
    const scrollY = window.scrollY;
    if (navbar) navbar.classList.toggle('scrolled', scrollY > 50);
    if (scrollTopBtn) scrollTopBtn.classList.toggle('visible', scrollY > 500);
    if (scrollProgressEl) {
      const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const pct = Math.min(Math.max(Math.round((scrollY / maxScroll) * 100), 0), 100);
      scrollProgressEl.textContent = `${String(pct).padStart(3, '0')}%`;
    }
  }
  updateScrollUi();
  window.addEventListener('scroll', updateScrollUi, { passive: true });

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('active');
      navLinks.classList.toggle('open');
      document.body.style.overflow = navLinks.classList.contains('open') ? 'hidden' : '';
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('active');
        navLinks.classList.remove('open');
        document.body.style.overflow = '';
      });
    });

    // Active nav link on scroll
    const sections = document.querySelectorAll('section[id], footer[id]');
    const navLinkEls = navLinks.querySelectorAll('a:not(.nav-cta)');
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinkEls.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
            });
          }
        });
      },
      { rootMargin: '-30% 0px -70% 0px' }
    );
    sections.forEach((section) => sectionObserver.observe(section));
  }

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );
  reveals.forEach((el) => revealObserver.observe(el));

  // Scroll-to-top click
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Stagger delays
  const skillCards = Array.from(document.querySelectorAll('.skill-category.reveal'));
  skillCards.forEach((card, i) => {
    card.style.transitionDelay = `${i * 0.08}s`;
  });
  document.querySelectorAll('.cert-card.reveal').forEach((card, i) => {
    card.style.transitionDelay = `${i * 0.06}s`;
  });

  // Subtle cursor spotlight on glass cards
  const cardSelector =
    '.about-editorial, .about-portrait-card, .about-pillar-cell, .skill-category, .project-poster, .project-drawer, .exp-card, .cert-card, .edu-card, .social-icon-btn, .contact-form-card';
  document.querySelectorAll(cardSelector).forEach((card) => {
    card.addEventListener(
      'pointermove',
      (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  });

  // Editorial About section interactive process rows & pillar stepper
  initAboutEditorial();

  // 3D parallax & curved-grid hover motion for skill cards (preserves colors)
  initSkillsGridMotion(skillCards);

  // Alternating poster-to-empty-side reveal for Projects
  initProjectPosterReveal();
  initPosterGalleries();

  // Page-sheet curtain transition into the final Contact ("Let's talk") section
  initContactPageTransition();

  // In-page Web3Forms AJAX submission
  initContactForm();
}

function initAboutEditorial() {
  const cells = Array.from(document.querySelectorAll('.about-pillar-cell'));
  if (!cells.length) return;

  let activeIdx = 0;

  function setActivePillar(idx) {
    activeIdx = ((idx % cells.length) + cells.length) % cells.length;
    cells.forEach((cell, i) => {
      const active = i === activeIdx;
      cell.classList.toggle('is-active', active);
      cell.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  cells.forEach((cell, i) => {
    cell.addEventListener('click', () => setActivePillar(i));
    cell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActivePillar(i);
      }
    });
  });
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function lerp(current, target, factor) {
  return current + (target - current) * factor;
}

function initSkillsGridMotion(cards) {
  const stage = document.getElementById('skillsStage');
  const grid = document.getElementById('skillsGrid');
  if (!stage || !grid || !cards.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (prefersReduced || !supportsHover) return;

  // Enable 3D transform control once each card's scroll-reveal settles
  cards.forEach((card, index) => {
    const activateTilt = () => {
      card.style.transitionDelay = '';
      card.classList.add('tilt-ready');
    };
    const delayMs = index * 80 + 750;
    const obs = new MutationObserver(() => {
      if (card.classList.contains('visible')) {
        obs.disconnect();
        window.setTimeout(activateTilt, delayMs);
      }
    });
    if (card.classList.contains('visible')) {
      window.setTimeout(activateTilt, delayMs);
    } else {
      obs.observe(card, { attributes: true, attributeFilter: ['class'] });
    }
  });

  const gridState = {
    tx: 0, ty: 0, rx: 0, ry: 0,
    targetTx: 0, targetTy: 0, targetRx: 0, targetRy: 0
  };
  const cardStates = cards.map(() => ({
    tx: 0, ty: 0, tz: 0, rx: 0, ry: 0, scale: 1,
    targetTx: 0, targetTy: 0, targetTz: 0, targetRx: 0, targetRy: 0, targetScale: 1
  }));

  let rafId = 0;
  let isPointerInside = false;

  function applyTransforms() {
    grid.style.setProperty('--grid-tx', `${gridState.tx.toFixed(2)}px`);
    grid.style.setProperty('--grid-ty', `${gridState.ty.toFixed(2)}px`);
    grid.style.setProperty('--grid-rx', `${gridState.rx.toFixed(2)}deg`);
    grid.style.setProperty('--grid-ry', `${gridState.ry.toFixed(2)}deg`);

    cards.forEach((card, i) => {
      const s = cardStates[i];
      card.style.setProperty('--card-tx', `${s.tx.toFixed(2)}px`);
      card.style.setProperty('--card-ty', `${s.ty.toFixed(2)}px`);
      card.style.setProperty('--card-tz', `${s.tz.toFixed(2)}px`);
      card.style.setProperty('--card-rx', `${s.rx.toFixed(2)}deg`);
      card.style.setProperty('--card-ry', `${s.ry.toFixed(2)}deg`);
      card.style.setProperty('--card-scale', s.scale.toFixed(4));
    });
  }

  function tick() {
    const ease = 0.11;
    let settled = !isPointerInside;

    const step = (obj, keys) => {
      for (const k of keys) {
        const targetKey = `target${k[0].toUpperCase()}${k.slice(1)}`;
        obj[k] = lerp(obj[k], obj[targetKey], ease);
        if (Math.abs(obj[k] - obj[targetKey]) > 0.005) {
          settled = false;
        } else {
          obj[k] = obj[targetKey];
        }
      }
    };

    step(gridState, ['tx', 'ty', 'rx', 'ry']);
    cardStates.forEach((s) => step(s, ['tx', 'ty', 'tz', 'rx', 'ry', 'scale']));
    applyTransforms();

    if (settled) {
      rafId = 0;
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  }

  function ensureRunning() {
    if (!rafId) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  stage.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      isPointerInside = true;

      const stageRect = stage.getBoundingClientRect();
      if (!stageRect.width || !stageRect.height) return;

      const px = e.clientX - stageRect.left;
      const py = e.clientY - stageRect.top;
      const nx = clamp((px / stageRect.width) * 2 - 1, -1, 1);
      const ny = clamp((py / stageRect.height) * 2 - 1, -1, 1);

      gridState.targetTx = -nx * 20;
      gridState.targetTy = -ny * 14;
      gridState.targetRx = ny * 4.8;
      gridState.targetRy = -nx * 6.0;

      const hoveredCard = e.target instanceof Element ? e.target.closest('.skill-category') : null;

      cards.forEach((card, i) => {
        const s = cardStates[i];
        const centerX = card.offsetLeft + card.offsetWidth * 0.5;
        const centerY = card.offsetTop + card.offsetHeight * 0.5;
        const dx = px - centerX;
        const dy = py - centerY;
        const cx = clamp(dx / Math.max(card.offsetWidth * 0.5, 1), -1, 1);
        const cy = clamp(dy / Math.max(card.offsetHeight * 0.5, 1), -1, 1);

        if (card === hoveredCard) {
          card.style.zIndex = '2';
          s.targetRx = -cy * 13.0;
          s.targetRy = cx * 15.0;
          s.targetTx = cx * 8;
          s.targetTy = cy * 6 - 6;
          s.targetTz = 32;
          s.targetScale = 1.045;
        } else {
          card.style.zIndex = '';
          const dist = Math.hypot(dx, dy);
          const falloff = Math.max(0.25, 1 - dist / Math.max(stageRect.width * 0.9, 1));
          const pushX = dist > 1 ? -(dx / dist) * 6 * falloff : 0;
          const pushY = dist > 1 ? -(dy / dist) * 5 * falloff : 0;

          s.targetRx = -cy * 6.4 * falloff;
          s.targetRy = cx * 7.2 * falloff;
          s.targetTx = pushX;
          s.targetTy = pushY;
          s.targetTz = -10 * falloff;
          s.targetScale = hoveredCard ? 0.98 : 0.99;
        }
      });

      ensureRunning();
    },
    { passive: true }
  );

  stage.addEventListener('pointerleave', () => {
    isPointerInside = false;
    gridState.targetTx = 0;
    gridState.targetTy = 0;
    gridState.targetRx = 0;
    gridState.targetRy = 0;

    cards.forEach((card, i) => {
      card.style.zIndex = '';
      const s = cardStates[i];
      s.targetTx = 0;
      s.targetTy = 0;
      s.targetTz = 0;
      s.targetRx = 0;
      s.targetRy = 0;
      s.targetScale = 1;
    });

    ensureRunning();
  });
}

function initProjectPosterReveal() {
  const rows = Array.from(document.querySelectorAll('.project-poster-row'));
  if (!rows.length) return;

  const setOpenState = (row, open) => {
    row.classList.toggle('is-open', open);
    const trigger = row.querySelector('.project-poster');
    if (trigger) trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    rows.forEach((row) => setOpenState(row, true));
    return;
  }

  // Click / keyboard toggle lets user manually pin or collapse any project drawer
  rows.forEach((row) => {
    const trigger = row.querySelector('.project-poster');
    if (!trigger) return;
    const toggle = () => {
      const next = !row.classList.contains('is-open');
      row.dataset.pinned = next ? 'true' : 'false';
      setOpenState(row, next);
    };
    trigger.addEventListener('click', toggle);
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  });

  // Automatically unfold onto the opposite empty side when scrolled into view
  const posterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const row = entry.target;
        if (row.dataset.pinned === 'true') return;
        setOpenState(row, entry.isIntersecting);
      });
    },
    { threshold: 0.25, rootMargin: '-14% 0px -14% 0px' }
  );

  rows.forEach((row) => posterObserver.observe(row));
}

function initPosterGalleries() {
  document.querySelectorAll('.project-screenshot[data-gallery="true"]').forEach((gallery) => {
    const slides = Array.from(gallery.querySelectorAll('.poster-gallery-slide'));
    const countEl = gallery.querySelector('.pg-count');
    const prevBtn = gallery.querySelector('.pg-prev');
    const nextBtn = gallery.querySelector('.pg-next');
    if (slides.length < 2) return;

    let active = 0;
    const total = String(slides.length).padStart(2, '0');

    function show(idx) {
      active = ((idx % slides.length) + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === active));
      if (countEl) countEl.textContent = `${String(active + 1).padStart(2, '0')} / ${total}`;
    }

    [prevBtn, nextBtn].forEach((btn, dirIdx) => {
      if (!btn) return;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        show(active + (dirIdx === 0 ? -1 : 1));
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
      });
    });
  });
}

function initContactPageTransition() {
  const mainEl = document.querySelector('main');
  const contactEl = document.getElementById('contact');
  if (!mainEl || !contactEl) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    contactEl.style.setProperty('--contact-p', '1');
    return;
  }

  function update() {
    const vh = window.innerHeight || 1;
    const rect = contactEl.getBoundingClientRect();
    const raw = (vh - rect.top) / Math.max(vh, 1);
    const p = clamp(raw, 0, 1);
    const eased = p * p * (3 - 2 * p);

    contactEl.style.setProperty('--contact-p', eased.toFixed(4));

    if (p <= 0) {
      mainEl.style.transform = '';
      mainEl.style.opacity = '';
    } else {
      const lagY = eased * Math.min(vh * 0.28, 260);
      const scale = 1 - eased * 0.055;
      const opacity = 1 - eased * 0.72;
      mainEl.style.transform = `translate3d(0, ${lagY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      mainEl.style.opacity = opacity.toFixed(3);
    }
  }

  document.querySelectorAll('a[href="#contact"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetTop = Math.max(0, window.scrollY + contactEl.getBoundingClientRect().top);
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
      if (window.location.hash !== '#contact') {
        history.pushState(null, '', '#contact');
      }
    });
  });

  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
}

function initContactForm() {
  const form = document.getElementById('contactForm');
  const statusEl = document.getElementById('formStatus');
  const submitBtn = document.getElementById('formSubmitBtn');
  if (!form || !statusEl || !submitBtn) return;

  const defaultBtnHtml = submitBtn.innerHTML;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.textContent = '';
    statusEl.className = 'form-status';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending...';

    try {
      const payload = Object.fromEntries(new FormData(form));
      const response = await fetch(form.action, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payload)
      });
      const result = await response.json();

      if (response.ok && result.success) {
        statusEl.textContent = "Message sent! I'll get back to you soon.";
        statusEl.classList.add('success');
        form.reset();
      } else {
        statusEl.textContent = result.message || 'Could not send message. Please try again.';
        statusEl.classList.add('error');
      }
    } catch {
      statusEl.textContent = 'Network error. Please check your connection and try again.';
      statusEl.classList.add('error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = defaultBtnHtml;
    }
  });
}

/**
 * Hero heading typewriter animation.
 * Types "Hi, I'm" then "Harsh Yadav" character by character,
 * pauses, then loops.
 */
function initHeroTypewriter() {
  const heading = document.getElementById('heroHeading');
  const line1 = document.getElementById('heroLine1');
  const line2 = document.getElementById('heroLine2');

  if (!heading || !line1 || !line2) return;

  // Respect reduced motion preference
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    line1.textContent = "Hi, I\u2019m";
    line2.textContent = "Harsh Yadav";
    return;
  }

  const line1Text = "Hi, I\u2019m".split('');
  const line2Text = "Harsh Yadav".split('');

  let timeoutId = null;
  let i = 0;
  let j = 0;
  let typingLine1 = true;

  function clearTypewriter() {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    line1.innerHTML = '';
    line2.innerHTML = '';
    i = 0;
    j = 0;
    typingLine1 = true;
  }

  function typeChar() {
    if (typingLine1) {
      if (i < line1Text.length) {
        const span = document.createElement('span');
        span.className = 'char';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = line1Text[i];
        line1.appendChild(span);
        i++;
        timeoutId = setTimeout(typeChar, 80);
      } else {
        typingLine1 = false;
        timeoutId = setTimeout(typeChar, 80);
      }
    } else {
      if (j < line2Text.length) {
        const span = document.createElement('span');
        span.className = 'char';
        span.setAttribute('aria-hidden', 'true');
        span.textContent = line2Text[j];
        line2.appendChild(span);
        j++;
        timeoutId = setTimeout(typeChar, 80);
      } else {
        // Both lines complete - wait 2500ms then restart
        timeoutId = setTimeout(() => {
          clearTypewriter();
          typeChar();
        }, 2500);
      }
    }
  }

  // Start the animation
  typeChar();
}

/**
 * Theme toggle: Dark Mode (default) <-> Light Mode with CloudSky
 * Persists preference in localStorage
 */
export function initThemeToggle(cloudSky, blackHole, shootingStar) {
  const toggleBtn = document.getElementById('themeToggle');
  if (!toggleBtn) return;

  const html = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  // Read saved theme or default to dark
  let currentTheme = 'dark';
  try {
    const saved = localStorage.getItem('portfolio-theme');
    if (saved === 'light' || saved === 'dark') {
      currentTheme = saved;
    }
  } catch (e) {}

  // Apply initial theme
  function applyTheme(theme) {
    if (theme === 'light') {
      html.setAttribute('data-theme', 'light');
      toggleBtn.setAttribute('aria-pressed', 'true');
      toggleBtn.setAttribute('aria-label', 'Switch to dark mode');
      toggleBtn.title = 'Switch to dark mode';
    } else {
      html.removeAttribute('data-theme');
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.setAttribute('aria-label', 'Switch to light mode');
      toggleBtn.title = 'Switch to light mode';
    }
    currentTheme = theme;
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch (e) {}

    // Update Velour Bolster button
    const velourBtn = window.__velourBtn;
    if (velourBtn && typeof velourBtn.update === 'function') {
      velourBtn.update({
        text: theme === 'light' ? 'DARK' : 'LIGHT',
        fabric: theme === 'light' ? '#123354' : '#2C2E3B',
        textColor: theme === 'light' ? '#E8F1FA' : '#F4F4F5'
      });
    }
  }

  // Initialize
  applyTheme(currentTheme);

  // Toggle on click
  toggleBtn.addEventListener('click', () => {
    const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    updateBackgrounds(nextTheme);
  });

  // Sync CloudSky and space backgrounds
  function updateBackgrounds(theme) {
    const isLight = theme === 'light';

    // CloudSky: active only in light mode
    if (cloudSky && typeof cloudSky.setActive === 'function') {
      cloudSky.setActive(isLight);
    }

    // Black hole & shooting star: pause/hide in light mode via CSS
    // (CSS handles display:none, but we can also pause their render loops if they expose controllers)
    // If controllers have pause/resume methods, call them here:
    if (blackHole && typeof blackHole.setPaused === 'function') {
      blackHole.setPaused(isLight);
    }
    if (shootingStar && typeof shootingStar.setPaused === 'function') {
      shootingStar.setPaused(isLight);
    }
  }

  // Listen for system theme changes (only if user hasn't set a preference)
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', (e) => {
    try {
      const saved = localStorage.getItem('portfolio-theme');
      if (!saved) {
        applyTheme(e.matches ? 'dark' : 'light');
        updateBackgrounds(e.matches ? 'dark' : 'light');
      }
    } catch (err) {}
  });

  // Initial background sync
  updateBackgrounds(currentTheme);
}
