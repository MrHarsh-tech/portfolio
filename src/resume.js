import {
  SKILL_CATEGORIES,
  FEATURED_PROJECTS,
  MORE_PROJECTS,
  EXPERIENCES,
  CERTIFICATIONS,
  EDUCATION
} from './data/portfolioData.js';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderResumeSheets(container) {
  if (!container) return;

  const skillsHtml = SKILL_CATEGORIES.map(
    (cat) => `
      <div class="rs-skill-group">
        <div class="rs-skill-cat">${escapeHtml(cat.index)} · ${escapeHtml(cat.title)}</div>
        <div class="rs-skill-items">${cat.tags.map(escapeHtml).join(' · ')}</div>
      </div>`
  ).join('');

  const featuredHtml = FEATURED_PROJECTS.map((project) => {
    const links = [];
    if (project.liveUrl) {
      links.push(`<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener">Live Demo ↗</a>`);
    }
    if (project.githubUrl) {
      links.push(`<a href="${escapeHtml(project.githubUrl)}" target="_blank" rel="noopener">GitHub ↗</a>`);
    }
    return `
      <article class="rs-entry">
        <div class="rs-entry-top">
          <h3 class="rs-entry-title">${escapeHtml(project.title)}</h3>
          <span class="rs-entry-date">${escapeHtml(project.type)} · ${escapeHtml(project.date)}</span>
        </div>
        <div class="rs-entry-meta">${escapeHtml(project.stack)}</div>
        <p class="rs-entry-desc">${escapeHtml(project.description)}</p>
        ${links.length ? `<div class="rs-entry-links">${links.join('')}</div>` : ''}
      </article>`;
  }).join('');

  const moreProjectsHtml = MORE_PROJECTS.map(
    (mp) => `
      <article class="rs-entry">
        <div class="rs-entry-top">
          <h3 class="rs-entry-title">${escapeHtml(mp.name)}</h3>
          <span class="rs-entry-date">Additional Project</span>
        </div>
        <div class="rs-entry-meta">${escapeHtml(mp.stack)}</div>
      </article>`
  ).join('');

  const expHtml = EXPERIENCES.map((exp) => {
    const orgHtml = exp.orgLink
      ? `${escapeHtml(exp.org)} · <a href="${escapeHtml(exp.orgLink.url)}" target="_blank" rel="noopener">${escapeHtml(exp.orgLink.label)} ↗</a>`
      : escapeHtml(exp.org);
    return `
      <article class="rs-entry">
        <div class="rs-entry-top">
          <h3 class="rs-entry-title">${escapeHtml(exp.title)}</h3>
          <span class="rs-entry-date">${escapeHtml(exp.date)}</span>
        </div>
        <div class="rs-entry-meta">${orgHtml}</div>
        <p class="rs-entry-desc">${exp.descriptionHtml}</p>
      </article>`;
  }).join('');

  const certsHtml = CERTIFICATIONS.map((cert) => {
    const issuerHtml = cert.issuerText
      ? escapeHtml(cert.issuerText)
      : `${cert.issuerPrefix ? escapeHtml(cert.issuerPrefix) : ''}${escapeHtml(cert.issuerLink?.label || '')}`;
    return `
      <div class="rs-cert-row">
        <div>
          <div class="rs-cert-name">${escapeHtml(cert.name)}</div>
          <div class="rs-cert-issuer">${issuerHtml}</div>
        </div>
        <div class="rs-cert-right">
          <span>${escapeHtml(cert.date)}</span>
          <a href="${escapeHtml(cert.url)}" target="_blank" rel="noopener">Verify ↗</a>
        </div>
      </div>`;
  }).join('');

  const eduHtml = EDUCATION.map(
    (edu) => `
      <article class="rs-entry">
        <div class="rs-entry-top">
          <h3 class="rs-entry-title">${escapeHtml(edu.school)}</h3>
          <span class="rs-entry-date">${escapeHtml(edu.when)}</span>
        </div>
        <div class="rs-entry-meta">${escapeHtml(edu.location)}</div>
        <p class="rs-entry-desc">${escapeHtml(edu.degree)}</p>
      </article>`
  ).join('');

  container.innerHTML = `
    <article class="resume-sheet">
      <div class="sheet-folio">
        <span>SHEET 01 / 03</span>
        <span>PROFILE &amp; TECHNICAL SKILLS</span>
      </div>
      <div class="rs-section" id="sheet-summary">
        <header class="rs-header">
          <div>
            <h1 class="rs-name">Harsh Yadav</h1>
            <div class="rs-role">Full-Stack Developer · B.Tech CSE Undergraduate</div>
          </div>
          <div class="rs-contacts">
            <a href="mailto:harahyadav01@gmail.com">harahyadav01@gmail.com</a>
            <a href="https://github.com/MrHarsh-tech" target="_blank" rel="noopener">github.com/MrHarsh-tech</a>
            <a href="https://www.linkedin.com/in/harsh-yadav18/" target="_blank" rel="noopener">linkedin.com/in/harsh-yadav18</a>
          </div>
        </header>
        <p class="rs-summary">
          <strong>Computer Science undergraduate</strong> at Lovely Professional University building end-to-end full-stack applications with
          <strong>React, Next.js, TypeScript, Node.js, PostgreSQL, Supabase, and MongoDB</strong>, alongside a Java desktop application powered by core data structures and a Python real-time systems-monitoring utility.
        </p>
      </div>
      <div class="rs-section" id="sheet-skills">
        <h2 class="rs-section-title">02 — Technical Skills</h2>
        <div class="rs-skills-list">${skillsHtml}</div>
      </div>
    </article>

    <article class="resume-sheet">
      <div class="sheet-folio">
        <span>SHEET 02 / 03</span>
        <span>PROJECTS &amp; EXPERIENCE</span>
      </div>
      <div class="rs-section" id="sheet-projects">
        <h2 class="rs-section-title">03 — Featured Projects</h2>
        <div class="rs-entry-list">${featuredHtml}${moreProjectsHtml}</div>
      </div>
      <div class="rs-section" id="sheet-experience">
        <h2 class="rs-section-title">04 — Experience &amp; Training</h2>
        <div class="rs-entry-list">${expHtml}</div>
      </div>
    </article>

    <article class="resume-sheet">
      <div class="sheet-folio">
        <span>SHEET 03 / 03</span>
        <span>CREDENTIALS &amp; EDUCATION</span>
      </div>
      <div class="rs-section" id="sheet-certs">
        <h2 class="rs-section-title">05 — Verified Certifications</h2>
        <div>${certsHtml}</div>
      </div>
      <div class="rs-section" id="sheet-education">
        <h2 class="rs-section-title">06 — Education</h2>
        <div class="rs-entry-list">${eduHtml}</div>
      </div>
    </article>
  `;
}

