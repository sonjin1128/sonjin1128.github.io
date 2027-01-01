/**
 * Scroll effects. Each effect is independent: set its switch to false to
 * remove it. Native scrolling only; scrolling back reverses each effect;
 * reduced-motion users see the finished state.
 */
import { reducedMotion } from './motion.js?v=20261231c';
import { whenNear } from './draw.js?v=20261231c';
import { initSteps, storyAt } from './steps.js?v=20261231c';

export const FX = {
  signal: true, // opening: the headline grows out of a muscle signal
  flow: true, // Philosophy: a dot carries the thought from line to line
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

/* ── Letters: every word becomes a box of single letters that can move on
      their own. The last full stop becomes a dot. ──────────────────────── */
const letterBox = (word, stop) =>
  `<span class="lt-word">${[...word].map((c) => `<b>${c === '&' ? '&amp;' : c}</b>`).join('')}${stop ? '<b class="lt-stop"><i></i></b>' : ''}</span>`;
/** Splits an element's text, keeps its inner tags, and leaves a plain copy for screen readers */
function toLetters(node) {
  const text = node.textContent.replace(/\s+/g, ' ').trim();
  const walk = (el, last) =>
    [...el.childNodes].forEach((n, i, all) => {
      const end = last && all.slice(i + 1).every((x) => !x.textContent.trim());
      if (n.nodeType !== 3) return n.nodeName !== 'BR' && walk(n, end);
      const words = n.textContent.split(/\s+/);
      const html = words.map((w, j) => (w ? letterBox(end && j === words.length - 1 ? w.replace(/\.$/, '') : w, end && j === words.length - 1 && w.endsWith('.')) : '')).join(' ');
      const box = document.createElement('span');
      box.innerHTML = html;
      n.replaceWith(...box.childNodes);
      return undefined;
    });
  walk(node, true);
  // a full stop that stands alone after an inner tag belongs to the word before it
  const boxes = [...node.querySelectorAll('.lt-word')];
  const lone = boxes[boxes.length - 1];
  if (boxes.length > 1 && lone.children.length === 1 && lone.querySelector('.lt-stop')) {
    boxes[boxes.length - 2].append(lone.firstElementChild);
    lone.remove();
  }
  const show = document.createElement('span');
  show.className = 'lt';
  show.setAttribute('aria-hidden', 'true');
  show.append(...node.childNodes);
  const plain = document.createElement('span');
  plain.className = 'visually-hidden';
  plain.textContent = text;
  node.append(plain, show);
  return show;
}
const spot = (el, box) => {
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
};
const fontsReady = () => Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 700))]);

/* ── 1. Opening: a signal runs through the headline. The letters come up as
      the spikes of a muscle signal and settle into words; the signal itself
      stays as the full stop. Plays once. ─────────────────────────────────── */
