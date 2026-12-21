/**
 * Scroll-linked motion for the human view.
 * Rule of thumb: native scrolling only, transforms/opacity only, and
 * reduced-motion users get the finished state with no animation.
 */

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ── Self-drawing diagrams ──────────────────────────────────────────────── */
export function setFigureProgress(fig, p) {
  fig.querySelectorAll('.draw').forEach((el) => {
    const from = parseFloat(el.dataset.from || 0);
    const to = parseFloat(el.dataset.to || 1);
    const local = clamp((p - from) / Math.max(0.0001, to - from));
    el.style.strokeDasharray = '1';
    el.style.strokeDashoffset = String(1 - local);
  });
  fig.querySelectorAll('.pop').forEach((el) => {
    el.classList.toggle('is-on', p >= parseFloat(el.dataset.at || 0));
  });
  fig.querySelectorAll('.turn').forEach((el) => {
    el.style.transform = `rotate(${(parseFloat(el.dataset.deg || 0) * p).toFixed(2)}deg)`;
  });
}

/* ── Research scrollytelling ────────────────────────────────────────────── */
export function initResearchStory(story) {
  if (!story) return () => {};
  const steps = [...story.querySelectorAll('.research-step')];
  const figs = [...story.querySelectorAll('.stage-fig')];
  const names = [...story.querySelectorAll('.stage-name')];
  const label = story.querySelector('.stage-label');
  const indicator = story.querySelector('.stage-indicator');
  let active = -1;

  function moveIndicator(i) {
    const btn = names[i];
    if (!btn || !indicator) return;
    indicator.style.transform = `translateY(${btn.offsetTop}px)`;
    indicator.style.height = `${btn.offsetHeight}px`;
  }

  function activate(i) {
    if (i === active) return;
    active = i;
    figs.forEach((f, k) => f.classList.toggle('is-active', k === i));
    names.forEach((n, k) => n.classList.toggle('is-active', k === i));
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    if (label) label.textContent = steps[i].dataset.short;
    moveIndicator(i);
  }

  names.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      const y = steps[i].getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
      window.scrollTo({ top: y, behavior: reducedMotion ? 'instant' : 'smooth' });
    })
  );

  if (reducedMotion) {
    figs.forEach((f) => setFigureProgress(f, 1));
  }

  function update() {
    const vh = window.innerHeight;
    let idx = 0;
    steps.forEach((s, k) => {
      if (s.getBoundingClientRect().top < vh * 0.6) idx = k;
    });
    activate(idx);
    if (reducedMotion) return;
    figs.forEach((f, k) => {
      if (k < idx) return setFigureProgress(f, 1);
      if (k > idx) return setFigureProgress(f, 0);
      const r = steps[k].getBoundingClientRect();
      // 0 when the step's top reaches 85% of the viewport, 1 when it reaches 25%
      setFigureProgress(f, clamp((vh * 0.85 - r.top) / (vh * 0.6)));
    });
  }
  window.addEventListener('resize', () => moveIndicator(active));
  update();
  return update;
}

/* ── Number odometer ────────────────────────────────────────────────────── */
export function odometer(el, text) {
  el.setAttribute('aria-label', text);
  el.innerHTML = [...text]
    .map((ch) => {
      if (!/\d/.test(ch)) return `<span aria-hidden="true">${ch === ' ' ? '&nbsp;' : ch}</span>`;
      const col = Array.from({ length: 10 }, (_, n) => `<span>${n}</span>`).join('');
      return `<span class="odo-digit" aria-hidden="true" data-d="${ch}"><span class="odo-col">${col}</span></span>`;
    })
    .join('');
  const roll = () =>
    el.querySelectorAll('.odo-digit').forEach((d, i) => {
      const col = d.firstElementChild;
      col.style.transitionDelay = `${i * 90}ms`;
      col.style.transform = `translateY(-${d.dataset.d * 10}%)`;
    });
  if (reducedMotion || !('IntersectionObserver' in window)) {
    el.classList.add('odo-instant');
    roll();
    return;
  }
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      requestAnimationFrame(roll);
      io.disconnect();
    }
  });
  io.observe(el);
}

