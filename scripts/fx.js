/**
 * Scroll effects (v6). Each effect is independent: set its switch to false
 * to remove it. Native scrolling only; scrolling back reverses each effect;
 * reduced-motion users see the finished state.
 */
import { reducedMotion } from './motion.js?v=20261222c';

export const FX = {
  reachLine: false, // one line through the page: wobbly → measured → guided → straight → future
  untangle: false, // Philosophy: tangle becomes a line, then hidden EMG appears beneath it
  journeyDots: true, // Journey: scattered dots settle onto the line
  visionExpand: true, // Vision: the background grows to fill the screen
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}) => {
  const n = document.createElementNS(SVGNS, name);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  return n;
};
const pageTop = (node) => node.getBoundingClientRect().top + window.scrollY;

/* ── 1. Reach line ─────────────────────────────────────────────────────── */
function initReachLine() {
  const layer = document.createElement('div');
  layer.className = 'reach-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  let state = null;

  const noise = (y) => (Math.sin(y / 37) * 0.6 + Math.sin(y / 91 + 1.3) * 0.32 + Math.sin(y / 13 + 0.4) * 0.22) / 1.14;

  function build() {
    layer.innerHTML = '';
    state = null;
    const gaps = document.getElementById('gaps');
    const measure = document.getElementById('prog-measure');
    const adapt = document.getElementById('prog-adapt');
    const recover = document.getElementById('prog-recover');
    const vision = document.getElementById('vision');
    if (!gaps || !measure || !adapt || !recover || !vision) return;
    const content = gaps.querySelector('.container');
    const contentLeft = content.getBoundingClientRect().left + 24;
    if (contentLeft < 120) return; // not enough margin: hide on narrow screens

    const x0 = Math.round(contentLeft / 2);
    const y0 = pageTop(gaps) + 140;
    const yM = pageTop(measure) + 40;
    const yA = pageTop(adapt) + 40;
    const yR = pageTop(recover) + 40;
    const yRe = yR + recover.offsetHeight - 80;
    const yV = pageTop(vision) + 150;
    const yEnd = pageTop(vision) + vision.offsetHeight - 90;
    const docH = document.documentElement.scrollHeight;

    const amp = (y) => {
      if (y < yM) return 26 * clamp((y - y0) / 160);
      if (y < yA) return 26 - 16 * ((y - yM) / (yA - yM));
      if (y < yR) return 10 - 7 * ((y - yA) / (yR - yA));
      if (y < yRe) return 3 * (1 - (y - yR) / (yRe - yR));
      return 0;
    };

    const step = 6;
    const pts = [];
    for (let y = y0; y <= yV; y += step) pts.push([x0 + amp(y) * noise(y), y]);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const total = cum[cum.length - 1];

    const svg = el('svg', { width: '100%', height: docH, viewBox: `0 0 ${document.documentElement.clientWidth} ${docH}` });
    svg.style.height = `${docH}px`;
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const track = el('path', { d, class: 'reach-track' });
    const line = el('path', { d, class: 'reach-path' });
    line.style.strokeDasharray = `${total}`;
    line.style.strokeDashoffset = `${total}`;

    const corridor = [x0 - 18, x0 + 18].map((x) =>
      el('path', { d: `M${x} ${yA} L${x} ${yRe}`, class: 'reach-corridor', pathLength: '1' })
    );
    const dots = [];
    for (let y = yM + 30; y < yA - 20; y += 72) {
      const i = Math.round((y - y0) / step);
      const c = el('circle', { cx: pts[i][0].toFixed(1), cy: pts[i][1].toFixed(1), r: 3.5, class: 'reach-dot' });
      c.dataset.y = y;
      dots.push(c);
    }
    const target = el('circle', { cx: x0, cy: yRe, r: 9, class: 'reach-target' });
    const future = el('path', { d: `M${x0} ${yV} L${x0} ${yEnd}`, class: 'reach-future', pathLength: '1' });
    const tip = el('circle', { r: 5, class: 'reach-tip' });

    svg.append(track, ...corridor, line, ...dots, target, future, tip);
    layer.appendChild(svg);
    state = { pts, cum, total, step, y0, yA, yRe, yV, yEnd, line, corridor, dots, target, future, tip };
    update();
  }

  function update() {
    if (!state) return;
    const s = state;
    const pen = reducedMotion ? Infinity : window.scrollY + window.innerHeight * 0.55;
    const i = clamp(Math.floor((pen - s.y0) / s.step), 0, s.pts.length - 1);
    const drawn = pen < s.y0 ? 0 : s.cum[i];
    s.line.style.strokeDashoffset = `${s.total - drawn}`;
    const cp = clamp((pen - s.yA) / (s.yRe - s.yA));
    s.corridor.forEach((c) => {
      c.style.strokeDasharray = '1';
      c.style.strokeDashoffset = `${1 - cp}`;
    });
    s.dots.forEach((c) => c.classList.toggle('is-on', pen > +c.dataset.y));
    s.target.classList.toggle('is-on', pen > s.yRe);
    const fp = clamp((pen - s.yV) / (s.yEnd - s.yV));
    s.future.style.strokeDashoffset = `${1 - fp}`;
    const showTip = !reducedMotion && pen > s.y0 && pen < s.yEnd;
    s.tip.style.opacity = showTip ? 1 : 0;
    if (showTip) {
      const p = pen < s.yV ? s.pts[i] : [s.pts[s.pts.length - 1][0], Math.min(pen, s.yEnd)];
      s.tip.setAttribute('cx', p[0]);
      s.tip.setAttribute('cy', p[1]);
    }
  }

  let t;
  const rebuild = () => {
    clearTimeout(t);
    t = setTimeout(build, 120);
  };
  window.addEventListener('resize', rebuild);
  document.addEventListener('toggle', rebuild, true); // a Details panel changed the page height
  window.addEventListener('load', rebuild);
  build();
  return update;
}

