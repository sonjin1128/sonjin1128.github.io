/**
 * Scroll effects. Each effect is independent: set its switch to false to
 * remove it. Native scrolling only; scrolling back reverses each effect;
 * reduced-motion users see the finished state.
 */
import { reducedMotion } from './motion.js?v=20261222h';

export const FX = {
  reachLine: false, // one line through the page: wobbly → measured → guided → straight → future
  untangle: false, // Philosophy: tangle becomes a line, then hidden EMG appears beneath it
  journeyDots: true, // Journey: scattered dots settle onto the line
  visionExpand: true, // Vision: the background grows to fill the screen
  visionLetters: true, // Vision: a dot hops over the letters and opens them up
  rail: true, // left margin: where you are on the page and how much is left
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

/** Screen height with the browser's bars showing: steady while they slide away */
const ruler = el('svg', { 'aria-hidden': 'true', style: 'position:fixed;top:0;left:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none' });
let screenH = window.innerHeight;
const reshaped = [];
let shape = '';
/** Calls back when the page has a new shape, not when an address bar slides away */
function readScreen() {
  if (!ruler.isConnected) document.body.append(ruler);
  screenH = Math.round(ruler.getBoundingClientRect().height) || window.innerHeight;
  const now = `${window.innerWidth} x ${screenH}`;
  if (now === shape) return;
  shape = now;
  reshaped.forEach((fn) => fn());
}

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

/* ── 3. Moving figures: hold, then release ─────────────────────────────────
   A figure reaches its place and stays there while the scroll drives it. Just
   before it is finished the page is let go again. */
const LEAD = 0.18; // starts this much of a screen before it reaches its place
const DONE = 0.93; // finished at this share of the hold
const smoothTo = (now, goal) => now + (goal - now) * 0.16;

/** Where a held element sits, and how far through its hold the reader is */
function hold(track, box, bar) {
  const vh = screenH;
  const h = box.offsetHeight;
  const r = track.getBoundingClientRect();
  const free = vh - bar - h;
  const top = Math.round(free > 40 ? bar + Math.min(free / 2, free > 160 ? 80 : free / 2) : Math.max(64, vh - h - 10));
  if (track.dataset.top !== String(top)) {
    track.dataset.top = top;
    track.style.setProperty('--top', `${top}px`);
  }
  const start = top + vh * LEAD;
  const end = top - (r.height - h) * DONE;
  return clamp((start - r.top) / Math.max(1, start - end));
}

/** As large as the screen has room for: below the bars, caption included */
function fit({ track, box, bar }) {
  const pic = box.querySelector('.fig-stage, svg');
  const { width, height } = box.querySelector('svg').viewBox.baseVal;
  const target = box.classList.contains('fig-hold') ? pic : box;
  const room = screenH - bar - 16;
  target.style.maxWidth = '';
  if (!box.offsetHeight) return;
  for (let i = 0; i < 3; i += 1) {
    const rest = box.offsetHeight - pic.getBoundingClientRect().height;
    target.style.maxWidth = `${Math.floor(Math.max(280, ((room - rest) * width) / height))}px`;
  }
  // no room at all, such as a phone on its side: scroll past it as usual
  track.classList.toggle('is-free', box.offsetHeight > screenH - bar - 8);
}

function initFigures(loopNodes) {
  let items = [];
  let running = false;

  const apply = (it, v) => {
    it.now = v;
    it.api.scroll(v);
  };

  // Follow the scroll with a little easing so wheel steps look smooth
  function glide() {
    running = false;
    items.forEach((it) => {
      const gap = it.goal - it.now;
      if (!gap) return;
      // far from the screen there is nobody to be smooth for
      if (!it.near || Math.abs(gap) < 0.0004) {
        apply(it, it.goal);
        return;
      }
      apply(it, smoothTo(it.now, it.goal));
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
    }).observe(it.box);
    const btn = it.track.querySelector('.fig-pause');
    btn?.addEventListener('click', () => {
      paused = !paused;
      btn.textContent = paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-pressed', String(paused));
      if (!paused) start();
    });
  }

  function update() {
    items.forEach((it) => {
      if (!it.box.offsetHeight) return;
      const { top, bottom } = it.track.getBoundingClientRect();
      it.near = top < screenH * 1.4 && bottom > screenH * -0.4;
      if (it.track.classList.contains('is-free')) {
        const r = it.box.getBoundingClientRect();
        it.goal = clamp((screenH * 0.85 - r.top) / Math.max(1, r.height - 40));
      } else it.goal = hold(it.track, it.box, it.bar);
    });
    if (!running) {
      running = true;
      requestAnimationFrame(glide);
    }
  }

  import('./figures.js?v=20261222h').then(({ SCENES }) => {
    items = [...document.querySelectorAll('.fig-track')].map((track) => {
      const svg = track.querySelector('[data-scene]');
      const scene = SCENES[svg.dataset.scene];
      svg.innerHTML = scene.body(loopNodes);
      const box = track.querySelector('.paper-figure, .fig-hold');
      // research figures sit below the Measure / Build / Test bar
      const it = { track, box, bar: box.classList.contains('paper-figure') ? 128 : 72, api: scene.init(svg), now: 0, goal: 1 };
      apply(it, reducedMotion ? 1 : 0);
      return it;
    });
    document.documentElement.classList.add('figures-ready');
    if (reducedMotion) {
      const still = items;
      const refit = () => still.forEach(fit);
      reshaped.push(refit);
      refit();
      items = [];
      return;
    }
    items.filter((it) => it.api.live).forEach(goLive);
    const refit = () => {
      items.forEach(fit);
      update();
    };
    reshaped.push(refit);
    document.fonts?.ready.then(refit);
    refit();
  });

  return () => {
    if (items.length) update();
  };
}

/* ── 4. Gaps: the second word is out of line, out of proportion, out of
      reach. The scroll puts it right, letter by letter. The first line starts
      as soon as it comes up from the bottom of the screen, and a line that is
      still waiting drifts a little, so nothing ever looks stuck. ─────────── */
function initGaps() {
  const list = document.getElementById('gap-list');
  const view = list?.querySelector('.gap-view');
  if (!view) return () => {};
  const rows = [...view.querySelectorAll('.gap')].map((el) => ({
    el,
    effect: el.dataset.effect,
    from: el.querySelector('.gap-from'),
    to: el.querySelector('.gap-to'),
    a: [...el.querySelectorAll('.gap-from b')],
    b: [...el.querySelectorAll('.gap-to b')],
    now: 0,
    goal: 0,
  }));
  const smooth = (t) => t * t * (3 - 2 * t);
  // overshoots a little, like a hand finding its place
  const settle = (t) => (t >= 1 ? 0 : Math.exp(-4.2 * t) * Math.cos(6.6 * t) * (1 - t));
  const turn = (q, i, n, spread = 0.5) => clamp(q * (1 + spread) - (i / Math.max(1, n - 1)) * spread);
  const DY = [-0.5, 0.42, -0.24, 0.6, -0.46, 0.3, -0.62, 0.4];
  const DX = [0.06, -0.1, 0.12, -0.04, 0.14, -0.1, 0.05, 0.12];
  const DS = [0.3, -0.28, 0.42, -0.2, 0.24, -0.34, 0.36, -0.24];
  let em = 60;
  let clock = 0; // seconds, for the drift
  const drift = (speed, at) => Math.sin(clock * speed + at);
  function measure() {
    rows.forEach((r) => {
      [...r.a, ...r.b].forEach((x) => (x.style.transform = ''));
      const box = r.el.getBoundingClientRect();
      r.w = r.b.map((x) => x.offsetWidth);
      r.fromW = r.from.offsetWidth;
      r.room = box.right - r.to.getBoundingClientRect().right;
      em = parseFloat(getComputedStyle(r.to).fontSize);
    });
  }
  function paint(r, q) {
    r.now = q;
    if (r.effect === 'line') {
      // Movement: every letter off the line and off its size
      r.b.forEach((x, i) => {
        const k = settle(turn(q, i, r.b.length));
        const loose = Math.min(1, Math.abs(k) * 1.4);
        const dx = DX[i % 8] * k + 0.05 * loose * drift(1.5, i * 1.9);
        const dy = DY[i % 8] * k + 0.09 * loose * drift(2.1, i * 2.7);
        x.style.transform = `translate(${(dx * em).toFixed(1)}px, ${(dy * em).toFixed(1)}px) rotate(${(7 * loose * drift(1.8, i * 1.3)).toFixed(1)}deg) scale(${(1 + DS[i % 8] * k).toFixed(3)})`;
      });
    } else if (r.effect === 'size') {
      // Training far too large, Engagement hardly there
      const big = 1 + 0.42 * (1 - smooth(q));
      r.from.style.transform = `scale(${big.toFixed(3)})`;
      let at = r.fromW * (big - 1);
      r.b.forEach((x, i) => {
        const done = smooth(turn(q, i, r.b.length, 0.8));
        const s = 0.24 + 0.76 * done + 0.022 * (1 - done) * drift(2.2, i * -0.55);
        x.style.transform = `translateX(${at.toFixed(1)}px) scale(${s.toFixed(3)})`;
        at += r.w[i] * (s - 1);
      });
    } else {
      // Daily life: far away and small, then within reach
      const SMALL = 0.42;
      const far = r.room + r.w.reduce((a, b) => a + b, 0) * SMALL - em * 0.12 * (1 + drift(1.4, 0));
      let at = 0;
      r.b.forEach((x, i) => {
        const k = 1 - smooth(turn(q, i, r.b.length, 0.35));
        x.style.transform = `translateX(${(far * k + at).toFixed(1)}px) scale(${(1 - SMALL * k).toFixed(3)})`;
        at -= r.w[i] * SMALL * k;
      });
    }
    r.el.classList.toggle('is-closed', q > 0.9);
  }
  if (reducedMotion) {
    rows.forEach((r) => r.el.classList.add('is-on', 'is-closed'));
    return () => {};
  }
  list.classList.add('fx-gaps');
  measure();
  let running = false;
  const glide = () => {
    running = false;
    rows.forEach((r) => {
      if (r.goal === r.now) return;
      paint(r, Math.abs(r.goal - r.now) < 0.0005 ? r.goal : smoothTo(r.now, r.goal));
      running = true;
    });
    if (running) requestAnimationFrame(glide);
  };
  let seen = false;
  let drifting = false;
  const float = (ms) => {
    drifting = seen && rows.some((r) => r.now < 1);
    if (!drifting) return;
    clock = ms / 1000;
    rows.forEach((r) => r.now < 1 && paint(r, r.now));
    requestAnimationFrame(float);
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !drifting) requestAnimationFrame(float);
  }).observe(view);
  const TURNS = [[0, 0.1], [0.1, 0.48], [0.52, 0.9]]; // shares of the hold
  function update() {
    const vh = screenH;
    const fits = view.offsetHeight < vh - 90;
    list.classList.toggle('is-held', fits);
    const p = fits ? hold(list, view, 72) : 0;
    rows.forEach((r, i) => {
      const { top } = r.el.getBoundingClientRect();
      const [from, to] = TURNS[i] || TURNS[2];
      const turnOn = clamp((p - from) / (to - from));
      if (!fits) r.goal = clamp((vh * 0.96 - top) / (vh * 0.5));
      else if (i) r.goal = turnOn;
      else {
        // on its way up to its place, then the last touch
        const home = +list.dataset.top + (top - view.getBoundingClientRect().top);
        r.goal = 0.78 * clamp((vh * 0.97 - top) / Math.max(1, vh * 0.97 - home)) + 0.22 * turnOn;
      }
      r.el.classList.toggle('is-on', !fits || i === 0 || p > from - 0.04);
    });
    if (!running) {
      running = true;
      requestAnimationFrame(glide);
    }
    if (seen && !drifting) requestAnimationFrame(float);
  }
  const again = () => {
    measure();
    rows.forEach((r) => paint(r, r.now));
  };
  reshaped.push(again);
  document.fonts?.ready.then(again);
  rows.forEach((r) => paint(r, 0));
  update();
  return update;
}

