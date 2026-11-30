import { PROFILE } from '../data/profile.js';
import { buildAllBibtex, buildLlmsMarkdown } from './formatters.js';
import { renderDiagramSVG } from './diagrams.js';
import { initTactileMatrix } from './matrix.js';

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
  const header = document.getElementById('site-header');
  const navLinks = document.getElementById('nav-links');
  const progressBar = document.getElementById('scroll-progress');
  const humanView = document.getElementById('human-view');
  const machineView = document.getElementById('machine-view');
  const btnHuman = document.getElementById('mode-human-btn');
  const btnMachine = document.getElementById('mode-machine-btn');

  let currentMode = 'human';
  let currentPubFilter = 'all';
  let currentMachineFormat = 'markdown';
  let railManualPause = false;
  let railHovered = false;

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

  document.getElementById('hero-meta-left').textContent = `${PROFILE.role} · ${PROFILE.affiliation}`;
  document.getElementById('hero-meta-right').textContent = `ORCID ${PROFILE.orcid} · ${PROFILE.location}`;
  document.getElementById('hero-title').innerHTML = `${escapeHtml(
    PROFILE.heroHeadline.line1
  )}<br />${escapeHtml(PROFILE.heroHeadline.line2Prefix)}<span class="hero-title-accent">${escapeHtml(
    PROFILE.heroHeadline.line2Accent
  )}</span>${escapeHtml(PROFILE.heroHeadline.line2Suffix)}`;
  document.getElementById('hero-subtitle').textContent = PROFILE.heroSubtitle;
  document.getElementById('spec-pub-count').textContent = `${
    pubCounts.journal + pubCounts.conference
  } Papers · ${pubCounts.patent} Patents`;

  // ── 2. Quick Index Rail (Pause on Hover + Click to Jump) ──────────────────
  const railItems = [
    ...PROFILE.researchPillars.map((p) => ({
      targetId: p.id,
      code: p.code,
      label: p.shortLabel,
      sub: p.period.split(' — ')[0],
    })),
    {
      targetId: 'publications',
      code: 'PUBS',
      label: 'Publications & Patents',
      sub: `${PROFILE.publications.length} items`,
    },
    {
      targetId: 'support',
      code: 'GRANTS',
      label: 'Research Support',
      sub: `${PROFILE.grants.length} grants`,
    },
    { targetId: 'cv', code: 'CV', label: 'Education & Positions', sub: 'PDF' },
  ];

  const railTrack = document.getElementById('rail-track');
  railTrack.innerHTML = [...railItems, ...railItems]
    .map(
      (item) => `
      <button type="button" class="rail-chip" data-jump="${item.targetId}">
        <span class="rail-chip-code">${escapeHtml(item.code)}</span>
        <span class="rail-chip-label">${escapeHtml(item.label)}</span>
        <span class="rail-chip-sub">· ${escapeHtml(item.sub)}</span>
        <span class="rail-chip-arrow" aria-hidden="true">↓</span>
      </button>`
    )
    .join('');

  const railViewport = document.getElementById('rail-viewport');
  const railStatus = document.getElementById('rail-status-pill');
  const railToggle = document.getElementById('rail-pause-toggle');

  function syncRailStatus() {
    const paused = railHovered || railManualPause;
    railViewport.classList.toggle('is-paused', railManualPause);
    railStatus.classList.toggle('is-paused', paused);
    railStatus.textContent = paused ? 'PAUSED · CLICK TO JUMP' : 'GLIDING';
    railToggle.textContent = railManualPause ? 'RESUME' : 'HOLD';
  }

  railViewport.addEventListener('mouseenter', () => {
    railHovered = true;
    syncRailStatus();
  });
  railViewport.addEventListener('mouseleave', () => {
    railHovered = false;
    syncRailStatus();
  });
  railToggle.addEventListener('click', () => {
    railManualPause = !railManualPause;
    syncRailStatus();
  });

  // ── 3. Research Profile, Scroll Philosophy & Technical Methods ─────────────
  document.getElementById('story-lines').innerHTML = PROFILE.philosophyLines
    .map(
      (line) => `
      <p class="story-line">${escapeHtml(line.text)}${
        line.accent ? `<span class="story-line-accent">${escapeHtml(line.accent)}</span>` : ''
      }${escapeHtml(line.suffix || '')}</p>`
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

  // ── 4. Contributions to Science (Analogue Pocket Spec Modules) ─────────────
  document.getElementById('research-stack').innerHTML = PROFILE.researchPillars
    .map((pillar) => {
      const mediaHtml = pillar.mediaSrc
        ? /\.(mp4|webm)$/i.test(pillar.mediaSrc)
          ? `<video src="${escapeHtml(pillar.mediaSrc)}" class="module-media" autoplay loop muted playsinline></video>`
          : `<img src="${escapeHtml(pillar.mediaSrc)}" alt="${escapeHtml(pillar.title)}" class="module-media" />`
        : renderDiagramSVG(pillar.diagram);

      const specsHtml = Object.entries(pillar.specs)
        .map(
          ([k, v]) => `
          <div>
            <dt>${escapeHtml(k)}</dt>
            <dd>${escapeHtml(v)}</dd>
          </div>`
        )
        .join('');

      return `
        <article id="${escapeHtml(pillar.id)}" class="research-module">
          <div class="module-visual">
            <div class="module-visual-top">
              <span>${escapeHtml(pillar.code)}</span>
              <span>${escapeHtml(pillar.period)}</span>
            </div>
            <div class="module-diagram-wrap">${mediaHtml}</div>
            <div class="module-visual-bottom">
              <span>FIG.${escapeHtml(pillar.code.slice(-2))}</span>
              <span>${pillar.mediaSrc ? 'LAB MEDIA' : 'HOVER DIAGRAM'}</span>
            </div>
          </div>
          <div class="module-body">
            <div>
              <div class="module-inst">${escapeHtml(pillar.institution)}</div>
              <h3 class="module-title">${escapeHtml(pillar.title)}</h3>
              <p class="module-summary">${escapeHtml(pillar.summary)}</p>
              <p class="module-contrib">
                <strong style="color:var(--ink)">Contributions:</strong> ${escapeHtml(pillar.contributions)}
              </p>
            </div>
            <dl class="module-specs">${specsHtml}</dl>
          </div>
        </article>`;
    })
    .join('');

  // ── 5. Publications & Patents (reMarkable Clarity + BibTeX Copy) ───────────
  const filterTabs = document.getElementById('pub-filter-tabs');
  const filterDefs = [
    { key: 'all', label: `ALL (${pubCounts.all})` },
    { key: 'journal', label: `JOURNAL (${pubCounts.journal})` },
    { key: 'conference', label: `CONFERENCE (${pubCounts.conference})` },
    { key: 'patent', label: `PATENT (${pubCounts.patent})` },
  ];

  function renderPubFilters() {
    filterTabs.innerHTML = filterDefs
      .map(
        (t) => `
        <button type="button" role="tab" aria-selected="${currentPubFilter === t.key}"
                class="filter-btn ${currentPubFilter === t.key ? 'is-active' : ''}"
                data-filter="${t.key}">
          ${t.label}
        </button>`
      )
      .join('');
  }

  function renderPublications() {
    const list =
      currentPubFilter === 'all'
        ? PROFILE.publications
        : PROFILE.publications.filter((p) => p.type === currentPubFilter);

    document.getElementById('pub-list').innerHTML = list
      .map((pub) => {
        const links = [];
        if (pub.authorshipBadge) {
          links.push(`<span class="pub-badge">${escapeHtml(pub.authorshipBadge)}</span>`);
        }
        if (pub.doi) {
          links.push(
            `<a href="https://doi.org/${encodeURIComponent(
              pub.doi
            )}" target="_blank" rel="noopener noreferrer" class="pub-link">DOI ↗</a>`
          );
        }
        if (pub.pmid) {
          links.push(
            `<a href="https://pubmed.ncbi.nlm.nih.gov/${encodeURIComponent(
              pub.pmid
            )}/" target="_blank" rel="noopener noreferrer" class="pub-link">PubMed ↗</a>`
          );
        }
        if (pub.pmcid) {
          links.push(
            `<a href="https://pmc.ncbi.nlm.nih.gov/articles/${encodeURIComponent(
              pub.pmcid
            )}/" target="_blank" rel="noopener noreferrer" class="pub-link">PMC ↗</a>`
          );
        }
        links.push(
          `<a href="${escapeHtml(
            pub.scholarUrl
          )}" target="_blank" rel="noopener noreferrer" class="pub-link">Scholar ↗</a>`
        );
        links.push(
          `<button type="button" class="pub-link" data-copy-bib="${escapeHtml(
            pub.id
          )}">Copy BibTeX</button>`
        );

        return `
          <article class="pub-row">
            <div class="pub-year-col">
              <span class="pub-year">${escapeHtml(pub.year)}</span>
              <span class="pub-type-tag">${escapeHtml(pub.type)}</span>
            </div>
            <div>
              <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
              <p class="pub-authors">${formatAuthorsHtml(pub.authors)}</p>
              <p class="pub-venue"><em>${escapeHtml(pub.venue)}</em>${
                pub.details ? ` · ${escapeHtml(pub.details)}` : ''
              }</p>
              <div class="pub-actions">${links.join('')}</div>
            </div>
          </article>`;
      })
      .join('');
  }

  filterTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    currentPubFilter = btn.dataset.filter;
    renderPubFilters();
    renderPublications();
  });

  document.getElementById('pub-list').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy-bib]');
    if (!btn) return;
    const pub = PROFILE.publications.find((p) => p.id === btn.dataset.copyBib);
    if (!pub) return;
    try {
      await navigator.clipboard.writeText(pub.bibtex);
      btn.classList.add('is-copied');
      btn.textContent = 'BibTeX Copied ✓';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.textContent = 'Copy BibTeX';
      }, 1500);
    } catch {
      btn.textContent = 'Copy Failed';
    }
  });

  renderPubFilters();
  renderPublications();

  // ── 6. Research Support / Grants ───────────────────────────────────────────
  document.getElementById('grant-status-note').textContent = `STATUS RECONCILED · ${PROFILE.lastUpdated}`;
  document.getElementById('grant-grid').innerHTML = PROFILE.grants
    .map((grant) => {
      const isPi = grant.role === 'Principal Investigator';
      return `
        <article class="grant-card ${isPi ? 'is-pi' : ''}">
          <div>
            <div class="grant-top">
              <span class="grant-period">${escapeHtml(grant.period)} · ${escapeHtml(
        grant.status.toUpperCase()
      )}</span>
              <span class="grant-role-pill ${isPi ? 'is-pi' : ''}">${
        isPi ? 'PRINCIPAL INVESTIGATOR' : 'CO-INVESTIGATOR'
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

  // ── 8. Smooth Section Jump & Highlight ─────────────────────────────────────
  function jumpToTarget(targetId) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    if (targetId.startsWith('res-')) {
      el.classList.add('is-highlighted');
      setTimeout(() => el.classList.remove('is-highlighted'), 1500);
    }
  }

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-jump]');
    if (!trigger) return;
    e.preventDefault();
    jumpToTarget(trigger.dataset.jump);
  });

  // ── 9. Scroll Choreography (Progress + Story Lines + Module Reveal + Spy) ──
  const sectionIds = ['about', 'research', 'publications', 'support', 'cv', 'contact'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function onScroll() {
    if (currentMode !== 'human') return;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
    progressBar.style.width = `${pct}%`;

    const vh = window.innerHeight;
    document.querySelectorAll('.story-line').forEach((el) => {
      if (reducedMotion || el.getBoundingClientRect().top < vh * 0.74) {
        el.classList.add('is-lit');
      } else {
        el.classList.remove('is-lit');
      }
    });

    document.querySelectorAll('.research-module').forEach((el) => {
      if (reducedMotion || el.getBoundingClientRect().top < vh * 0.88) {
        el.classList.add('is-visible');
      }
    });

    let active = 'about';
    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= vh * 0.42) active = id;
    }
    navLinks.querySelectorAll('a').forEach((a) => {
      a.classList.toggle('active', a.dataset.jump === active);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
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

    btnHuman.classList.toggle('active-human', !isMachine);
    btnHuman.setAttribute('aria-pressed', String(!isMachine));
    btnMachine.classList.toggle('active-machine', isMachine);
    btnMachine.setAttribute('aria-pressed', String(isMachine));

    if (isMachine) renderMachine();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!isMachine) onScroll();
  }

  btnHuman.addEventListener('click', () => setMode('human'));
  btnMachine.addEventListener('click', () => setMode('machine'));
  document.getElementById('footer-switch-machine').addEventListener('click', () => setMode('machine'));
  document.getElementById('brand-home').addEventListener('click', (e) => {
    e.preventDefault();
    if (currentMode === 'machine') setMode('human');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // ── 11. Opal-Inspired Tactile Outro Matrix ─────────────────────────────────
  initTactileMatrix(
    document.getElementById('tactile-canvas'),
    document.getElementById('canvas-coords')
  );
}

boot();
