import { PROFILE } from '../data/profile.js?v=20261221l';
import { buildAllBibtex, buildLlmsMarkdown } from './formatters.js?v=20261221l';
import { renderDiagramSVG } from './diagrams.js?v=20261221l';
import { initFX } from './fx.js?v=20261221l';
import {
  reducedMotion,
  initLoop,
  setFigureProgress,
  toast,
  revealOnEnter,
  initTimelines,
} from './motion.js?v=20261221l';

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


  // ── 3. Philosophy, identity, gaps ──────────────────────────────────────────
  document.getElementById('philosophy-list').innerHTML = PROFILE.philosophy
    .map((item) => `<li class="philo-item story-line"><span class="line-inner">${escapeHtml(item.title)}</span></li>`)
    .join('');

  document.getElementById('identity').innerHTML = PROFILE.identity
    .map((row) => `<div class="identity-row"><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.text)}</dd></div>`)
    .join('');

  document.getElementById('gap-list').innerHTML = PROFILE.gaps
    .map(
      (gap) => `
      <article class="gap reveal-gap">
        <h3 class="gap-pair">
          <span>${escapeHtml(gap.from)}</span>
          <span class="gap-line" aria-hidden="true"><i></i><i></i></span>
          <span class="visually-hidden"> and </span>
          <span>${escapeHtml(gap.to)}</span>
        </h3>
        <p class="gap-text">${escapeHtml(gap.text)}</p>
        <p class="gap-linked">${escapeHtml(gap.linked)}</p>
        <a href="#prog-${escapeHtml(gap.program)}" class="gap-program" data-jump="prog-${escapeHtml(gap.program)}">Addressed in ${escapeHtml(
          PROFILE.programs.find((pg) => pg.id === gap.program).name
        )} →</a>
      </article>`
    )
    .join('');

  // ── 4. Research: Measure → Adapt → Recover ─────────────────────────────────
  const allProjects = [...PROFILE.researchPillars, ...PROFILE.recoverProjects];
  const projectById = new Map(allProjects.map((p) => [p.id, p]));
  const programs = PROFILE.programs;

  const projectHtml = (pr) => {
    const specs = pr.specs
      ? `<dl class="module-specs">${Object.entries(pr.specs)
          .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
          .join('')}</dl>`
      : '';
    const fig = pr.mediaSrc
      ? `<img src="${escapeHtml(pr.mediaSrc)}" alt="${escapeHtml(pr.mediaAlt || pr.title)}" class="module-media project-img" loading="lazy" width="1200" height="760" />`
      : renderDiagramSVG(pr.diagram);
    const firstSentence = String(pr.summary).split(/(?<=\.)\s/)[0];
    const rest = String(pr.summary).slice(firstSentence.length).trim();
    return `
      <div class="project" id="${escapeHtml(pr.id)}">
        <div class="project-fig${pr.mediaSrc ? ' has-img' : ''}">${fig}${pr.mediaSrc ? '<span class="project-fig-note">Illustration</span>' : ''}</div>
        <div class="project-body">
          <h4 class="project-title">${escapeHtml(pr.title)}</h4>
          <p class="project-summary">${escapeHtml(firstSentence)}</p>
          <details class="step-details">
            <summary>Details</summary>
            <p class="module-inst">${escapeHtml(pr.institution)} · ${escapeHtml(
      String(pr.period).replace('PRESENT', 'present')
    )}</p>
            ${rest ? `<p class="module-summary">${escapeHtml(rest)}</p>` : ''}
            ${pr.contributions ? `<p class="module-contrib"><strong>My role:</strong> ${escapeHtml(pr.contributions)}</p>` : ''}
            ${specs}
          </details>
        </div>
      </div>`;
  };

  const box = (i, x) => `
    <g class="loop-node" data-i="${i}" role="button" tabindex="0" aria-label="${escapeHtml(programs[i].name)}">
      <rect x="${x}" y="22" width="220" height="78" rx="16"/>
      <text x="${x + 110}" y="56" text-anchor="middle" class="loop-name">${escapeHtml(programs[i].name)}</text>
      <text x="${x + 110}" y="79" text-anchor="middle" class="loop-verb">${escapeHtml(programs[i].verb)}</text>
    </g>`;
  const arrowLabel = (x, y, text) => `
    <g class="loop-label"><rect x="${x - 54}" y="${y - 13}" width="108" height="26" rx="13"/>
    <text x="${x}" y="${y + 4.5}" text-anchor="middle">${escapeHtml(text)}</text></g>`;

  document.getElementById('research-loop').innerHTML = `
    <div class="loop-stage">
      <svg class="loop-svg" viewBox="0 0 920 200" aria-hidden="true">
        <g class="loop-arrow" data-i="0">
          <path class="track" d="M 232 61 L 348 61"/>
          <path class="draw" pathLength="1" d="M 232 61 L 348 61"/>
          <path class="head" d="M 341 55 L 349 61 L 341 67"/>
          ${arrowLabel(290, 61, programs[0].arrow)}
        </g>
        <g class="loop-arrow" data-i="1">
          <path class="track" d="M 572 61 L 688 61"/>
          <path class="draw" pathLength="1" d="M 572 61 L 688 61"/>
          <path class="head" d="M 681 55 L 689 61 L 681 67"/>
          ${arrowLabel(630, 61, programs[1].arrow)}
        </g>
        <g class="loop-arrow" data-i="2">
          <path class="track" d="M 800 100 L 800 160 Q 800 172 788 172 L 132 172 Q 120 172 120 160 L 120 106"/>
          <path class="draw" pathLength="1" d="M 800 100 L 800 160 Q 800 172 788 172 L 132 172 Q 120 172 120 160 L 120 106"/>
          <path class="head" d="M 114 113 L 120 105 L 126 113"/>
          ${arrowLabel(460, 172, programs[2].arrow)}
        </g>
        ${box(0, 10)}${box(1, 350)}${box(2, 690)}
      </svg>
      <div class="loop-pills" role="group" aria-label="Research programs">
        ${programs
          .map(
            (pg, i) =>
              `<button type="button" class="loop-pill" data-i="${i}">${escapeHtml(pg.name)}</button>${
                i < programs.length - 1 ? '<span class="loop-sep" aria-hidden="true">→</span>' : ''
              }`
          )
          .join('')}
      </div>
    </div>
    <div class="loop-steps">
      ${programs
        .map(
          (pg, i) => `
        <article class="program-step${i === 0 ? ' is-active' : ''}" id="prog-${pg.id}" data-i="${i}">
          <p class="program-verb">${escapeHtml(pg.verb)}</p>
          <h3 class="program-name">${escapeHtml(pg.name)}</h3>
          <p class="program-line">${escapeHtml(pg.line)}</p>
          <p class="program-topics">${pg.topics.map(escapeHtml).join(' · ')}</p>
          <div class="projects">${pg.projects
            .map((id) => projectById.get(id))
            .filter(Boolean)
            .map(projectHtml)
            .join('')}</div>
        </article>`
        )
        .join('')}
    </div>`;
  document.querySelectorAll('#research-loop .project-fig').forEach((f) => setFigureProgress(f, 1));
  const updateStory = initLoop(document.getElementById('research-loop'));

  // ── 4b. Journey & Vision ────────────────────────────────────────────────────
  document.getElementById('journey-list').innerHTML = PROFILE.journey
    .map(
      (j) => `
      <li class="journey-row">
        <span class="journey-years">${escapeHtml(j.years)}</span>
        <h3 class="journey-place">${escapeHtml(j.place)}</h3>
        <p class="journey-field">${escapeHtml(j.field)}</p>
        <p class="journey-added">${escapeHtml(j.added)}</p>
      </li>`
    )
    .join('');

  document.getElementById('vision-statement').textContent = PROFILE.vision.statement;
  document.getElementById('vision-list').innerHTML = PROFILE.vision.items
    .map(
      (v) => `
      <article class="vision-item">
        <h3>${escapeHtml(v.title)}</h3>
        <p>${escapeHtml(v.text)}</p>
      </article>`
    )
    .join('');

  // ── 5. Publications: forgiving search, gliding filter, collapse, cite ──────
  const filterTabs = document.getElementById('pub-filter-tabs');
  const pubList = document.getElementById('pub-list');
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
      else if (pub.pmcid)
        links.push(
          `<a href="https://pmc.ncbi.nlm.nih.gov/articles/${encodeURIComponent(pub.pmcid)}/" target="_blank" rel="noopener noreferrer" class="pub-link">PMC</a>`
        );
      if (pub.patentUrl)
        links.push(
          `<a href="${escapeHtml(pub.patentUrl)}" target="_blank" rel="noopener noreferrer" class="pub-link">${escapeHtml(
            pub.patentLinkLabel || 'Patent'
          )}</a>`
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
            </div>
          </div>
        </article>`;
    })
    .join('');

  function applyPubFilter() {
    pubList.querySelectorAll('.pub-row').forEach((row) => {
      const show = currentPubFilter === 'all' || row.dataset.type === currentPubFilter;
      row.classList.toggle('is-filtered', !show);
      row.toggleAttribute('inert', !show);
    });
  }

  filterTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    currentPubFilter = btn.dataset.filter;
    filterTabs.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    moveFilterIndicator();
    applyPubFilter();
  });

  moveFilterIndicator();
  window.addEventListener('resize', moveFilterIndicator);
  applyPubFilter();

  // ── 6. Research Support / Grants ───────────────────────────────────────────
  document.getElementById('grant-grid').innerHTML = PROFILE.grants
    .map((grant) => {
      const isPi = grant.role === 'Principal Investigator';
      return `
        <article class="grant-row">
          <p class="grant-years">${escapeHtml(grant.period)}</p>
          <div>
            <h3 class="grant-title">${escapeHtml(grant.title)}</h3>
            <p class="grant-agency">${escapeHtml(grant.agency)}</p>
            <p class="grant-role${isPi ? ' is-pi' : ''}">${isPi ? 'Principal Investigator' : 'Co-Investigator'}</p>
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
  const updateCvTimeline = initTimelines([...document.querySelectorAll('#cv .cv-group')]);
  const updateJourney = initTimelines([document.getElementById('journey-list')], '.journey-row');
  const updateTimelines = () => {
    updateCvTimeline();
    updateJourney();
  };
  const updateFX = initFX();
  revealOnEnter('.story-line', { stagger: 70, rootMargin: '0px 0px 20% 0px' });

  // Email: tap to reveal the address with a Copy button; tap elsewhere to close
  const emailWidgets = [...document.querySelectorAll('.email-reveal')];
  function closeEmail(w) {
    w.classList.remove('is-open');
    w.querySelector('.email-label').setAttribute('aria-expanded', 'false');
    w.querySelector('.email-panel').setAttribute('inert', '');
  }
  emailWidgets.forEach((w) => {
    const label = w.querySelector('.email-label');
    const panel = w.querySelector('.email-panel');
    const copy = w.querySelector('.email-copy');
    label.addEventListener('click', () => {
      emailWidgets.forEach((o) => o !== w && closeEmail(o));
      w.classList.add('is-open');
      label.setAttribute('aria-expanded', 'true');
      panel.removeAttribute('inert');
      copy.focus({ preventScroll: true });
    });
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(w.dataset.email);
        copy.textContent = 'Copied';
        copy.classList.add('is-copied');
        toast('Email address copied');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(w.querySelector('.email-address'));
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        copy.textContent = 'Press Ctrl+C';
      }
      setTimeout(() => {
        copy.textContent = 'Copy';
        copy.classList.remove('is-copied');
      }, 1800);
    });
  });
  document.addEventListener('click', (e) => {
    emailWidgets.forEach((w) => {
      if (w.classList.contains('is-open') && !w.contains(e.target)) closeEmail(w);
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    emailWidgets.forEach((w) => {
      if (w.classList.contains('is-open')) {
        closeEmail(w);
        w.querySelector('.email-label').focus();
      }
    });
  });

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
  const sectionIds = ['about', 'gaps', 'research', 'journey', 'vision', 'publications', 'support', 'cv', 'contact'];
  const navAlias = { gaps: 'about', contact: 'cv' };

  function onScroll() {
    if (currentMode !== 'human') return;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    progressBar.style.width = `${pct}%`;

    const vh = window.innerHeight;
    updateStory();
    updateTimelines();
    updateFX();

    let active = 'about';
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= vh * 0.42) active = id;
    }
    navLinks.querySelectorAll('a').forEach((a) => {
      a.classList.toggle('active', a.dataset.jump === (navAlias[active] || active));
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
    document.body.classList.toggle('is-machine-mode', isMachine);

    if (isMachine) renderMachine();
    else window.dispatchEvent(new Event('resize'));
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
  /* contact canvas removed in v5.2 */
}

boot();