/* ── 5. Journey dots settle ────────────────────────────────────────────── */
function initJourneyDots() {
  const rows = [...document.querySelectorAll('.journey-row')];
  if (!rows.length) return () => {};
  const offsets = [
    [-26, -44],
    [46, 30],
    [-22, 54],
    [58, -36],
    [-18, 44],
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

/* ── 7. Vision letters: the line starts squeezed together. A dot drops in,
      hops from i to i, opens the letters up and comes to rest as the full
      stop. Plays once when it comes into view; a click plays it again. ───── */
function initVisionLetters() {
  const line = document.getElementById('vision-statement');
  if (!line) return;
  const text = line.textContent.trim();
  const words = text.replace(/\.$/, '').split(' ');
  const glyph = (c) => (c === 'i' ? '<b class="vs-i">\u0131<i></i></b>' : `<b>${c}</b>`);
  line.innerHTML = `<span class="visually-hidden">${text}</span><span class="vs" aria-hidden="true">${words
    .map((w, n) => `<span class="vs-word">${[...w].map(glyph).join('')}${n === words.length - 1 ? '<b class="vs-stop"><i></i></b>' : ''}</span>`)
    .join(' ')}</span>`;
  if (reducedMotion || !('IntersectionObserver' in window)) return;

  const vs = line.querySelector('.vs');
  const ball = document.createElement('i');
  ball.className = 'vs-ball';
  vs.append(ball);
  const letters = [...vs.querySelectorAll('b')];
  const stops = letters.map((b, i) => (b.querySelector('i') ? i : -1)).filter((i) => i >= 0);
  const HOP = 0.4; // seconds from one landing to the next
  const DROP = 0.75; // the first letters open before the first landing
  const lands = stops.map((_, n) => DROP + n * HOP);
  const END = lands[lands.length - 1] + 1.1;
  let em = 60;
  let spots = [];
  let wide = [];
  let stacked = false;
  let run = 0;

  function measure() {
    letters.forEach((b) => (b.style.transform = ''));
    const box = vs.getBoundingClientRect();
    em = parseFloat(getComputedStyle(line).fontSize);
    spots = stops.map((i) => {
      const r = letters[i].querySelector('i').getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    wide = letters.map((b) => b.offsetWidth);
    stacked = vs.offsetHeight > em * 1.8;
  }

  const spring = (t) => (t <= 0 ? 0 : Math.exp(-5 * t) * Math.sin(13 * t));
  function pose(t) {
    // the letters open as the dot passes them
    const passed = lands.map((at) => t - at);
    let pack = 0; // how far the smaller letters before this one let it move in
    letters.forEach((b, i) => {
      if (!b.previousElementSibling) pack = 0;
      const next = stops.findIndex((s) => s >= i);
      const prev = next > 0 ? stops[next - 1] : -1;
      const share = next < 0 ? 1 : (i - prev) / Math.max(1, stops[next] - prev);
      const at = next < 0 ? END : (next ? lands[next - 1] : 0.35) + share * (next ? HOP : DROP - 0.35);
      const open = ease(clamp((t - at + 0.4) / 0.4));
      let [x, y, squash] = [0, 0, 0];
      passed.forEach((dt, n) => {
        const far = i - stops[n];
        const near = Math.exp(-Math.abs(far) / 1.6);
        const wave = spring(dt - Math.abs(far) * 0.035);
        x += Math.sign(far) * 0.07 * near * wave;
        y -= far ? 0.16 * near * wave : 0;
        if (!far) squash += wave;
      });
      const size = 0.5 + 0.5 * open;
      b.style.transform = `translate(${(x * em + pack).toFixed(1)}px, ${(y * em).toFixed(1)}px) scale(${size.toFixed(3)}, ${(size * (1 - 0.22 * squash)).toFixed(3)})`;
      pack += wide[i] * (size - 1);
      b.classList.toggle('has-dot', stops.includes(i) && t >= lands[stops.indexOf(i)]);
    });
    // the dot
    const n = passed.filter((dt) => dt >= 0).length;
    const last = spots.length;
    let [x, y] = spots[last - 1];
    if (n < last) {
      const from = n ? spots[n - 1] : [spots[0][0] - em * 1.1, spots[0][1] - em * 1.5];
      const q = n ? passed[n - 1] / HOP : t / DROP;
      const up = n ? em * (stacked ? 0.42 : n === last - 1 ? 0.75 : 0.55) : 0; // lower when there is a line above
      x = from[0] + (spots[n][0] - from[0]) * q;
      y = n ? from[1] + (spots[n][1] - from[1]) * q - up * 4 * q * (1 - q) : from[1] + (spots[0][1] - from[1]) * q * q;
    } else {
      const dt = passed[last - 1];
      y -= em * 0.3 * Math.abs(Math.sin(Math.min(dt, 0.75) * 4.19 * 2)) * Math.exp(-4 * dt);
    }
    ball.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    ball.style.opacity = clamp(t / 0.12);
  }

  function rest() {
    run += 1;
    vs.classList.remove('is-moving');
    letters.forEach((b) => {
      b.style.transform = '';
      b.classList.add('has-dot');
    });
  }
  function ready() {
    run += 1;
    measure();
    vs.classList.add('is-moving');
    pose(0);
  }
  function play() {
    ready();
    const mine = run;
    let from = 0;
    requestAnimationFrame(function step(ms) {
      if (mine !== run) return;
      from = from || ms;
      const t = (ms - from) / 1000;
      if (t > END) return rest();
      pose(t);
      requestAnimationFrame(step);
    });
  }

  let state = 'out';
  new IntersectionObserver(
    ([e]) => {
      if (e.intersectionRatio >= 0.9) {
        if (state !== 'played') play();
        state = 'played';
      } else if (!e.isIntersecting && state !== 'out') {
        state = 'out';
        ready();
      }
    },
    { threshold: [0, 0.9], rootMargin: '0px 0px -8% 0px' }
  ).observe(line);
  line.addEventListener('click', play);
  reshaped.push(rest);
  const start = () => state === 'out' && ready();
  document.fonts?.ready.then(start);
  start();
}

/* ── 8. Rail: a line down the left margin for the whole page ───────────── */
function initRail() {
  const rail = document.createElement('div');
  rail.className = 'rail';
  rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<div class="rail-line"><i class="rail-fill"></i><div class="rail-ticks"></div><b class="rail-dot"><span></span></b></div>';
  document.body.append(rail);
  const [line, fill, ticks, dot] = ['.rail-line', '.rail-fill', '.rail-ticks', '.rail-dot'].map((q) => rail.querySelector(q));
  const label = dot.firstElementChild;
  const parts = ['about', 'gaps', 'research', 'prog-measure', 'prog-adapt', 'prog-recover', 'journey', 'vision', 'publications', 'support', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const outro = document.getElementById('contact');
  let high = 0;
  let long = 0;
  let marks = [];

  function measure() {
    high = line.offsetHeight;
    long = document.documentElement.scrollHeight - window.innerHeight;
    marks = parts.map((el) => clamp((pageTop(el) - 80) / Math.max(1, long)));
    ticks.innerHTML = marks.map((v) => `<i style="top:${(v * 100).toFixed(2)}%"></i>`).join('');
  }
  const goTo = (y, behavior) => {
    const r = line.getBoundingClientRect();
    window.scrollTo({ top: clamp((y - r.top) / r.height) * long, behavior });
  };
  let held = false;
  rail.addEventListener('pointerdown', (e) => {
    held = true;
    rail.setPointerCapture(e.pointerId);
    goTo(e.clientY, reducedMotion ? 'instant' : 'smooth');
  });
  rail.addEventListener('pointermove', (e) => held && goTo(e.clientY, 'instant'));
  ['pointerup', 'pointercancel'].forEach((n) => rail.addEventListener(n, () => (held = false)));

  reshaped.push(measure);
  return function update() {
    if (!rail.offsetHeight) return;
    if (long !== document.documentElement.scrollHeight - window.innerHeight || high !== line.offsetHeight) measure();
    const p = clamp(window.scrollY / Math.max(1, long));
    fill.style.transform = `scaleY(${p.toFixed(4)})`;
    dot.style.transform = `translateY(${(p * high).toFixed(1)}px)`;
    const left = Math.round((1 - p) * 100);
    label.textContent = left ? `${left}% left` : 'End';
    [...ticks.children].forEach((el, i) => el.classList.toggle('is-past', marks[i] <= p));
    rail.classList.toggle('on-dark', outro.getBoundingClientRect().top < line.getBoundingClientRect().top + p * high);
  };
}

export function initFX(loopNodes) {
  readScreen();
  window.addEventListener('resize', readScreen);
  const updates = [];
  if (FX.untangle) updates.push(initUntangle());
  updates.push(initGaps());
  updates.push(initFigures(loopNodes));
  if (FX.journeyDots) updates.push(initJourneyDots());
  if (FX.visionExpand) updates.push(initVisionExpand());
  if (FX.visionLetters) initVisionLetters();
  if (FX.rail) updates.push(initRail());
  if (FX.reachLine) updates.push(initReachLine());
  return () => updates.forEach((u) => u());
}
