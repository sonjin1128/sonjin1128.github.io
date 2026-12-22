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
/* [fill, shade, line] */
export const SKIN = ['#f3e2d8', '#e4cdbf', '#7a5f53'];
export const XRAY = ['#e6ebf2', '#cdd7e4', '#5f6f88'];
export const BRAIN = ['#f3f5f9', '#dbe2ec', '#8797ae'];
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
export const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size || 17}" font-weight="${o.w || 500}" fill="${o.c || SEC}" text-anchor="${
    o.a || 'middle'
  }"${o.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="5" stroke-linejoin="round"' : ''}${o.k ? ` data-k="${o.k}"` : ''}>${s}</text>`;
export const mixer = (a, b) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [A, B] = [h(a), h(b)];
  return (k) => `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
};
/** A drawing from art.js: fill, shade, line */
export const art = (p, { c = SKIN, k = '', at = '' } = {}) =>
  `<g${at ? ` transform="${at}"` : ''}${k ? ` data-k="${k}"` : ''}>${['f', 's', 'l']
    .map((n, i) => `<path${k ? ` data-k="${k}-${n}"` : ''} d="${p[i]}" fill="${c[i]}"/>`)
    .join('')}</g>`;
/** A drawing from art.js that carries its own colours */
export const flat = (p, { k = '', at = '' } = {}) =>
  `<g${at ? ` transform="${at}"` : ''}${k ? ` data-k="${k}"` : ''}>${p.map(([c, d]) => `<path d="${d}" fill="${c}"/>`).join('')}</g>`;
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
