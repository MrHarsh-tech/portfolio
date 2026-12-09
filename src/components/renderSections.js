import {
  HIGHLIGHT_CARDS,
  SKILL_CATEGORIES,
  FEATURED_PROJECTS,
  MORE_PROJECTS,
  EXPERIENCES,
  CERTIFICATIONS,
  EDUCATION
} from '../data/portfolioData.js';
import { TECH_ICONS } from './techIcons.js';

const EXTERNAL_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>`;
const GITHUB_ICON = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>`;

const SKILL_ICONS = {
  code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
  layout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>`,
  server: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><line x1="6" y1="6.5" x2="6.01" y2="6.5"/><line x1="6" y1="17.5" x2="6.01" y2="17.5"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  cpu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="2" x2="9" y2="5"/><line x1="15" y1="2" x2="15" y2="5"/><line x1="9" y1="19" x2="9" y2="22"/><line x1="15" y1="19" x2="15" y2="22"/><line x1="2" y1="9" x2="5" y2="9"/><line x1="2" y1="15" x2="5" y2="15"/><line x1="19" y1="9" x2="22" y2="9"/><line x1="19" y1="15" x2="22" y2="15"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3m-3.6-6.4-2.1 2.1M7.7 16.3l-2.1 2.1m0-12.8 2.1 2.1m8.6 8.6 2.1 2.1"/></svg>`
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderHighlights(container) {
  if (!container) return;
  const total = String(HIGHLIGHT_CARDS.length).padStart(2, '0');
  const cellsHtml = HIGHLIGHT_CARDS.map(
    (card, i) => `
      <div class="about-pillar-cell${i === 0 ? ' is-active' : ''}" data-pillar-index="${i}" tabindex="0" role="button" aria-pressed="${i === 0 ? 'true' : 'false'}">
        <span class="hc-index">${escapeHtml(card.index)}</span>
        <h4>${escapeHtml(card.title)}</h4>
        <p>${escapeHtml(card.description)}</p>
      </div>`
  ).join('');

  container.innerHTML = `
    <div class="about-pillars-bar">
      <span class="about-band-label">CORE PILLARS</span>
      <div class="about-pillars-controls">
        <span class="pillars-counter" id="pillarsCounter">01 / ${total}</span>
        <button type="button" class="pillar-arrow-btn" id="pillarPrevBtn" aria-label="Previous pillar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </button>
        <button type="button" class="pillar-arrow-btn" id="pillarNextBtn" aria-label="Next pillar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
    <div class="about-pillars-grid">${cellsHtml}</div>`;
}

function renderSkills(container) {
  if (!container) return;
  container.innerHTML = SKILL_CATEGORIES.map(
    (cat) => `
      <div class="skill-category reveal">
        <div class="skill-cat-head">
          <div class="skill-icon-box" aria-hidden="true">${SKILL_ICONS[cat.icon] || ''}</div>
          <span class="skill-index">${escapeHtml(cat.index)}</span>
        </div>
        <h3>${escapeHtml(cat.title)}</h3>
        <div class="skill-tags">
          ${cat.tags
            .map((tag) => {
              const iconSvg = TECH_ICONS[tag]
                ? `<span class="skill-tag-icon" aria-hidden="true">${TECH_ICONS[tag]}</span>`
                : '';
              return `<span class="skill-tag">${iconSvg}<span>${escapeHtml(tag)}</span></span>`;
            })
            .join('')}
        </div>
      </div>`
  ).join('');
}

function renderProjectLinks(project) {
  const links = [];
  if (project.liveUrl) {
    links.push(`
      <a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener" class="project-link primary">
        ${EXTERNAL_ICON}
        Live Demo
      </a>`);
  }
  if (project.githubUrl) {
    links.push(`
      <a href="${escapeHtml(project.githubUrl)}" target="_blank" rel="noopener" class="project-link">
        ${GITHUB_ICON}
        GitHub
      </a>`);
  }
  return links.join('');
}

function renderProjects(container) {
  if (!container) return;
  const total = String(FEATURED_PROJECTS.length).padStart(2, '0');

  const featuredHtml = FEATURED_PROJECTS.map((project, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const sideClass = idx % 2 === 0 ? 'poster-left' : 'poster-right';

    const shots = project.screenshots?.length
      ? project.screenshots
      : project.screenshot
        ? [project.screenshot]
        : [];

    let mediaHtml;
    if (shots.length > 1) {
      const slidesHtml = shots
        .map(
          (shot, sIdx) =>
            `<img class="poster-gallery-slide${sIdx === 0 ? ' is-active' : ''}" src="${escapeHtml(shot.src)}" alt="${escapeHtml(shot.alt)}" loading="${sIdx === 0 ? 'eager' : 'lazy'}">`
        )
        .join('');
      mediaHtml = `
        <div class="project-screenshot has-gallery" data-gallery="true">
          ${slidesHtml}
          <div class="poster-gallery-controls">
            <button type="button" class="pg-btn pg-prev" aria-label="Previous screenshot">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <span class="pg-count">01 / ${String(shots.length).padStart(2, '0')}</span>
            <button type="button" class="pg-btn pg-next" aria-label="Next screenshot">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          </div>
        </div>`;
    } else if (shots.length === 1) {
      mediaHtml = `<div class="project-screenshot">
           <img src="${escapeHtml(shots[0].src)}" alt="${escapeHtml(shots[0].alt)}" loading="lazy">
         </div>`;
    } else {
      mediaHtml = `<div class="project-poster-visual" aria-hidden="true">
           <div class="ppv-badge">${escapeHtml(project.type)}</div>
           <div class="ppv-title">${escapeHtml(project.title)}</div>
           <div class="ppv-stack">${escapeHtml(project.stack)}</div>
         </div>`;
    }

    return `
      <article class="project-poster-row ${sideClass} reveal" data-project-index="${num}">
        <div class="project-poster" role="button" tabindex="0" aria-expanded="false" aria-label="Toggle details for ${escapeHtml(project.title)}">
          ${mediaHtml}
          <div class="poster-meta-bar">
            <span class="poster-index">${num} / ${total}</span>
            <span class="project-type">${escapeHtml(project.type)}</span>
          </div>
          <h3>${escapeHtml(project.title)}</h3>
          <div class="poster-hint">
            <span>Details</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </div>
        </div>

        <div class="project-drawer">
          <div class="project-drawer-inner">
            <div class="drawer-kicker">Project ${num} · Overview</div>
            <div class="project-meta">
              <div class="project-date">${escapeHtml(project.date)}</div>
              <div class="project-stack">${escapeHtml(project.stack)}</div>
            </div>
            <p class="desc">${escapeHtml(project.description)}</p>
            <div class="project-links">
              ${renderProjectLinks(project)}
            </div>
          </div>
        </div>
      </article>`;
  }).join('');

  const miniHtml = MORE_PROJECTS.map(
    (mp) => `
      <div class="mini-project">
        <span class="mp-name">${escapeHtml(mp.name)}</span>
        <span class="mp-stack">${escapeHtml(mp.stack)}</span>
      </div>`
  ).join('');

  const moreBlockHtml = MORE_PROJECTS.length
    ? `<div class="more-projects-card reveal">
         <div class="more-label">More on GitHub</div>
         ${miniHtml}
         <div style="margin-top:12px;">
           <a href="https://github.com/MrHarsh-tech" target="_blank" rel="noopener" class="project-link">
             ${GITHUB_ICON}
             View All on GitHub
           </a>
         </div>
       </div>`
    : `<div class="projects-more-cta reveal">
         <a href="https://github.com/MrHarsh-tech" target="_blank" rel="noopener" class="project-link">
           ${GITHUB_ICON}
           View All on GitHub
         </a>
       </div>`;

  container.innerHTML = `
    ${featuredHtml}
    ${moreBlockHtml}`;
}

function renderExperience(container) {
  if (!container) return;
  container.innerHTML = EXPERIENCES.map((exp) => {
    const orgHtml = exp.orgLink
      ? `${escapeHtml(exp.org)} · <a href="${escapeHtml(exp.orgLink.url)}" target="_blank" rel="noopener">${escapeHtml(exp.orgLink.label)}</a>`
      : escapeHtml(exp.org);

    return `
      <div class="exp-card reveal">
        <div class="exp-top">
          <h3>${escapeHtml(exp.title)}</h3>
          <span class="exp-date">${escapeHtml(exp.date)}</span>
        </div>
        <span class="exp-org">${orgHtml}</span>
        <p>${exp.descriptionHtml}</p>
      </div>`;
  }).join('');
}

function renderCertifications(container) {
  if (!container) return;
  container.innerHTML = CERTIFICATIONS.map((cert) => {
    const issuerParts = [];
    if (cert.issuerText) issuerParts.push(escapeHtml(cert.issuerText));
    if (cert.issuerPrefix) issuerParts.push(escapeHtml(cert.issuerPrefix));
    if (cert.issuerLink) {
      issuerParts.push(
        `<a href="${escapeHtml(cert.issuerLink.url)}" target="_blank" rel="noopener">${escapeHtml(cert.issuerLink.label)}</a>`
      );
    }

    const linkHtml = cert.url
      ? `<a class="cert-link" href="${escapeHtml(cert.url)}" target="_blank" rel="noopener">View certificate →</a>`
      : '';

    return `
      <div class="cert-card reveal">
        <div class="cert-info">
          <div class="cert-name">${escapeHtml(cert.name)}</div>
          <div class="cert-issuer">${issuerParts.join('')}</div>
        </div>
        <div class="cert-right">
          <span class="cert-date">${escapeHtml(cert.date)}</span>
          ${linkHtml}
        </div>
      </div>`;
  }).join('');
}

function renderEducation(container) {
  if (!container) return;
  container.innerHTML = EDUCATION.map(
    (edu) => `
      <div class="edu-card reveal">
        <div class="edu-top">
          <span class="school">${escapeHtml(edu.school)}</span>
          <span class="location">${escapeHtml(edu.location)}</span>
        </div>
        <div class="edu-bottom">
          <span class="degree">${escapeHtml(edu.degree)}</span>
          <span class="edu-when">${escapeHtml(edu.when)}</span>
        </div>
      </div>`
  ).join('');
}

/**
 * Renders all data-driven sections into their DOM mount containers.
 */
export function renderPortfolio() {
  renderHighlights(document.getElementById('aboutHighlights'));
  renderSkills(document.getElementById('skillsGrid'));
  renderProjects(document.getElementById('projectsList'));
  renderExperience(document.getElementById('experienceList'));
  renderCertifications(document.getElementById('certsGrid'));
  renderEducation(document.getElementById('eduTimeline'));
}
