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
  document.querySelectorAll('.skill-category.reveal').forEach((card, i) => {
    card.style.transitionDelay = `${i * 0.08}s`;
  });
  document.querySelectorAll('.cert-card.reveal').forEach((card, i) => {
    card.style.transitionDelay = `${i * 0.06}s`;
  });

  // Subtle cursor spotlight on glass cards
  const cardSelector =
    '.highlight-card, .skill-category, .project-card, .exp-card, .cert-card, .edu-card, .social-icon-btn, .contact-form-card, .about-profile-card';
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

  // In-page Web3Forms AJAX submission
  initContactForm();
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
