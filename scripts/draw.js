/**
 * Shared drawing helpers for the moving figures: colours, easing, SVG text and
 * paths, and the four-bar linkage solver.
 */
export const INK = '#0b0d12';
export const SEC = '#4a5160';
export const MUTED = '#7b8494';
export const GRID = '#d5dbe4';
export const BLUE = '#1f5fbf';
export const RED = '#c43d3d';
export const GREEN = '#17804a';
/** The person and what is inside, the same in every figure */
export const TONE = {
  body: '#f2f5fa', line: '#aebccf', bone: '#fff', boneL: '#c6d0de',
  nerve: '#cfa33a', nerveL: '#e3c988', cord: '#f6e3ab', cordL: '#b98f2c',
  mus: '#f9ebe8', musL: '#e2b8b1', bi: '#e78f86', biL: '#ad4036', ten: '#fdf6ec', tenL: '#b39a78',
};
/* [fill, shade, line] */
export const BRAIN = ['#f7f9fc', '#e3e9f2', '#7f90a9'];
export const VIVID = [
  ['#e0655e', '#c43d3d', '#7d1f1f'],
  ['#5b8fdc', '#1f5fbf', '#12397a'],
  ['#4cab78', '#17804a', '#0b4d2b'],
];

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (t) => t * t * (3 - 2 * t);
export const seg = (p, a, b) => smooth(clamp((p - a) / (b - a)));
export const lin = (p, a, b) => clamp((p - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rad = (d) => (d * Math.PI) / 180;
export const f1 = (n) => n.toFixed(1);
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

export const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
export const show = (el, v) => (el.style.opacity = v);
export const poly = (pts) => `M${pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}`;
export const parts = (svg) => {
  const o = {};
  svg.querySelectorAll('[data-k]').forEach((e) => (o[e.dataset.k] = e));
  return o;
};
/** Phones show the figures small: labels are drawn a little larger there */
export const TYPE = window.matchMedia('(max-width: 680px)').matches ? 1.15 : 1;
export const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${f1((o.size || 17) * (o.fixed ? 1 : TYPE))}" font-weight="${o.w || 500}" fill="${o.c || SEC}" text-anchor="${
    o.a || 'middle'
  }"${o.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="5" stroke-linejoin="round"' : ''}${o.k ? ` data-k="${o.k}"` : ''}>${s}</text>`;
export const mixer = (a, b) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [A, B] = [h(a), h(b)];
  return (k) => `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
};
/** One path: line colour, width, fill */
export const line = (d, c, w, fill = 'none', more = '') => `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
/** A shape from art.js in flat tones; c: body, shade, dark side, line */
export const layers = (p, c) => p.map((d, i) => (d ? `<path d="${d}" fill="${c[i]}"/>` : '')).join('');
/** A brain from art.js; `under` goes between the surface and its lines */
export const brain = (p, at = '', under = '') =>
  `<g${at ? ` transform="${at}"` : ''}><path d="${p[0]}" fill="${BRAIN[0]}"/><path d="${p[1]}" fill="${BRAIN[1]}"/>${under}<path d="${p[2]}" fill="${BRAIN[2]}"/></g>`;
/** The colour scale of the brain maps: right end x, baseline y, bar width */
export const scale = (x, y, w, id) =>
  `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset="0.3" stop-color="#ffc862"/><stop offset="0.55" stop-color="#f79634"/><stop offset="0.8" stop-color="#d54a24"/><stop offset="1" stop-color="#760e14"/></linearGradient>
    <rect x="${x - w}" y="${y - 11}" width="${w}" height="11" rx="5.500" fill="url(#${id})"/>${t(f1(x - w - 8), y, 'Activation', { a: 'end', size: 15 })}`;
/** Fades a drawing out toward one side */
export const fade = (id, x1, y1, x2, y2, box) =>
  `<linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
   <mask id="${id}" maskUnits="userSpaceOnUse" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="url(#${id}-g)"/></mask>`;
export const along = (path) => {
  const len = path.getTotalLength();
  return (v) => path.getPointAtLength(len * clamp(v));
};
export const draw = (path, v) => {
  path.style.strokeDasharray = '1';
  path.style.strokeDashoffset = String(1 - v);
};

/**
 * Plays a short clip once. render(s) draws the moment s seconds in; without motion only the last moment is shown.
 * play(Infinity, still) goes on until something else is asked for, but rests while `el` is off the screen;
 * without motion it shows the moment `still`.
 */
export function player(render, el) {
  let from = 0;
  let length = 0;
  let raf = 0;
  let held = -1; // seconds in, while an endless clip rests
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const step = (now) => {
    const s = Math.min(length, (now - from) / 1000);
    raf = s < length ? requestAnimationFrame(step) : 0;
    render(s);
  };
  const halt = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    held = -1;
  };
  if (el)
    new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && raf && length === Infinity) {
        const s = (performance.now() - from) / 1000;
        halt();
        held = s;
      } else if (e.isIntersecting && held >= 0) {
        from = performance.now() - held * 1000;
        held = -1;
        raf = requestAnimationFrame(step);
      }
    }).observe(el);
  const end = (s) => {
    halt();
    render(s);
  };
  return {
    play(seconds, moment = seconds) {
      length = seconds;
      if (still.matches) return end(moment);
      halt();
      from = performance.now();
      raf = requestAnimationFrame(step);
      return undefined;
    },
    end,
    stop: halt,
  };
}