function initSignal() {
  const title = document.getElementById('hero-title');
  if (!title) return;
  const root = document.documentElement;
  const box = toLetters(title);
  const done = () => root.classList.remove('is-opening', 'will-open');
  // index.html keeps the headline back for this; once it has been shown as plain text, leave it
  if (reducedMotion || window.scrollY > 200 || !root.classList.contains('will-open')) return done();
  const letters = [...box.querySelectorAll('b')];
  const stop = box.querySelector('.lt-stop');
  const beam = document.createElement('i');
  beam.className = 'sg-beam';
  box.append(beam);
  root.classList.add('is-opening');
  root.classList.remove('will-open');
  const small = window.matchMedia('(max-width: 680px)').matches;
  const RUN = small ? 2.5 : 1.35; // seconds from the first letter to the last
  const END = RUN + (small ? 1.7 : 1.1);
  const [tall, calm, wave] = small ? [2.1, 4.4, 8.5] : [1.25, 7.5, 13]; // height of the spikes, and how they settle

  // a phone is still putting the page together: wait for that, then for the eye
  const settled = small ? Promise.race([new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true }))), new Promise((r) => setTimeout(r, 2500))]).then(() => new Promise((r) => setTimeout(r, 350))) : Promise.resolve();
  Promise.all([fontsReady(), settled]).then(() => {
    const frame = box.getBoundingClientRect();
    const em = parseFloat(getComputedStyle(title).fontSize);
    // lines of the headline as the screen shows them
    const lines = [];
    const at = letters.map((b) => {
      const r = b.getBoundingClientRect();
      const x = r.left - frame.left;
      const y = r.top - frame.top;
      let l = lines[lines.length - 1];
      if (!l || Math.abs(l.y - y) > em * 0.5) lines.push((l = { y, x0: x, x1: x, before: l ? l.before + l.x1 - l.x0 : 0 }));
      l.x1 = x + r.width;
      return [l, x + r.width / 2];
    });
    const long = lines[lines.length - 1].before + lines[lines.length - 1].x1 - lines[lines.length - 1].x0;
    const due = at.map(([l, x]) => ((l.before + x - l.x0) / long) * RUN);
    const [sx, sy] = spot(stop.firstElementChild, frame);
    let from = 0;
    requestAnimationFrame(function step(ms) {
      from = from || ms;
      const t = (ms - from) / 1000;
      letters.forEach((b, i) => {
        if (b === stop) return;
        const u = t - due[i];
        if (u < -0.2) {
          b.style.opacity = 0;
          return;
        }
        const spike = 0.35 + tall * Math.abs(Math.sin(i * 2.39 + t * (small ? 15 : 21))); // the height of this spike
        const q = u < 0.03 ? 0 : 1 - Math.exp(-calm * (u - 0.03)) * Math.cos(wave * (u - 0.03));
        b.style.opacity = 1;
        b.style.transform = q > 0.999 && u > 0.8 ? '' : `scale(${(0.1 + 0.9 * q).toFixed(3)}, ${(spike + (1 - spike) * clamp(q, 0, 1.1)).toFixed(3)})`;
        b.classList.toggle('is-spike', q < 0.35);
      });
      // the signal: along each line, then one hop to its place
      if (t < RUN) {
        const s = (t / RUN) * long;
        const l = lines.filter((k) => k.before <= s).pop();
        beam.style.transform = `translate(${(l.x0 + s - l.before).toFixed(1)}px, ${(l.y + em * 0.62).toFixed(1)}px)`;
        beam.style.opacity = clamp(t / 0.1);
      } else {
        const l = lines[lines.length - 1];
        const q = clamp((t - RUN) / 0.42);
        const y0 = l.y + em * 0.62;
        const fall = t - RUN - 0.42;
        const bounce = fall > 0 ? em * 0.22 * Math.abs(Math.sin(fall * 9)) * Math.exp(-6 * fall) : 0;
        beam.style.transform = `translate(${(l.x1 + (sx - l.x1) * q).toFixed(1)}px, ${(y0 + (sy - y0) * q - em * 0.9 * 4 * q * (1 - q) - bounce).toFixed(1)}px)`;
        beam.classList.add('is-ball');
      }
      if (t < END) return void requestAnimationFrame(step);
      letters.forEach((b) => b.removeAttribute('style'));
      beam.remove();
      return done();
    });
  });
}

/* ── 2. Philosophy: one dot carries the thought from line to line. Where it
      lands it becomes the full stop and the line does what it says: the
      complex falls into order, the invisible shows, the freedom to move
      moves, and expanding expands. ───────────────────────────────────────── */