/* ── Reveal on enter (statement lines, CV rows) ─────────────────────────── */
export function revealOnEnter(selector, { stagger = 90, rootMargin = '0px 0px -12% 0px' } = {}) {
  const els = [...document.querySelectorAll(selector)];
  if (reducedMotion || !('IntersectionObserver' in window)) {
    els.forEach((e) => e.classList.add('is-in'));
    return;
  }
  els.forEach((e) => e.classList.add('will-reveal'));
  const io = new IntersectionObserver(
    (entries) => {
      const entering = entries.filter((e) => e.isIntersecting);
      entering.forEach((e, i) => {
        e.target.style.transitionDelay = `${i * stagger}ms`;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    },
    { rootMargin }
  );
  els.forEach((e) => io.observe(e));
}

/* ── CV timeline fill ───────────────────────────────────────────────────── */
export function initTimelines(groups, rowSelector = '.cv-row') {
  const items = groups.map((g) => ({ g, rows: [...g.querySelectorAll(rowSelector)] }));
  return function update() {
    const mark = window.innerHeight * 0.7;
    items.forEach(({ g, rows }) => {
      const r = g.getBoundingClientRect();
      const p = reducedMotion ? 1 : clamp((mark - r.top) / Math.max(1, r.height));
      g.style.setProperty('--fill', p.toFixed(3));
      rows.forEach((row) => row.classList.toggle('is-passed', reducedMotion || row.getBoundingClientRect().top < mark));
    });
  };
}

/* ── Toast ──────────────────────────────────────────────────────────────── */
let toastTimer;
export function toast(message) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.innerHTML = `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path class="check-path" pathLength="1" d="M3 8.5 L6.5 12 L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${message}</span>`;
  el.classList.remove('is-shown');
  void el.offsetWidth;
  el.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-shown'), 2200);
}

/* ── Forgiving search ───────────────────────────────────────────────────── */
const normalize = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function editDistanceWithin(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

export function makeMatcher(text) {
  const hay = normalize(text);
  const words = [...new Set(hay.split(' '))];
  return (query) => {
    const terms = normalize(query).split(' ').filter(Boolean);
    return terms.every((t) => {
      if (hay.includes(t)) return true;
      if (t.length < 4) return false;
      const max = t.length >= 8 ? 2 : 1;
      return words.some((w) => editDistanceWithin(t, w.slice(0, t.length + max), max) || editDistanceWithin(t, w, max));
    });
  };
}

/* ── Measure → Adapt → Recover loop ─────────────────────────────────────── */
export function initLoop(root) {
  if (!root) return () => {};
  const steps = [...root.querySelectorAll('.program-step')];
  const nodes = [...root.querySelectorAll('.loop-node')];
  const pills = [...root.querySelectorAll('.loop-pill')];
  const arrows = [...root.querySelectorAll('.loop-arrow')];
  let active = -1;

  function activate(i) {
    if (i === active) return;
    active = i;
    [nodes, pills, steps].forEach((group) => group.forEach((el, k) => el.classList.toggle('is-active', k === i)));
    nodes.forEach((el, k) => el.classList.toggle('is-done', k < i));
    pills.forEach((el, k) => el.classList.toggle('is-done', k < i));
  }

  function setArrow(el, p) {
    el.querySelectorAll('.draw').forEach((path) => {
      path.style.strokeDasharray = '1';
      path.style.strokeDashoffset = String(1 - p);
    });
    el.classList.toggle('is-on', p >= 0.98);
  }

  [...nodes, ...pills].forEach((el) =>
    el.addEventListener('click', () => {
      const step = steps[+el.dataset.i];
      const y = step.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.32;
      window.scrollTo({ top: y, behavior: reducedMotion ? 'instant' : 'smooth' });
    })
  );

  return function update() {
    const vh = window.innerHeight;
    let idx = 0;
    steps.forEach((s, k) => {
      if (s.getBoundingClientRect().top < vh * 0.62) idx = k;
    });
    activate(idx);
    arrows.forEach((a, k) => {
      if (reducedMotion) return setArrow(a, k <= idx ? 1 : 0);
      if (k < idx) return setArrow(a, 1);
      if (k > idx) return setArrow(a, 0);
      const r = steps[k].getBoundingClientRect();
      setArrow(a, clamp((vh * 0.6 - r.top) / Math.max(1, r.height - vh * 0.3)));
    });
  };
}
