import { PROFILE } from '../data/profile.js?v=20261221d';
import { buildAllBibtex, buildLlmsMarkdown } from './formatters.js?v=20261221d';
import { renderDiagramSVG } from './diagrams.js?v=20261221d';
import { initTactileMatrix } from './matrix.js?v=20261221d';
import {
  reducedMotion,
  initResearchStory,
  odometer,
  revealOnEnter,
  initTimelines,
  toast,
  makeMatcher,
} from './motion.js?v=20261221d';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatAuthorsHtml(authors) {
  return authors
    .split(', ')
    .map((part) => {
      const safe = escapeHtml(part);
      return /^Bae\s+S/i.test(part.trim()) ? `<strong>${safe}</strong>` : safe;
    })
    .join(', ');
}

function boot() {
  document.documentElement.classList.add('js');
  const header = document.getElementById('site-header');
  const navLinks = document.getElementById('nav-links');
  const progressBar = document.getElementById('scroll-progress');
  const humanView = document.getElementById('human-view');
  const machineView = document.getElementById('machine-view');

  let currentMode = 'human';
  let currentPubFilter = 'all';
  let currentMachineFormat = 'markdown';

  const machineMarkdown = buildLlmsMarkdown(PROFILE);
  const machineBibtex = buildAllBibtex(PROFILE);
  const machineJson = JSON.stringify(PROFILE, null, 2);

  // ── 1. Populate Hero & Spec Strip ──────────────────────────────────────────
  const pubCounts = {
    all: PROFILE.publications.length,
    journal: PROFILE.publications.filter((p) => p.type === 'journal').length,
    conference: PROFILE.publications.filter((p) => p.type === 'conference').length,
    patent: PROFILE.publications.filter((p) => p.type === 'patent').length,
  };

  document.getElementById('hero-meta-left').textContent = `${PROFILE.role} · ${PROFILE.affiliation} · Chicago`;
  document.getElementById('hero-title').innerHTML = `${escapeHtml(
    PROFILE.heroHeadline.line1
  )} <br />${escapeHtml(PROFILE.heroHeadline.line2Prefix)}<span class="hero-title-accent">${escapeHtml(
    PROFILE.heroHeadline.line2Accent
  )}</span>${escapeHtml(PROFILE.heroHeadline.line2Suffix)}`;
  document.getElementById('hero-subtitle').textContent = PROFILE.heroSubtitle;
  odometer(
    document.getElementById('spec-pub-count'),
    `${pubCounts.journal + pubCounts.conference} Papers · ${pubCounts.patent} Patents`
  );

  // ── 3. Research Profile, Scroll Philosophy & Technical Methods ─────────────
  document.getElementById('story-lines').innerHTML = PROFILE.philosophyLines
    .map(
      (line) => `
      <p class="story-line"><span class="line-inner">${escapeHtml(line.text)}${
        line.accent ? `<span class="story-line-accent">${escapeHtml(line.accent)}</span>` : ''
      }${escapeHtml(line.suffix || '')}</span></p>`
    )
    .join('');

  document.getElementById('bio-columns').innerHTML = PROFILE.bioParagraphs
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');

  document.getElementById('methods-grid').innerHTML = PROFILE.methods
    .map(
      (group) => `
      <div class="method-box">
        <h3 class="method-title">${escapeHtml(group.category)}</h3>
        <ul class="method-list">
          ${group.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
        </ul>
      </div>`
    )
    .join('');

  // ── 4. Research: sticky self-drawing diagram + scrolling text ─────────────
  const pillars = PROFILE.researchPillars;
  const mediaFor = (pillar) =>
    pillar.mediaSrc
      ? /\.(mp4|webm)$/i.test(pillar.mediaSrc)
        ? `<video src="${escapeHtml(pillar.mediaSrc)}" class="module-media" autoplay loop muted playsinline></video>`
        : `<img src="${escapeHtml(pillar.mediaSrc)}" alt="${escapeHtml(pillar.title)}" class="module-media" />`
      : renderDiagramSVG(pillar.diagram);

  document.getElementById('research-stack').innerHTML = `
    <div class="story" id="research-story">
      <div class="story-stage">
        <div class="stage-frame">
          <div class="stage-top">
            <span class="stage-label">${escapeHtml(pillars[0].shortLabel)}</span>
            <span class="stage-note">Schematic</span>
          </div>
          <div class="stage-figs">
            ${pillars
              .map((p, i) => `<div class="stage-fig${i === 0 ? ' is-active' : ''}" data-i="${i}">${mediaFor(p)}</div>`)
              .join('')}
          </div>
          <div class="stage-names" role="group" aria-label="Research topics">
            <span class="stage-indicator" aria-hidden="true"></span>
            ${pillars
              .map(
                (p, i) =>
                  `<button type="button" class="stage-name${i === 0 ? ' is-active' : ''}">${escapeHtml(p.shortLabel)}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>
      <div class="story-steps">
        ${pillars
          .map((pillar, i) => {
            const specsHtml = Object.entries(pillar.specs)
              .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
              .join('');
            return `
            <article id="${escapeHtml(pillar.id)}" class="research-step${i === 0 ? ' is-active' : ''}"
                     data-short="${escapeHtml(pillar.shortLabel)}">
              <div class="module-inst">${escapeHtml(pillar.institution)} · ${escapeHtml(
              pillar.period.replace('PRESENT', 'present')
            )}</div>
              <h3 class="module-title">${escapeHtml(pillar.title)}</h3>
              <p class="module-summary">${escapeHtml(pillar.summary)}</p>
              <p class="module-contrib"><strong>Contributions:</strong> ${escapeHtml(pillar.contributions)}</p>
              <dl class="module-specs">${specsHtml}</dl>
            </article>`;
          })
          .join('')}
      </div>
    </div>`;
  const updateStory = initResearchStory(document.getElementById('research-story'));

  // ── 5. Publications: forgiving search, gliding filter, collapse, cite ──────
  const filterTabs = document.getElementById('pub-filter-tabs');
  const pubList = document.getElementById('pub-list');
  const pubSearch = document.getElementById('pub-search');
  const pubStatus = document.getElementById('pub-status');
  const filterDefs = [
    { key: 'all', label: `All (${pubCounts.all})` },
    { key: 'journal', label: `Journal (${pubCounts.journal})` },
    { key: 'conference', label: `Conference (${pubCounts.conference})` },
    { key: 'patent', label: `Patent (${pubCounts.patent})` },
  ];

  filterTabs.innerHTML =
    `<span class="filter-indicator" aria-hidden="true"></span>` +
    filterDefs
      .map(
        (t) =>
          `<button type="button" class="filter-btn" aria-pressed="${t.key === 'all'}" data-filter="${t.key}">${t.label}</button>`
      )
      .join('');

  function moveFilterIndicator() {
    const btn = filterTabs.querySelector('[aria-pressed="true"]');
    const ind = filterTabs.querySelector('.filter-indicator');
    if (!btn || !ind) return;
    ind.style.width = `${btn.offsetWidth}px`;
    ind.style.height = `${btn.offsetHeight}px`;
    ind.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
  }

  const checkSvg = `<svg class="copy-check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path pathLength="1" d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  pubList.innerHTML = PROFILE.publications
    .map((pub) => {
      const id = escapeHtml(pub.id);
      const links = [];
      if (pub.authorshipBadge) links.push(`<span class="pub-badge">${escapeHtml(pub.authorshipBadge)}</span>`);
      if (pub.doi)
        links.push(
          `<a href="https://doi.org/${encodeURIComponent(pub.doi)}" target="_blank" rel="noopener noreferrer" class="pub-link">DOI</a>`
        );
      if (pub.pmid)
        links.push(
          `<a href="https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(pub.pmid)}/" target="_blank" rel="noopener noreferrer" class="pub-link">PubMed</a>`
        );
      if (pub.pmcid)
        links.push(
          `<a href="https://pmc.ncbi.nlm.nih.gov/articles/${encodeURIComponent(pub.pmcid)}/" target="_blank" rel="noopener noreferrer" class="pub-link">PMC</a>`
        );
      links.push(
        `<a href="${escapeHtml(pub.scholarUrl)}" target="_blank" rel="noopener noreferrer" class="pub-link">Scholar</a>`
      );
      links.push(
        `<button type="button" class="pub-link pub-cite-toggle" aria-expanded="false" aria-controls="cite-${id}">Cite</button>`
      );
      return `
        <article class="pub-row" data-type="${escapeHtml(pub.type)}" data-id="${id}">
          <div class="pub-row-inner">
            <div class="pub-year-col">
              <span class="pub-year">${escapeHtml(pub.year)}</span>
              <span class="pub-type-tag">${escapeHtml(pub.type)}</span>
            </div>
            <div>
              <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
              <p class="pub-authors">${formatAuthorsHtml(pub.authors)}</p>
              <p class="pub-venue"><em>${escapeHtml(pub.venue)}</em>${pub.details ? ` · ${escapeHtml(pub.details)}` : ''}</p>
              <div class="pub-actions">${links.join('')}</div>
              <div class="pub-cite" id="cite-${id}" inert>
                <div class="pub-cite-inner">
                  <pre class="pub-bib">${escapeHtml(pub.bibtex)}</pre>
                  <button type="button" class="pub-copy" data-copy-bib="${id}">${checkSvg}<span>Copy BibTeX</span></button>
                </div>
              </div>
            </div>
          </div>
        </article>`;
    })
    .join('');

  const matchers = new Map(
    PROFILE.publications.map((p) => [
      p.id,
      makeMatcher([p.title, p.authors, p.venue, p.details, p.year, p.type, p.authorshipBadge].join(' ')),
    ])
  );
  let currentPubQuery = '';

  function applyPubFilter() {
    let shown = 0;
    pubList.querySelectorAll('.pub-row').forEach((row) => {
      const typeOk = currentPubFilter === 'all' || row.dataset.type === currentPubFilter;
      const textOk = !currentPubQuery.trim() || matchers.get(row.dataset.id)(currentPubQuery);
      const show = typeOk && textOk;
      row.classList.toggle('is-filtered', !show);
      row.toggleAttribute('inert', !show);
      if (show) shown += 1;
    });
    const total = PROFILE.publications.length;
    pubStatus.textContent =
      shown === 0
        ? 'No matches. Try a shorter word or choose All.'
        : shown === total
        ? ''
        : `Showing ${shown} of ${total}`;
  }

  filterTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    currentPubFilter = btn.dataset.filter;
    filterTabs.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    moveFilterIndicator();
    applyPubFilter();
  });

  pubSearch.addEventListener('input', () => {
    currentPubQuery = pubSearch.value;
    applyPubFilter();
  });

  pubList.addEventListener('click', async (e) => {
    const toggle = e.target.closest('.pub-cite-toggle');
    if (toggle) {
      const panel = document.getElementById(toggle.getAttribute('aria-controls'));
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      panel.classList.toggle('is-open', open);
      panel.toggleAttribute('inert', !open);
      return;
    }
    const btn = e.target.closest('[data-copy-bib]');
    if (!btn) return;
    const pub = PROFILE.publications.find((p) => p.id === btn.dataset.copyBib);
    if (!pub) return;
    const text = btn.querySelector('span');
    try {
      await navigator.clipboard.writeText(pub.bibtex);
      btn.classList.remove('is-copied');
      void btn.offsetWidth;
      btn.classList.add('is-copied');
      text.textContent = 'Copied';
      toast('BibTeX copied');
      setTimeout(() => {
        btn.classList.remove('is-copied');
        text.textContent = 'Copy BibTeX';
      }, 1800);
    } catch {
      text.textContent = 'Select the text above to copy';
    }
  });

  moveFilterIndicator();
  window.addEventListener('resize', moveFilterIndicator);
  applyPubFilter();

  // ── 6. Research Support / Grants ───────────────────────────────────────────
  document.getElementById('grant-grid').innerHTML = PROFILE.grants
    .map((grant) => {
      const isPi = grant.role === 'Principal Investigator';
      return `
        <article class="grant-card ${isPi ? 'is-pi' : ''}">
          <div>
            <div class="grant-top">
              <span class="grant-period">${escapeHtml(grant.period)} · ${escapeHtml(grant.status)}</span>
              <span class="grant-role-pill ${isPi ? 'is-pi' : ''}">${
        isPi ? 'Principal Investigator' : 'Co-Investigator'
      }</span>
            </div>
            <h3 class="grant-title">${escapeHtml(grant.title)}</h3>
            <p class="grant-agency">${escapeHtml(grant.agency)}${
        grant.program ? ` · ${escapeHtml(grant.program)}` : ''
      }</p>
            <p class="grant-summary">${escapeHtml(grant.summary)}</p>
          </div>
          <div class="grant-meta">
            <span>PI: ${escapeHtml(grant.pi)}</span>
            <span>${escapeHtml(grant.grantId || grant.host || '')}</span>
          </div>
        </article>`;
    })
    .join('');

  // ── 7. CV Timeline ─────────────────────────────────────────────────────────
  document.getElementById('cv-appointments').innerHTML = PROFILE.appointments
    .map(
      (item) => `
      <div class="cv-row">
        <div class="cv-when">${escapeHtml(item.period)}</div>
        <div class="cv-what">${escapeHtml(item.role)}</div>
        <div class="cv-where">${escapeHtml(item.institution)} · ${escapeHtml(
        item.department
      )} (${escapeHtml(item.location)})</div>
      </div>`
    )
    .join('');

  document.getElementById('cv-education').innerHTML = PROFILE.education
    .map(
      (item) => `
      <div class="cv-row">
        <div class="cv-when">${escapeHtml(item.year)}</div>
        <div class="cv-what">${escapeHtml(item.degree)}</div>
        <div class="cv-where">${escapeHtml(item.institution)}, ${escapeHtml(item.location)}</div>
      </div>`
    )
    .join('');

  document.getElementById('cv-honors').innerHTML = PROFILE.honors
    .map(
      (item) => `
      <div class="cv-row">
        <div class="cv-when">${escapeHtml(item.period)}</div>
        <div class="cv-what">${escapeHtml(item.title)}</div>
        <div class="cv-where">${escapeHtml(item.organization)}${
        item.note ? ` · ${escapeHtml(item.note)}` : ''
      }</div>
      </div>`
    )
    .join('');

  // ── 7b. Timelines, reveals, phone action bar ───────────────────────────────
  const updateTimelines = initTimelines([...document.querySelectorAll('#cv .cv-group')]);
  revealOnEnter('.story-line', { stagger: 110 });

  const actionBar = document.getElementById('action-bar');
  const heroEl = document.getElementById('top');
  const contactEl = document.getElementById('contact');
  function updateActionBar(vh) {
    const show = heroEl.getBoundingClientRect().bottom < 0 && contactEl.getBoundingClientRect().top > vh * 0.9;
    actionBar.classList.toggle('is-shown', show);
    actionBar.toggleAttribute('inert', !show);
  }

  // ── 8. Smooth Section Jump & Highlight ─────────────────────────────────────
  function jumpToTarget(targetId, { push = true, smooth = true } = {}) {
    const el = document.getElementById(targetId);
    if (!el) return;
    if (push && window.location.hash !== `#${targetId}`) {
      history.pushState(null, '', `#${targetId}`);
    }
    const y = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(0, y), behavior: smooth && !reducedMotion ? 'smooth' : 'instant' });
    if (targetId.startsWith('res-')) {
      el.classList.add('is-highlighted');
      setTimeout(() => el.classList.remove('is-highlighted'), 1500);
    }
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-jump]');
    if (!trigger) return;
    e.preventDefault();
    closeMenu();
    jumpToTarget(trigger.dataset.jump);
  });

  // Back/forward and shared links land on the right section
  window.addEventListener('popstate', () => {
    const id = window.location.hash.slice(1);
    if (id && id !== 'machine') jumpToTarget(id, { push: false, smooth: false });
    else if (!id) window.scrollTo({ top: 0, behavior: 'instant' });
  });

  // Mobile menu
  const navToggle = document.getElementById('nav-toggle');
  const navToggleText = navToggle.querySelector('.nav-toggle-text');
  function closeMenu() {
    navLinks.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.classList.remove('is-open');
    navToggleText.textContent = 'Menu';
  }
  navToggle.addEventListener('click', () => {
    const open = !navLinks.classList.contains('is-open');
    navLinks.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.classList.toggle('is-open', open);
    navToggleText.textContent = open ? 'Close' : 'Menu';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('is-open')) {
      closeMenu();
      navToggle.focus();
    }
  });

  // ── 9. Scroll Choreography (Progress + Story Lines + Module Reveal + Spy) ──
  const sectionIds = ['about', 'research', 'publications', 'support', 'cv', 'contact'];

  function onScroll() {
    if (currentMode !== 'human') return;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    progressBar.style.width = `${pct}%`;

    const vh = window.innerHeight;
    updateStory();
    updateTimelines();
    updateActionBar(vh);

    let active = 'about';
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= vh * 0.42) active = id;
    }
    navLinks.querySelectorAll('a').forEach((a) => {
      a.classList.toggle('active', a.dataset.jump === active);
    });
  }

  let scrollQueued = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(() => {
        scrollQueued = false;
        onScroll();
      });
    },
    { passive: true }
  );
  window.addEventListener('resize', onScroll);
  onScroll();

  // ── 10. Machine Mode & Switching ───────────────────────────────────────────
  const machineOutput = document.getElementById('machine-output');
  const machineTabs = document.querySelectorAll('[data-machine-fmt]');
  const machineCopyBtn = document.getElementById('machine-copy-all');

  function getMachineText() {
    if (currentMachineFormat === 'bibtex') return machineBibtex;
    if (currentMachineFormat === 'json') return machineJson;
    return machineMarkdown;
  }

  function renderMachine() {
    machineOutput.textContent = getMachineText();
    machineTabs.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.machineFmt === currentMachineFormat);
    });
  }

  function setMode(nextMode) {
    currentMode = nextMode;
    const isMachine = nextMode === 'machine';
    humanView.classList.toggle('hidden', isMachine);
    machineView.classList.toggle('hidden', !isMachine);
    header.classList.toggle('is-machine', isMachine);
    navLinks.classList.toggle('is-hidden', isMachine);
    progressBar.classList.toggle('hidden', isMachine);
    actionBar.classList.toggle('hidden', isMachine);

    if (isMachine) renderMachine();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!isMachine) onScroll();
  }

  document.getElementById('machine-back-btn').addEventListener('click', () => setMode('human'));
  document.getElementById('footer-switch-machine').addEventListener('click', () => setMode('machine'));
  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    if (currentMode === 'machine') setMode('human');
    else {
      if (window.location.hash) history.pushState(null, '', window.location.pathname);
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  });

  machineTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentMachineFormat = btn.dataset.machineFmt;
      renderMachine();
    });
  });

  machineCopyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(getMachineText());
      machineCopyBtn.textContent = 'COPIED ✓';
      setTimeout(() => {
        machineCopyBtn.textContent = 'COPY ALL';
      }, 1500);
    } catch {
      machineCopyBtn.textContent = 'SELECT & COPY';
    }
  });

  // Support direct link ?mode=machine or #machine
  if (
    new URLSearchParams(window.location.search).get('mode') === 'machine' ||
    window.location.hash === '#machine'
  ) {
    setMode('machine');
  }

  // Open a shared section link (e.g. /#publications) after content renders
  const initialId = window.location.hash.slice(1);
  if (initialId && initialId !== 'machine') {
    requestAnimationFrame(() => jumpToTarget(initialId, { push: false, smooth: false }));
  }

  // ── 11. Opal-Inspired Tactile Outro Matrix ─────────────────────────────────
  initTactileMatrix(
    document.getElementById('tactile-canvas'),
    null
  );
}

boot();