/** A fading line behind a moving point: markup, then its shape from now (first) to the past (last) */
export const tail = (k, c, n = 16, w = 7) =>
  `<g fill="none" stroke="${c}">${Array.from({ length: n }, (_, i) => `<path data-k="${k}${i}" stroke-width="${f1(w * (1 - i / n) ** 0.8 + 0.6)}" stroke-opacity="${(0.75 * (1 - i / n) ** 1.5).toFixed(2)}"/>`).join('')}</g>`;
export const drawTail = (o, k, pts, v = 1) => {
  for (let i = 0; o[k + i]; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const still = !b || v <= 0 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
    o[k + i].setAttribute('d', still ? '' : poly([a, b]));
    show(o[k + i], v);
  }
};

/** A picture that is fetched only when the reader comes near (fx.js fills in the address) */
export const pic = (name, x, y, w, h, more = '') => `<image data-src="assets/figures/people/${name}.webp" x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`;
/** The medication: a capsule, w wide, its middle at 0 0 */
export const PILL = (w, more = '') => pic('pill', f1(-w / 2), f1((-w / 2) * 0.695), w, f1(w * 0.695), more);
/** Calls back once, when an element is about to come on screen */
export const whenNear = (el, fn) => {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      fn();
    },
    { rootMargin: '1400px 0px' }
  );
  io.observe(el);
};
/** Loads pictures; ready(images) once every one of them can be drawn */
export const pictures = (names, ready) =>
  Promise.all(
    names.map(
      (n) =>
        new Promise((done) => {
          const im = new Image();
          im.decoding = 'async';
          im.onload = im.onerror = () => done(im);
          im.src = `assets/figures/people/${n}.webp`;
        })
    )
  ).then(ready);
/** A canvas behind the svg in the same drawing units; paint(ctx, pixels per unit) runs when the size changes */
export function backdrop(svg, paint) {
  const { x, y, width: w, height: h } = svg.viewBox.baseVal;
  const wrap = document.createElement('div');
  wrap.className = 'fig-stage';
  const canvas = document.createElement('canvas');
  canvas.className = 'fig-solid';
  canvas.setAttribute('aria-hidden', 'true');
  svg.before(wrap);
  wrap.append(canvas, svg);
  const ctx = canvas.getContext('2d');
  const again = () => {
    const css = wrap.clientWidth;
    if (!css) return;
    const k = (css / w) * Math.min(2.5, window.devicePixelRatio || 1);
    const [W, H] = [Math.round(w * k), Math.round(h * k)];
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    ctx.setTransform(k, 0, 0, k, -x * k, -y * k);
    paint(ctx, k);
  };
  new ResizeObserver(again).observe(wrap);
  return again;
}
/** A soft light in one colour, to be laid over a dark picture */
const lamps = {};
export const lamp = (ctx, x, y, r, c, a = 1) => {
  if (a <= 0.004 || r <= 0) return;
  let l = lamps[c];
  if (!l) {
    l = lamps[c] = document.createElement('canvas');
    l.width = l.height = 128;
    const g = l.getContext('2d');
    const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    [[0, 'ff'], [0.12, 'e0'], [0.3, '78'], [0.6, '22'], [1, '00']].forEach(([at, o]) => q.addColorStop(at, c + o));
    g.fillStyle = q;
    g.fillRect(0, 0, 128, 128);
  }
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(l, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
};

/* ── Planar four-bar: P–E is driven, Q–F follows, E–F is the coupler ───── */
export const rot = ([x, y], [cx, cy], d) => {
  const [dx, dy, a] = [x - cx, y - cy, rad(d)];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
export const ang = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
export const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
export function fourBar(P, E0, Q, F0) {
  const L = Math.hypot(F0[0] - E0[0], F0[1] - E0[1]);
  const R = Math.hypot(F0[0] - Q[0], F0[1] - Q[1]);
  const side = Math.sign((Q[0] - E0[0]) * (F0[1] - E0[1]) - (Q[1] - E0[1]) * (F0[0] - E0[0]));
  return (d) => {
    const E = rot(E0, P, d);
    const [vx, vy] = [Q[0] - E[0], Q[1] - E[1]];
    const D = Math.hypot(vx, vy);
    const a = (L * L - R * R + D * D) / (2 * D);
    const h = Math.sqrt(Math.max(0, L * L - a * a)) * side;
    const F = [E[0] + (vx * a - vy * h) / D, E[1] + (vy * a + vx * h) / D];
    return { E, F, r: wrap180(ang(E, F) - ang(E0, F0)), follow: wrap180(ang(Q, F) - ang(Q, F0)) };
  };
}
