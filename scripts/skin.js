/**
 * The tip of the tapper on the skin, cut open: how the real one looks (Chardon
 * 2014, Fig. 1): a short round cap, a collar, a force sensor, a steel shaft.
 * One drawing for every figure and picture that shows it. Lengths in mm; the
 * skin is y = 0, down is into the arm, x is measured from the middle of the tip.
 */
import { clamp, f1, set, show, RED } from './draw.js?v=20261224b';

export const TIP = { r: 7.5, cap: 25, collar: 29, sensor: 38, shaft: 75 };
export const TENDON = 11; // its depth at rest
const BONE = 27.5;

/** The dent: how deep the skin lies at x when the tip is d mm in */
const dent = (x, d, soft = 1) => {
  const s = Math.abs(x) - TIP.r;
  if (d <= 0) return 0;
  const round = 2.6 * Math.min(1, d / 5); // the edge of the cap
  if (s <= 0) return d - round * (Math.abs(x) / TIP.r) ** 7;
  return (d - round) * Math.exp(-((s / (3 + 0.2 * d) / soft) ** 1.05));
};
/** Middle of the tendon at x; tight: how much a pulling muscle straightens it */
const tendonAt = (x, d, tight = 0) => {
  const under = Math.max(0, d + 3.6 - TENDON) * (1 - 0.32 * tight);
  return TENDON + under * Math.exp(-((Math.abs(x) / 12.5) ** 2.1)) - 0.6 * tight;
};
const line = (pts) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}`;

/**
 * k: px per mm; half: how far it reaches to either side, in mm; top: room above the skin, in mm.
 * id: makes its colours unique on the page
 */
export function skinView({ id, k, half, top = 20, floor = 33, step = 0.8, labels = true, size = 15, bone = BONE }) {
  const xs = Array.from({ length: Math.ceil((half * 2) / step) + 1 }, (_, i) => -half + i * step);
  const P = (fn) => xs.map((x) => [x * k, fn(x) * k]);
  const close = (pts, y) => `${line(pts)}L${f1(half * k)} ${f1(y * k)}H${f1(-half * k)}Z`;
  const shapes = (d, tight) => {
    const skin = P((x) => dent(x, d));
    const back = P((x) => dent(x, d, 1.5) * 0.3 - 3.2);
    const fat = P((x) => dent(x, d) + 2.1);
    const deep = P((x) => Math.max(6.4 + dent(x, d, 1.25) * 0.55, Math.min(dent(x, d) + 3, tendonAt(x, d, tight) - 2.4)));
    const mid = P((x) => tendonAt(x, d, tight));
    return {
      back: `${line(back)}L${[...skin].reverse().map(([x, y]) => `${f1(x)} ${f1(y)}`).join('L')}Z`,
      flesh: close(skin, floor),
      fat: close(fat, floor),
      deep: close(deep, floor),
      edge: line(skin),
      tend: line(mid),
      fib1: line(mid.map(([x, y]) => [x, y - 0.75 * k])),
      fib2: line(mid.map(([x, y]) => [x, y + 0.75 * k])),
    };
  };
  const g = (n, c, more = 'x1="0" x2="1"') => `<linearGradient id="${id}${n}" ${more}>${c.map(([o, q]) => `<stop offset="${o}" stop-color="${q}"/>`).join('')}</linearGradient>`;
  const { r, cap, collar, sensor, shaft } = TIP;
  const rect = (a, b, w, fill, rx = 0.9) => `<rect x="${f1(-w * k)}" y="${f1(-b * k)}" width="${f1(w * 2 * k)}" height="${f1((b - a) * k)}" rx="${f1(rx * k)}" fill="url(#${id}${fill})"/>`;
  const tip = `${rect(sensor - 1, shaft, 3.4, 'st', 0.4)}${rect(collar - 0.6, sensor, 9.6, 'vi')}${rect(cap - 1, collar, 6.3, 'co', 0.6)}
    <path d="M${f1(-r * k)} ${f1(-cap * k)}V${f1(-4.6 * k)}C${f1(-r * k)} ${f1(-1.2 * k)} ${f1(-4.4 * k)} 0 0 0S${f1(r * k)} ${f1(-1.2 * k)} ${f1(r * k)} ${f1(-4.6 * k)}V${f1(-cap * k)}Z" fill="url(#${id}bk)"/>`;
  const name = (x, y, s) => `<text x="${f1(x * k)}" y="${f1(y * k)}" font-size="${size}" font-weight="600" fill="#6b4a3c" paint-order="stroke" stroke="#fff" stroke-opacity="0.75" stroke-width="3.500" stroke-linejoin="round">${s}</text>`;
  const at = (d, tight = 0) => {
    const s = shapes(d, tight);
    const own = (n) => `data-k="${id}-${n}"`;
    return `<defs>${g('bk', [[0, '#0c111a'], [0.2, '#2b3444'], [0.34, '#5a677c'], [0.5, '#273041'], [1, '#080c13']])}${g('co', [[0, '#b9c3d1'], [0.35, '#ffffff'], [1, '#a9b5c6']])}${g('vi', [[0, '#5c3aa3'], [0.3, '#b79be6'], [0.55, '#8a63d2'], [1, '#4d2f8e']])}${g('st', [[0, '#8d9aac'], [0.35, '#f7f9fc'], [1, '#7c899c']])}<radialGradient id="${id}ho"><stop offset="0" stop-color="${RED}"/><stop offset="0.45" stop-color="${RED}" stop-opacity="0.75"/><stop offset="1" stop-color="${RED}" stop-opacity="0"/></radialGradient>${g('sk', [[0, '#e9b49f'], [1, '#f6d3c4']], 'x1="0" y1="0" x2="0" y2="1"')}</defs>
      <path ${own('back')} d="${s.back}" fill="url(#${id}sk)"/>
      <path ${own('flesh')} d="${s.flesh}" fill="#e3a28b"/><path ${own('fat')} d="${s.fat}" fill="#fbe3bd"/><path ${own('deep')} d="${s.deep}" fill="#f0a89c"/>
      <path ${own('tend')} d="${s.tend}" fill="none" stroke="#c9b48c" stroke-width="${f1(4.7 * k)}"/><path ${own('ten2')} d="${s.tend}" fill="none" stroke="#fff6e2" stroke-width="${f1(4.1 * k)}"/><path ${own('fib1')} d="${s.fib1}" fill="none" stroke="#dcc79d" stroke-width="${f1(0.28 * k)}"/><path ${own('fib2')} d="${s.fib2}" fill="none" stroke="#dcc79d" stroke-width="${f1(0.28 * k)}"/>
      <path d="M${f1(-half * k)} ${f1((bone + 1) * k)}C${f1(-half * 0.4 * k)} ${f1((bone - 1.2) * k)} ${f1(half * 0.4 * k)} ${f1((bone - 1.2) * k)} ${f1(half * k)} ${f1((bone + 1) * k)}V${f1((floor + 8) * k)}H${f1(-half * k)}Z" fill="#fffdf8" stroke="#c4b8a4" stroke-width="${f1(0.45 * k)}"/>
      <circle ${own('hot')} r="${f1(17 * k)}" cy="${f1(tendonAt(0, d) * k)}" fill="url(#${id}ho)" opacity="0"/>
      <path ${own('edge')} d="${s.edge}" fill="none" stroke="#b8745a" stroke-width="${f1(0.5 * k)}" stroke-linejoin="round"/>
      <g ${own('tip')} transform="translate(0 ${f1(d * k)})">${tip}</g>
      ${labels ? `${name(-half + 1.6, 4.9, 'Skin')}${name(-half + 1.6, TENDON + 6.4, 'Tendon')}${name(-half + 1.6, bone + 5, 'Bone')}` : ''}`;
  };
  return {
    /** the drawing with the tip d mm in (negative: above the skin) */
    still: at,
    body: at(-6),
    /** where the tip's end is, px below the skin */
    y: (d) => d * k,
    /** d: depth; hit: the quick tap, 0 to 1; pull: the muscle pulls the tendon tight, 0 to 1; hot: glow */
    move(o, { d, hit = 0, pull = 0, hot = 0 }) {
      const deep = d + hit * 1 - pull * 1.7 * clamp(d / 12);
      const s = shapes(Math.max(0, deep), pull);
      ['back', 'flesh', 'fat', 'deep', 'edge', 'tend', 'fib1', 'fib2'].forEach((n) => o[`${id}-${n}`].setAttribute('d', s[n]));
      o[`${id}-ten2`].setAttribute('d', s.tend);
      set(o[`${id}-tip`], { transform: `translate(0 ${f1(deep * k)})` });
      set(o[`${id}-hot`], { cy: f1(tendonAt(0, Math.max(0, deep), pull) * k) });
      show(o[`${id}-hot`], (0.85 * hot).toFixed(2));
    },
  };
}