/* ── 2. Untangle (Philosophy) ──────────────────────────────────────────── */
function initUntangle() {
  const section = document.getElementById('about');
  const list = document.getElementById('philosophy-list');
  if (!section || !list) return () => {};
  const fig = document.createElement('div');
  fig.className = 'philo-figure';
  fig.setAttribute('aria-hidden', 'true');
  const svg = el('svg', { viewBox: '0 0 1000 120', preserveAspectRatio: 'none' });
  const emg = el('path', { class: 'untangle-emg', pathLength: '1' });
  const path = el('path', { class: 'untangle-line' });
  svg.append(emg, path);
  fig.appendChild(svg);
  list.after(fig);

  const N = 220;
  // A hidden EMG-like burst beneath the line
  let e = 'M0 60';
  for (let i = 0; i <= 400; i++) {
    const x = (i / 400) * 1000;
    const env = Math.exp(-Math.pow((x - 330) / 70, 2)) + 0.8 * Math.exp(-Math.pow((x - 690) / 90, 2));
    const y = 60 + env * 42 * Math.sin(i * 2.7) * (0.6 + 0.4 * Math.sin(i * 0.9));
    e += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  emg.setAttribute('d', e);

  function draw(p) {
    const k = ease(p);
    let d = '';
    for (let i = 0; i <= N; i++) {
      const x = (i / N) * 1000;
      const tx = x + 46 * Math.sin(i * 0.9);
      const ty = 60 + 44 * Math.sin(i * 0.55) * Math.cos(i * 0.13);
      const px = tx + (x - tx) * k;
      const py = ty + (60 - ty) * k;
      d += `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    path.setAttribute('d', d);
  }

  return function update() {
    if (reducedMotion) {
      draw(1);
      emg.style.strokeDasharray = '1';
      emg.style.strokeDashoffset = '0';
      return;
    }
    const r = fig.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = clamp((vh * 0.95 - r.top) / (vh * 0.7));
    draw(clamp(p / 0.55));
    emg.style.strokeDasharray = '1';
    emg.style.strokeDashoffset = `${1 - clamp((p - 0.55) / 0.4)}`;
  };
}

/* ── 3. Moving figures: Gaps, the movement loop, every research figure ─── */
function initFigures(loopNodes) {
  let items = [];
  let running = false;
  const pinTop = 132;

  const apply = (it, v) => {
    it.now = v;
    it.api.scroll(v);
    if (it.stage) it.stage.classList.toggle('is-there', v >= (it.api.done || 1));
  };

  // Follow the scroll with a little easing so wheel steps look smooth
  function glide() {
    running = false;
    items.forEach((it) => {
      const gap = it.goal - it.now;
      if (!gap) return;
      if (Math.abs(gap) < 0.0004) {
        apply(it, it.goal);
        return;
      }
      apply(it, it.now + gap * 0.16);
      running = true;
    });
    if (running) requestAnimationFrame(glide);
  }

  // Motion that runs on real time: only while on screen, and it can be paused
  function goLive(it) {
    let on = false;
    let paused = false;
    let time = 4.35;
    let last = 0;
    const tick = (ms) => {
      if (!on || paused) return;
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0;
      time += dt;
      last = ms;
      it.api.live(time, dt);
      requestAnimationFrame(tick);
    };
    const start = () => {
      last = 0;
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => {
      const was = on;
      on = e.isIntersecting;
      if (on && !was) start();
    }).observe(it.fig);
    const btn = it.track.querySelector('.fig-pause');
    btn?.addEventListener('click', () => {
      paused = !paused;
      btn.textContent = paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-pressed', String(paused));
      if (!paused) start();
    });
  }

  function update() {
    const vh = window.innerHeight;
    items.forEach((it) => {
      const r = it.track.getBoundingClientRect();
      if (!r.height) return;
      const h = it.fig.offsetHeight || r.height;
      let start;
      let end;
      if (it.at === 'gap') {
        start = vh * 0.9 - h * 0.5;
        end = Math.max(90, vh * 0.2);
      } else if (it.at === 'loop') {
        start = vh * 0.92 - h * 0.45;
        end = Math.min(100, vh - h - 20);
      } else {
        const pinned = it.track.classList.contains('is-pinned');
        start = Math.max(pinTop + vh * 0.2, pinned ? vh - h * 0.85 : vh * 0.92 - h * 0.4);
        end = pinTop - (r.height - h);
      }
      it.goal = clamp((start - r.top) / Math.max(1, start - end));
    });
    if (!running) {
      running = true;
      requestAnimationFrame(glide);
    }
  }

  import('./figures.js?v=20261222c').then(({ SCENES }) => {
    items = [...document.querySelectorAll('.fig-track')].map((track) => {
      const svg = track.querySelector('[data-scene]');
      const scene = SCENES[svg.dataset.scene];
      svg.innerHTML = scene.body(loopNodes);
      const it = {
        track,
        fig: track.querySelector('.paper-figure') || track,
        stage: track.classList.contains('gap-stage') ? track : null,
        at: track.dataset.at,
        api: scene.init(svg),
        now: 0,
        goal: 1,
      };
      apply(it, reducedMotion ? 1 : 0);
      return it;
    });
    document.documentElement.classList.add('figures-ready');
    if (reducedMotion) {
      items = [];
      return;
    }
    items.filter((it) => it.api.live).forEach(goLive);
    update();
  });

  return () => {
    if (items.length) update();
  };
}

/* ── 5. Journey dots settle ────────────────────────────────────────────── */
function initJourneyDots() {
  const rows = [...document.querySelectorAll('.journey-row')];
  if (!rows.length) return () => {};
  const offsets = [
    [-64, -40],
    [46, 30],
    [-52, 54],
    [58, -36],
    [-40, 44],
  ];
  rows.forEach((row, i) => {
    const [dx, dy] = offsets[i % offsets.length];
    row.style.setProperty('--dx', `${dx}px`);
    row.style.setProperty('--dy', `${dy}px`);
  });
  document.getElementById('journey-list').classList.add('fx-dots');
  return function update() {
    const vh = window.innerHeight;
    rows.forEach((row) => {
      const p = reducedMotion ? 1 : clamp((vh * 0.85 - row.getBoundingClientRect().top) / (vh * 0.3));
      row.style.setProperty('--jp', ease(p).toFixed(3));
    });
  };
}

/* ── 6. Vision expands ─────────────────────────────────────────────────── */
function initVisionExpand() {
  const section = document.getElementById('vision');
  if (!section) return () => {};
  section.classList.add('fx-expand');
  return function update() {
    const vh = window.innerHeight;
    const p = reducedMotion ? 1 : clamp((vh - section.getBoundingClientRect().top) / (vh * 0.75));
    section.style.setProperty('--vp', ease(p).toFixed(3));
  };
}

export function initFX(loopNodes) {
  const updates = [];
  if (FX.untangle) updates.push(initUntangle());
  updates.push(initFigures(loopNodes));
  if (FX.journeyDots) updates.push(initJourneyDots());
  if (FX.visionExpand) updates.push(initVisionExpand());
  if (FX.reachLine) updates.push(initReachLine());
  return () => updates.forEach((u) => u());
}