function initResumeBook() {
  const shelfView = document.getElementById('bookShelfView');
  const readerView = document.getElementById('sheetsReaderView');
  const sheetsStack = document.getElementById('resumeSheetsStack');
  const openTriggers = [
    document.getElementById('openBookTrigger'),
    document.getElementById('openSheetsTrigger'),
    document.getElementById('openSheetsBtn')
  ].filter(Boolean);
  const closeTriggers = [
    document.getElementById('closeSheetsBtn'),
    document.getElementById('readerCloseIconBtn')
  ].filter(Boolean);
  const printBtn = document.getElementById('printResumeBtn');
  const menuToggle = document.getElementById('menuToggle');
  const navLinks = document.getElementById('navLinks');

  renderResumeSheets(sheetsStack);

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
  }

  let isOpen = false;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function openSheets() {
    if (isOpen || !shelfView || !readerView) return;
    isOpen = true;

    const showReader = () => {
      shelfView.hidden = true;
      shelfView.classList.remove('is-leaving');
      readerView.hidden = false;
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    };

    if (prefersReduced) {
      showReader();
      return;
    }

    shelfView.classList.add('is-leaving');
    window.setTimeout(showReader, 260);
  }

  function closeSheets() {
    if (!isOpen || !shelfView || !readerView) return;
    isOpen = false;
    readerView.hidden = true;
    shelfView.hidden = false;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  openTriggers.forEach((btn) => btn.addEventListener('click', openSheets));
  closeTriggers.forEach((btn) => btn.addEventListener('click', closeSheets));

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeSheets();
  });

  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  // Active TOC link tracking while reading sheets
  const tocLinks = Array.from(document.querySelectorAll('.toc-link'));
  const sections = Array.from(document.querySelectorAll('.rs-section[id]'));
  if (tocLinks.length && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            tocLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('data-target') === id);
            });
          }
        });
      },
      { rootMargin: '-20% 0px -65% 0px' }
    );
    sections.forEach((sec) => observer.observe(sec));
  }
}

function bootstrap() {
  initResumeBook();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