function initFlow() {
  const list = document.getElementById('philosophy-list');
  if (!list) return;
  const rows = [...list.children].map((li) => {
    const box = toLetters(li.firstElementChild);
    return { li, stop: box.querySelector('.lt-stop'), letters: [...box.querySelectorAll('b:not(.lt-stop)')], words: [...box.querySelectorAll('.lt-word')] };
  });
  if (reducedMotion || !('IntersectionObserver' in window)) return;
  const HOP = 0.78;
  const lands = rows.map((_, i) => 0.6 + i * HOP);
  const END = lands[lands.length - 1] + 1.6;
  const ball = document.createElement('i');
  ball.className = 'flow-ball';
  const trail = Array.from({ length: (rows.length - 1) * 7 }, () => {
    const d = document.createElement('i');
    d.className = 'flow-step';
    return d;
  });
  const layer = document.createElement('li');
  layer.className = 'flow-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.append(...trail, ball);
  list.append(layer);
  list.classList.add('fx-flow');
  let em = 50;
  let spots = [];
  let run = 0;
  const pick = (r, ...names) => r.words.filter((w) => names.includes(w.textContent)).flatMap((w) => [...w.querySelectorAll('b:not(.lt-stop)')]);
  const [tangle, hidden, free, wide] = [pick(rows[0], 'complex'), pick(rows[1], 'invisible'), pick(rows[2], 'freedom', 'to', 'move'), pick(rows[3], 'Expanding')];
  const rest3 = rows[3].words.slice(1);
  hidden.forEach((b) => b.classList.add('is-hidden'));
  const DY = [-0.42, 0.36, -0.2, 0.5, -0.4, 0.28, -0.5];
  const DX = [0.2, -0.16, 0.24, -0.2, 0.18, -0.24, 0.12];

  function measure() {
    const frame = list.getBoundingClientRect();
    em = parseFloat(getComputedStyle(rows[0].li).fontSize);
    spots = rows.map((r) => spot(r.stop.firstElementChild, frame));
    trail.forEach((d, n) => {
      const i = Math.floor(n / 7);
      const [x, y] = arc(i, ((n % 7) + 1) / 8);
      d.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
  }
  /** Where the dot is on its way from line i to the next */
  const arc = (i, q) => {
    const [a, b] = [spots[i], spots[i + 1]];
    return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - em * 0.75 * 4 * q * (1 - q)];
  };
  const act = [
    // complex: a tangle that falls into order
    (u) => {
      const k = u < 0.1 ? u / 0.1 : Math.exp(-4.6 * (u - 0.1)) * Math.cos(5 * (u - 0.1));
      tangle.forEach((b, j) => (b.style.transform = u > 1.4 ? '' : `translate(${(DX[j % 7] * k * em).toFixed(1)}px, ${(DY[j % 7] * k * em).toFixed(1)}px) rotate(${(DX[j % 7] * k * 130).toFixed(1)}deg)`));
    },
    // invisible: shows letter by letter
    (u) => hidden.forEach((b, j) => b.classList.toggle('is-hidden', u < 0.1 + j * 0.075)),
    // the freedom to move: a wave that runs ahead
    (u) =>
      free.forEach((b, j) => {
        const v = u - j * 0.04;
        const s = v <= 0 || u > 1.5 ? 0 : Math.exp(-3.4 * v) * Math.sin(9 * v);
        b.style.transform = s ? `translate(${(0.12 * s * em).toFixed(1)}px, ${(-0.34 * s * em).toFixed(1)}px) rotate(${(7 * s).toFixed(1)}deg)` : '';
      }),
    // expanding: the letters make room, and the rest of the line moves along
    (u) => {
      const k = u > 1.5 ? 0 : Math.exp(-2.8 * u) * Math.sin(6.4 * u) * 1.25;
      wide.forEach((b, j) => (b.style.transform = k ? `translateX(${(0.055 * j * k * em).toFixed(1)}px)` : ''));
      const same = (w) => Math.abs(w.offsetTop - rows[3].words[0].offsetTop) < em * 0.3;
      rest3.forEach((w) => (w.style.transform = k && same(w) ? `translateX(${(0.055 * wide.length * k * em).toFixed(1)}px)` : ''));
    },
  ];
  function pose(t) {
    rows.forEach((r, i) => {
      const u = t - lands[i];
      r.li.classList.toggle('is-lit', u >= 0);
      if (u >= 0) act[i](u);
      r.stop.classList.toggle('has-dot', u >= 0 && (i < rows.length - 1 ? t > lands[i] + 0.12 : true));
    });
    // the way the dot came stays for a moment
    trail.forEach((d, n) => {
      const since = t - lands[Math.floor(n / 7)] - 0.12 - (((n % 7) + 1) / 8) * (HOP - 0.12);
      d.classList.toggle('is-on', since > 0 && since < 0.9);
    });
    const n = lands.filter((at) => at <= t).length;
    let [x, y] = spots[Math.max(0, n - 1)];
    let flat = 0;
    if (!n) y = spots[0][1] - em * 2.2 * (1 - (t / lands[0]) ** 2);
    else {
      const dt = t - lands[n - 1];
      if (n < rows.length && dt > 0.12) [x, y] = arc(n - 1, (dt - 0.12) / (HOP - 0.12));
      else if (n < rows.length) flat = Math.sin((Math.PI * dt) / 0.12);
      else y -= em * 0.32 * Math.abs(Math.sin(dt * 7.5)) * Math.exp(-4.4 * dt);
    }
    ball.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1 + 0.35 * flat).toFixed(2)}, ${(1 - 0.35 * flat).toFixed(2)})`;
    ball.style.opacity = clamp(t / 0.15);
  }
  const clear = () => {
    [...tangle, ...free, ...wide, ...rest3].forEach((b) => (b.style.transform = ''));
  };
  function wait() {
    run += 1;
    clear();
    list.classList.remove('is-moving');
    rows.forEach((r) => {
      r.li.classList.remove('is-lit');
      r.stop.classList.remove('has-dot');
    });
    hidden.forEach((b) => b.classList.add('is-hidden'));
    trail.forEach((d) => d.classList.remove('is-on'));
    ball.style.opacity = 0;
  }
  function rest() {
    run += 1;
    clear();
    measure();
    list.classList.remove('is-moving');
    rows.forEach((r) => {
      r.li.classList.add('is-lit');
      r.stop.classList.add('has-dot');
    });
    hidden.forEach((b) => b.classList.remove('is-hidden'));
    trail.forEach((d) => d.classList.remove('is-on'));
    ball.style.opacity = 0;
  }
  function play() {
    wait();
    measure();
    list.classList.add('is-moving');
    const mine = run;
    let from = 0;
    requestAnimationFrame(function step(ms) {
      if (mine !== run) return;
      from = from || ms;
      const t = (ms - from) / 1000;
      if (t > END) return void rest();
      pose(t);
      requestAnimationFrame(step);
    });
  }
  let state = 'out';
  new IntersectionObserver(
    ([e]) => {
      if (e.intersectionRatio >= 0.72 || (e.isIntersecting && e.intersectionRect.height > window.innerHeight * 0.6)) {
        if (state !== 'played') play();
        state = 'played';
      } else if (!e.isIntersecting && state !== 'out') {
        state = 'out';
        wait();
      }
    },
    { threshold: [0, 0.4, 0.55, 0.72, 0.9] }
  ).observe(list);
  list.addEventListener('click', play);
  reshaped.push(() => state === 'played' && rest());
  wait();
}

/* ── 3. Gaps: the first words stand there with an empty place beside each.
      Once all of them are on screen, the missing words come in together, and
      each finds its place in its own way: out of line, too small, too far
      away. ───────────────────────────────────────────────────────────────── */
function initGaps() {
  const list = document.getElementById('gap-list');
  if (!list) return () => {};
  const rows = [...list.querySelectorAll('.gap')].map((el) => ({ el, effect: el.dataset.effect, to: el.querySelector('.gap-to'), b: [...el.querySelectorAll('.gap-to b')], run: 0, on: false }));
  if (reducedMotion) return () => {};
  const smooth = (t) => t * t * (3 - 2 * t);
  // overshoots a little, like a hand finding its place
  const settle = (t) => (t >= 1 ? 0 : Math.exp(-4.2 * t) * Math.cos(6.6 * t) * (1 - t));
  const turn = (q, i, n, spread = 0.5) => clamp(q * (1 + spread) - (i / Math.max(1, n - 1)) * spread);
  const DY = [-0.75, 0.6, -0.4, 0.85, -0.7, 0.45, -0.9, 0.55];
  const DX = [0.1, -0.14, 0.18, -0.06, 0.2, -0.14, 0.08, 0.18];
  const DS = [0.34, -0.3, 0.46, -0.24, 0.28, -0.36, 0.4, -0.28];
  const LONG = 1.25; // seconds
  let em = 60;
  list.classList.add('fx-gaps');
  function measure() {
    rows.forEach((r) => {
      r.b.forEach((x) => (x.style.transform = ''));
      r.w = r.b.map((x) => x.offsetWidth);
      r.room = r.el.getBoundingClientRect().right - r.to.getBoundingClientRect().right;
      em = parseFloat(getComputedStyle(r.to).fontSize);
    });
  }
  function paint(r, q) {
    r.to.style.opacity = clamp(q * 7);
    if (r.effect === 'line') {
      // Movement: every letter off the line and off its size
      r.b.forEach((x, i) => {
        const k = settle(turn(q, i, r.b.length));
        x.style.transform = `translate(${(DX[i % 8] * k * em).toFixed(1)}px, ${(DY[i % 8] * k * em).toFixed(1)}px) rotate(${(DX[i % 8] * k * 90).toFixed(1)}deg) scale(${(1 + DS[i % 8] * k).toFixed(3)})`;
      });
    } else if (r.effect === 'size') {
      // Engagement: hardly there, then full size
      let at = 0;
      r.b.forEach((x, i) => {
        const v = turn(q, i, r.b.length, 0.8);
        const s = 1 - 0.84 * (1 - smooth(v)) + 0.16 * Math.sin(Math.PI * v) * v;
        x.style.transform = `translateX(${at.toFixed(1)}px) scale(${s.toFixed(3)})`;
        at += r.w[i] * (s - 1);
      });
    } else {
      // Daily life: far away and small, then within reach
      const SMALL = 0.5;
      const far = Math.max(em * 1.6, r.room);
      let at = 0;
      r.b.forEach((x, i) => {
        const k = 1 - smooth(turn(q, i, r.b.length, 0.35));
        x.style.transform = `translateX(${(far * k + at).toFixed(1)}px) scale(${(1 - SMALL * k).toFixed(3)})`;
        at -= r.w[i] * SMALL * k;
      });
    }
    r.el.classList.toggle('is-closed', q > 0.35);
  }
  const empty = (r) => {
    r.run += 1;
    r.on = false;
    r.to.style.opacity = 0;
    r.el.classList.remove('is-closed');
  };
  const close = (r, wait) => {
    r.on = true;
    r.run += 1;
    const mine = r.run;
    let from = 0;
    requestAnimationFrame(function step(ms) {
      if (mine !== r.run) return;
      from = from || ms + wait * 1000;
      const q = clamp((ms - from) / 1000 / LONG);
      if (ms >= from) paint(r, q);
      if (q < 1) requestAnimationFrame(step);
      else r.b.forEach((x) => (x.style.transform = ''));
    });
  };
  const play = () => rows.forEach((r, i) => close(r, i * 0.14));
  rows.forEach((r) => {
    empty(r);
    r.to.addEventListener('click', play);
  });
  measure();
  document.fonts?.ready.then(measure);
  reshaped.push(() => {
    rows.forEach((r) => (r.run += 1));
    measure();
    rows.forEach((r) => (r.on ? paint(r, 1) : empty(r)));
  });
  return () => {
    const vh = screenH;
    const view = list.getBoundingClientRect();
    if (view.bottom < 0 || view.top > vh) return void rows.forEach((r) => r.on && empty(r));
    const name = rows.map((r) => r.to.getBoundingClientRect());
    if (name[2].bottom - name[0].top < vh - 110) {
      // the third one has come on screen: all of them together
      if (name[2].bottom < vh - 8 && !rows[0].on) play();
    } else rows.forEach((r, i) => !r.on && name[i].bottom < vh * 0.88 && close(r, 0)); // a very low screen
    return undefined;
  };
}

/* ── 3. Moving figures: hold, then release ─────────────────────────────────
   A figure reaches its place and stays there while the scroll drives it. Just
   before it is finished the page is let go again. A figure with a round (see
   scripts/figures-info.js) plays by itself and scrolls along with the page. */
const LEAD = 0.18; // starts this much of a screen before it reaches its place
const DONE = 0.93; // finished at this share of the hold
const smoothTo = (now, goal) => now + (goal - now) * 0.16;

/** How far a figure is, t seconds into its round */
function inRound(round, t) {
  const [long, end] = round[round.length - 1];
  const s = end > 1 ? t % long : Math.min(t, long);
  const i = round.findIndex(([at]) => at > s);
  if (i < 1) return end;
  const [[a, from], [b, to]] = [round[i - 1], round[i]];
  return from + ((to - from) * (s - a)) / (b - a);
}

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
  const { width, height } = box.querySelector('[data-scene]').viewBox.baseVal;
  const room = screenH - bar - 16;
  pic.style.maxWidth = '';
  if (!box.offsetHeight) return;
  for (let i = 0; i < 3; i += 1) {
    const rest = box.offsetHeight - pic.getBoundingClientRect().height;
    pic.style.maxWidth = `${Math.floor(Math.max(250, ((room - rest) * width) / height))}px`;
  }
  // no room at all, such as a phone on its side: scroll past it as usual
  track.classList.toggle('is-free', box.offsetHeight > screenH - bar - 8);
}

function initFigures(loopNodes) {
  let items = [];
  let steps = null; // figures that go step by step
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

  // Figures that play by themselves: only while on screen, and they can be paused
  function goLive(it) {
    let on = false;
    let seen = false; // enough of it to follow: the round begins
    let paused = false;
    let time = 4.35;
    let into = 0; // seconds into the round
    let last = 0;
    const tick = (ms) => {
      if (!on || paused) return;
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0;
      time += dt;
      last = ms;
      if (seen) into += dt;
      it.api.live(time, dt, inRound(it.round, into));
      requestAnimationFrame(tick);
    };
    const start = () => {
      last = 0;
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(
      ([e]) => {
        const was = on;
        on = e.isIntersecting;
        seen = on && (seen || e.intersectionRatio > 0.5 || e.intersectionRect.height > screenH * 0.5);
        if (on && !was) {
          into = 0; // from the beginning for whoever comes, or comes back
          start();
        }
        if (!on && sound) hear(false); // nobody is looking any more
      },
      { threshold: [0, 0.25, 0.4, 0.51, 0.7] }
    ).observe(it.box);
    const loud = it.track.querySelector('.fig-sound');
    let sound = false;
    const hear = (v) => {
      sound = v;
      it.api.sound(v);
      loud.textContent = v ? 'Sound off' : 'Sound on';
      loud.setAttribute('aria-pressed', String(v));
    };
    loud?.addEventListener('click', () => hear(!sound));
    const btn = it.track.querySelector('.fig-pause:not(.fig-sound)');
    btn?.addEventListener('click', () => {
      paused = !paused;
      btn.textContent = paused ? 'Play' : 'Pause';
      btn.setAttribute('aria-pressed', String(paused));
      if (!paused) start();
    });
  }

  function update() {
    items.forEach((it) => {
      if (it.round || !it.box.offsetHeight) return;
      const { top, bottom } = it.track.getBoundingClientRect();
      it.near = top < screenH * 1.4 && bottom > screenH * -0.4;
      if (it.api.stops) {
        steps.update(it);
      } else if (it.track.classList.contains('is-free')) {
        const r = it.box.getBoundingClientRect();
        it.goal = clamp((screenH * 0.85 - r.top) / Math.max(1, r.height - 40));
      } else it.goal = hold(it.track, it.box, it.bar);
    });
    if (!running) {
      running = true;
      requestAnimationFrame(glide);
    }
  }

  Promise.all([import('./figures.js?v=20261231c'), import('./cards.js?v=20261231c')]).then(([{ SCENES }, { THUMBS }]) => {
    document.querySelectorAll('[data-thumb]').forEach((svg) => (svg.innerHTML = (THUMBS[svg.dataset.thumb] || THUMBS.paper)()));
    const list = document.getElementById('pub-list');
    const wait = list ? [...list.querySelectorAll('[data-src]')] : [];
    if (wait.length) whenNear(list, () => wait.forEach((n) => n.setAttribute('href', n.dataset.src)));
    items = [...document.querySelectorAll('.fig-track')].map((track) => {
      const svg = track.querySelector('[data-scene]');
      const scene = SCENES[svg.dataset.scene];
      svg.innerHTML = scene.body(loopNodes);
      const box = track.querySelector('.paper-figure, .fig-hold');
      // pictures come in only when the reader gets near
      const late = [...svg.querySelectorAll('[data-src]')];
      if (late.length) whenNear(track, () => late.forEach((n) => n.setAttribute('href', n.dataset.src)));
      // research figures sit below the Measure / Build / Test bar
      const round = track.dataset.round && JSON.parse(track.dataset.round);
      const it = { track, box, round, bar: box.classList.contains('paper-figure') ? 128 : 72, api: scene.init(svg), now: 0, goal: round ? 0 : 1 };
      if (it.api.stops) {
        it.goal = 0;
        if (reducedMotion && !it.api.told) it.api.finish();
        else it.api.step(-1);
      } else apply(it, reducedMotion ? 1 : 0);
      return it;
    });
    document.documentElement.classList.add('figures-ready');
    if (reducedMotion) {
      // pictures that stand still; only a story goes on step by step
      const still = items.filter((it) => !it.api.told);
      still.forEach((it) => it.track.querySelectorAll('[data-stop]').forEach((b) => b.addEventListener('click', () => it.api.step(+b.dataset.stop))));
      const refit = () => still.forEach(fit);
      reshaped.push(refit);
      refit();
      items = items.filter((it) => it.api.told);
      items.forEach((it) => it.track.classList.add('is-told'));
    }
    if (!reducedMotion) items.filter((it) => it.round).forEach(goLive);
    steps = initSteps(items.filter((it) => it.api.stops), () => screenH);
    const refit = () => {
      items.forEach((it) => {
        fit(it);
        if (!it.api.stops || !it.box.offsetHeight) return;
        hold(it.track, it.box, it.bar);
        steps.place(it);
      });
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

/* ── 8. Rail: a dot for every part of the page; the part being read is a pill
      that fills up. Under the pointer it opens like a dock. ────────────── */
function initRail() {
  const PARTS = [
    ['top', 'Top'],
    ['story', 'Story'],
    ['about', 'Philosophy'],
    ['gaps', 'Gaps'],
    ['research', 'Research'],
    ['prog-measure', 'Measure', true],
    ['prog-build', 'Build', true],
    ['prog-test', 'Test', true],
    ['journey', 'Journey'],
    ['vision', 'Vision'],
    ['publications', 'Publications'],
    ['support', 'Projects'],
    ['contact', 'Contact'],
  ].filter(([id]) => document.getElementById(id));
  const rail = document.createElement('div');
  rail.className = 'rail';
  rail.setAttribute('aria-hidden', 'true'); // the menu above says the same to a screen reader
  rail.innerHTML = PARTS.map(([, name, sub]) => `<button type="button" tabindex="-1" class="rail-stop${sub ? ' is-sub' : ''}"><i class="rail-mark"></i><span class="rail-name">${name}</span></button>`).join('');
  document.body.append(rail);
  const stops = [...rail.children];
  const darks = ['contact', 'vision-panel'].map((id) => document.getElementById(id)).filter(Boolean);
  let marks = [];
  let long = 0;
  let now = -1;
  function measure() {
    long = document.documentElement.scrollHeight - window.innerHeight;
    marks = PARTS.map(([id]) => (id === 'top' ? 0 : Math.min(long, pageTop(document.getElementById(id)) - 80)));
    now = -1;
  }
  const goTo = (i, behavior) => window.scrollTo({ top: marks[i] + (i ? 1 : 0), behavior });
  const nearest = (y) =>
    stops.reduce((best, s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - y);
      return d < best[0] ? [d, i] : best;
    }, [Infinity, 0])[1];
  // the dock: what is under the pointer swells, its neighbours a little
  const swell = (y) => {
    const near = nearest(y);
    stops.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = (r.top + r.height / 2 - y) / 30;
      s.style.setProperty('--mag', reducedMotion ? 0 : Math.exp(-d * d).toFixed(3));
      s.classList.toggle('is-near', i === near);
    });
  };
  let held = -1;
  rail.addEventListener('pointerenter', () => rail.classList.add('is-over'));
  rail.addEventListener('pointermove', (e) => {
    swell(e.clientY);
    const n = nearest(e.clientY);
    if (held >= 0 && e.buttons && n !== held) goTo((held = n), reducedMotion ? 'instant' : 'smooth');
  });
  rail.addEventListener('pointerdown', (e) => {
    held = nearest(e.clientY);
    goTo(held, reducedMotion ? 'instant' : 'smooth');
  });
  ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => (held = -1)));
  rail.addEventListener('pointerleave', () => {
    rail.classList.remove('is-over');
    stops.forEach((s) => {
      s.style.setProperty('--mag', 0);
      s.classList.remove('is-near');
    });
  });
  reshaped.push(measure);
  return function update() {
    if (!rail.offsetHeight) return;
    if (long !== document.documentElement.scrollHeight - window.innerHeight) measure();
    const y = window.scrollY;
    const n = marks.reduce((k, m, i) => (m <= y + 2 ? i : k), 0);
    const end = n + 1 < marks.length ? marks[n + 1] : long;
    const [from, at, to] = [marks[n], y, end].map(storyAt);
    stops[n].style.setProperty('--read', to > from ? clamp((at - from) / (to - from)).toFixed(3) : 1);
    if (n !== now) {
      now = n;
      stops.forEach((s, i) => {
        s.classList.toggle('is-now', i === n);
        s.classList.toggle('is-read', i < n);
        if (i !== n) s.style.setProperty('--read', 0);
      });
    }
    const [x, night] = [rail.getBoundingClientRect(), darks.map((d) => d.getBoundingClientRect())];
    stops.forEach((s, i) => {
      const mid = x.top + ((i + 0.5) / stops.length) * x.height;
      s.classList.toggle('on-dark', night.some((r) => r.left < x.left + 18 && r.width && mid > r.top && mid < r.bottom));
    });
  };
}

export function initFX(loopNodes) {
  readScreen();
  window.addEventListener('resize', readScreen);
  const updates = [];
  if (FX.signal) initSignal();
  if (FX.flow) initFlow();
  updates.push(initGaps());
  updates.push(initFigures(loopNodes));
  if (FX.journeyDots) updates.push(initJourneyDots());
  if (FX.visionExpand) updates.push(initVisionExpand());
  if (FX.visionLetters) initVisionLetters();
  if (FX.rail) updates.push(initRail());
  return () => updates.forEach((u) => u());
}
