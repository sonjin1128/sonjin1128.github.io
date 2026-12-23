import { PROFILE } from '../data/profile.js?v=20261223c';
import { buildAllBibtex, buildLlmsMarkdown } from './formatters.js?v=20261223c';
import { FIG_INFO } from './figures-info.js?v=20261223c';
import { initFX } from './fx.js?v=20261223c';
import {
  reducedMotion,
  initLoop,
  toast,
  initTimelines,
} from './motion.js?v=20261223c';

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

/** Empty frame for a moving figure; fx.js fills it once the drawings load */
const sceneSvg = (scene, w, h, label, cls = 'paper-fig') =>
  `<svg class="${cls}" data-scene="${scene}" viewBox="0 0 ${w} ${h}" ${
    label ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"'
  }></svg>`;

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
    .map((item) => `<li class="philo-item"><span>${escapeHtml(item.title)}</span></li>`)
    .join('');

  document.getElementById('identity').innerHTML = PROFILE.identity
    .map((row) => `<div class="identity-row"><dt>${escapeHtml(row.label)}</dt><dd>${escapeHtml(row.text)}</dd></div>`)
    .join('');

  // Gaps: type only. Each letter is on its own so scripts/fx.js can move and scale it
  const letters = (word, cls) =>
    `<span class="${cls}" aria-hidden="true">${[...word]
      .map((c) => (c === ' ' ? '<b class="gap-space"></b>' : `<b>${escapeHtml(c)}</b>`))
      .join('')}</span>`;
  document.getElementById('gaps-lead').textContent = PROFILE.gapsLead;
  document.getElementById('gap-list').innerHTML = `${PROFILE.gaps
    .map(
      (gap) => `
      <article class="gap" data-effect="${escapeHtml(gap.effect)}">
        <h3 class="gap-words" aria-label="${escapeHtml(gap.from)}, ${escapeHtml(gap.to)}"><span class="gap-from" aria-hidden="true">${escapeHtml(gap.from)}</span><span class="gap-place">${letters(gap.to, 'gap-to')}</span></h3>
        <p class="gap-text">${escapeHtml(gap.text)}</p>
      </article>`
    )
    .join('')}`;

  // ── 4. Research: Measure / Build / Test ─────────────────────────────────
  const allProjects = [...PROFILE.researchPillars, ...PROFILE.recoverProjects];
  const projectById = new Map(allProjects.map((p) => [p.id, p]));
  const programs = PROFILE.programs;

  const projectHtml = (pr) => {
    const specs = pr.specs
      ? `<dl class="module-specs">${Object.entries(pr.specs)
          .map(([k, v]) => `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`)
          .join('')}</dl>`
      : '';
    // A real photo or video (mediaSrc in data/profile.js) takes the place of the drawings
    const media = pr.mediaSrc
      ? `<figure class="paper-figure">${
          /\.(mp4|webm)$/i.test(pr.mediaSrc)
            ? `<video src="${escapeHtml(pr.mediaSrc)}" controls muted loop playsinline preload="metadata"></video>`
            : `<img src="${escapeHtml(pr.mediaSrc)}" alt="${escapeHtml(pr.mediaCaption || pr.title)}" loading="lazy" />`
        }${pr.mediaCaption ? `<figcaption>${escapeHtml(pr.mediaCaption)}</figcaption>` : ''}</figure>`
      : '';
    const figs = media ? [] : FIG_INFO[pr.id] || [];
    const figHtml = media || figs
      .map(
        (fig) => `<div class="fig-track is-pinned" style="--pin:${fig.pin}vh">
          <figure class="paper-figure">${sceneSvg(fig.scene, ...fig.box, fig.label)}<figcaption>${escapeHtml(fig.caption)}
            <span class="fig-meta">${fig.refs
              .map(([name, url]) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a>`)
              .join('')}${fig.live && !reducedMotion ? '<button type="button" class="fig-pause" aria-pressed="false">Pause</button>' : ''}</span>
          </figcaption></figure></div>`
      )
      .join('');
    const firstSentence = String(pr.summary).split(/(?<=\.)\s/)[0];
    const rest = String(pr.summary).slice(firstSentence.length).trim();
    return `
      <div class="project${figHtml ? '' : ' no-fig'}" id="${escapeHtml(pr.id)}">
        ${figHtml ? `<div class="project-figs">${figHtml}</div>` : ''}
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

  const loopLabel =
    'The movement loop on a person: a command leaves the left side of the brain, crosses over, runs down the spinal cord and out through the nerves to the muscles of the right arm, the arm moves, and sensation travels back to the brain. A shortcut between muscle and spinal cord is the stretch reflex.';
  const LINE = { out: ['#1f5fbf', ''], back: ['#17804a', ''], reflex: ['#c43d3d', ' stroke-dasharray="1 8.500"'] };
  const loopKey = `<ul class="loop-key">${PROFILE.loopKey
    .map(
      (k) =>
        `<li data-line="${k.line}" style="--c:${LINE[k.line][0]}"><svg viewBox="0 0 40 24" aria-hidden="true"><path d="M3 12H37" stroke="${LINE[k.line][0]}" stroke-width="5" stroke-linecap="round"${LINE[k.line][1]}/></svg><span><strong>${escapeHtml(k.name)}</strong> ${escapeHtml(k.text)}</span></li>`
    )
    .join('')}</ul>`;
  document.getElementById('body-loop').innerHTML = `
    <p class="body-loop-line">${escapeHtml(PROFILE.loopLine)}</p>
    <div class="fig-track is-pinned bl-wide" style="--pin:120vh"><div class="fig-hold">${sceneSvg('loopWide', 1080, 640, '', 'bl-svg')}${loopKey}</div></div>
    <div class="fig-track is-pinned bl-phone" style="--pin:110vh"><div class="fig-hold">${sceneSvg('loopPhone', 342, 296, '', 'bl-svg')}${loopKey}</div></div>
    <p class="visually-hidden">${escapeHtml(loopLabel)}</p>`;

  document.getElementById('research-loop').innerHTML = `
    <div class="loop-stage">
      <div class="loop-pills" role="group" aria-label="Research programs">
        ${programs
          .map(
            (pg, i) =>
              `<button type="button" class="loop-pill" data-i="${i}">${escapeHtml(pg.name)}</button>`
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
  const updateStory = initLoop(document.getElementById('research-loop'));

  // ── 4b. Journey & Vision ────────────────────────────────────────────────────
  const mapLabel = `Places on a map: ${PROFILE.journey.map((j) => `${j.place}, ${j.where}, ${j.years}`).join('; ')}.`;
  document.getElementById('journey-map').innerHTML = `
    <div class="fig-track is-pinned map-wide" style="--pin:70vh"><div class="fig-hold">${sceneSvg('mapWide', 1080, 392, mapLabel, 'map-svg')}</div></div>
    <div class="fig-track is-pinned map-phone" style="--pin:60vh"><div class="fig-hold">${sceneSvg('mapPhone', 342, 446, mapLabel, 'map-svg')}</div></div>`;
  document.getElementById('journey-list').innerHTML = PROFILE.journey
    .map(
      (j) => `
      <li class="journey-row">
        <span class="journey-years">${escapeHtml(j.years)}</span>
        <div class="journey-main">
          <h3 class="journey-place">${escapeHtml(j.place)}</h3>
          <p class="journey-role">${escapeHtml(j.role)}</p>
          ${j.extra ? `<p class="journey-extra">${escapeHtml(j.extra)}</p>` : ''}
          ${j.honor ? `<p class="journey-honor">${escapeHtml(j.honor)}</p>` : ''}
          <p class="journey-where">${escapeHtml(j.where)}</p>
        </div>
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
    { key: 'all', label: 'All', n: pubCounts.all },
    { key: 'journal', label: 'Journal', n: pubCounts.journal },
    { key: 'conference', label: 'Conference', n: pubCounts.conference },
    { key: 'patent', label: 'Patent', n: pubCounts.patent },
  ];

  filterTabs.innerHTML =
    `<span class="filter-indicator" aria-hidden="true"></span>` +
    filterDefs
      .map(
        (t) =>
          `<button type="button" class="filter-btn" aria-pressed="${t.key === 'all'}" data-filter="${t.key}">${t.label} <span class="filter-n">${t.n}</span></button>`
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

  // Three papers first, each with a picture and one line
  const pubById = new Map(PROFILE.publications.map((x) => [x.id, x]));
  document.getElementById('pub-picks').innerHTML = PROFILE.featured
    .map((f) => {
      const pub = pubById.get(f.id);
      return `<li class="pub-pick"><a href="https://doi.org/${encodeURIComponent(pub.doi)}" target="_blank" rel="noopener noreferrer">
        <svg class="pub-pick-art" data-thumb="${escapeHtml(f.picture)}" viewBox="0 0 320 180" aria-hidden="true"></svg>
        <div><p class="pub-pick-line">${escapeHtml(f.line)}</p><p class="pub-pick-where">${escapeHtml(pub.venue)}, ${escapeHtml(pub.year)}</p></div></a></li>`;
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

  // ── 7b. Timelines, reveals, phone action bar ───────────────────────────────
  const updateJourney = initTimelines([document.getElementById('journey-list')], '.journey-row');
  const updateTimelines = updateJourney;
  const updateFX = initFX(PROFILE.bodyLoop);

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
    // research items also clear the Measure / Build / Test bar
    const y = el.getBoundingClientRect().top + window.scrollY - (targetId.startsWith('res-') ? 148 : 80);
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
  const sectionIds = ['about', 'gaps', 'research', 'journey', 'vision', 'publications', 'support', 'contact'];
  const navAlias = { gaps: 'about', contact: 'support' };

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
