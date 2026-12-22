/**
 * Moving figures. Each scene: body() returns SVG markup; init(svg) returns
 * { scroll(p), live(t) }. scroll(p): scroll progress 0..1. live(t): seconds.
 * - Numbers come from the cited paper.
 * - Linkages are solved from the pivot positions in the patent drawings.
 * - People, hands and brain come from data/art.js.
 * - Colour separates movements. Red, blue and green are the colours the VR
 *   game itself uses for its three gestures.
 */
import { ART } from '../data/art.js?v=20261222c';

const INK = '#0b0d12';
const SEC = '#4a5160';
const MUTED = '#8a93a3';
const GRID = '#d5dbe4';
const BLUE = '#1f5fbf';
const RED = '#c43d3d';
const GREEN = '#17804a';
/* [fill, shade, line] */
const SKIN = ['#e6ebf2', '#cdd7e4', '#5f6f88'];
const TINT = {
  blue: ['#8fb4ea', '#6f9cdd', '#1d4a8f'],
  red: ['#ee9f99', '#df7f79', '#8c2a2a'],
};
const VIVID = [
  ['#e0655e', '#c43d3d', '#7d1f1f'],
  ['#5b8fdc', '#1f5fbf', '#12397a'],
  ['#4cab78', '#17804a', '#0b4d2b'],
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const seg = (p, a, b) => smooth(clamp((p - a) / (b - a)));
const lin = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = (d) => (d * Math.PI) / 180;
const f1 = (n) => n.toFixed(1);
const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
const show = (el, v) => (el.style.opacity = v);
const poly = (pts) => `M${pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}`;

const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size || 16}" font-weight="${o.w || 500}" fill="${o.c || SEC}" text-anchor="${
    o.a || 'middle'
  }"${o.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="5" stroke-linejoin="round"' : ''}${o.k ? ` data-k="${o.k}"` : ''}>${s}</text>`;
const mixer = (a, b) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [A, B] = [h(a), h(b)];
  return (k) => `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
};
const parts = (svg) => {
  const o = {};
  svg.querySelectorAll('[data-k]').forEach((e) => (o[e.dataset.k] = e));
  return o;
};
/** A drawing from art.js: fill, shade, line */
const art = (p, { c = SKIN, k = '', at = '', extra = '' } = {}) =>
  `<g${at ? ` transform="${at}"` : ''}${k ? ` data-k="${k}"` : ''}${extra}>${['f', 's', 'l']
    .map((n, i) => `<path${k ? ` data-k="${k}-${n}"` : ''} d="${p[i]}" fill="${c[i]}"/>`)
    .join('')}</g>`;
/** A calm face for front views; x, y: head joint, u: px per model unit */
const face = (x, y, u) => {
  const at = (dx, dy) => `${f1(x + dx * u)} ${f1(y + dy * u)}`;
  const eye = (c) => `M${at(c - 0.12, -0.27)}Q${at(c, -0.19)} ${at(c + 0.12, -0.27)}`;
  return `<path d="${eye(-0.31)}${eye(0.31)}M${at(0, -0.19)}Q${at(-0.08, 0)} ${at(-0.01, 0.04)}M${at(-0.16, 0.26)}Q${at(0, 0.35)} ${at(
    0.16,
    0.26
  )}" fill="none" stroke="${SKIN[2]}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
};
/** Fades a drawing out toward one side */
const fade = (id, x1, y1, x2, y2, box) =>
  `<linearGradient id="${id}-g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
   <mask id="${id}" maskUnits="userSpaceOnUse" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"><rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="url(#${id}-g)"/></mask>`;
/** A machined bar with two edges, as in the patent drawings */
const bar = (d, w, k = '', fill = '#fff') =>
  `<path d="${d}" stroke="${INK}" stroke-width="${w}"/><path${k ? ` data-k="${k}"` : ''} d="${d}" stroke="${fill}" stroke-width="${w * 0.66}"/>`;
const pin = ([x, y], r, k) => `<circle${k ? ` data-k="${k}"` : ''} cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${r * 0.5}"/>`;
const along = (path) => {
  const len = path.getTotalLength();
  return (v) => path.getPointAtLength(len * clamp(v));
};
const draw = (path, v) => {
  path.style.strokeDasharray = '1';
  path.style.strokeDashoffset = String(1 - v);
};

/* ── Planar four-bar: P–E is driven, Q–F follows, E–F is the coupler ───── */
const rot = ([x, y], [cx, cy], d) => {
  const [dx, dy, a] = [x - cx, y - cy, rad(d)];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
const ang = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
function fourBar(P, E0, Q, F0) {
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
    const r = wrap180(ang(E, F) - ang(E0, F0));
    return {
      E,
      F,
      r,
      follow: wrap180(ang(Q, F) - ang(Q, F0)),
      carry: (p) => rot([p[0] + E[0] - E0[0], p[1] + E[1] - E0[1]], E, r),
      matrix: `translate(${f1(E[0])} ${f1(E[1])}) rotate(${r.toFixed(2)}) translate(${-E0[0]} ${-E0[1]})`,
    };
  };
}

/* ══ Gaps ════════════════════════════════════════════════════════════════ */
const setArt = (k, name, p, last) => {
  if (last[name] === p) return;
  last[name] = p;
  ['f', 's', 'l'].forEach((n, i) => k[`${name}-${n}`].setAttribute('d', p[i]));
};

/** Intention / Movement: the arm goes astray, then does what was meant. */
const reach = {
  body() {
    const g = ART.gap.reach;
    const end = g.tip[g.tip.length - 1];
    const ball = [100 + end[0] + 9, 188 + end[1]];
    return `<path d="M20 190H240" stroke="${GRID}" stroke-width="2"/>
      <path data-k="want" pathLength="1" d="M112 14C150 -2 172 14 ${f1(ball[0])} ${f1(ball[1] - 14)}" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-linecap="round"/>
      ${art(g.fr[0], { k: 'man', at: 'translate(100 188)' })}
      <path data-k="miss" fill="none" stroke="${RED}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path data-k="hit" fill="none" stroke="${BLUE}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle data-k="ball" cx="${f1(ball[0])}" cy="${f1(ball[1])}" r="8" fill="#fff" stroke="${BLUE}" stroke-width="2.5"/>`;
  },
  init(svg) {
    const k = parts(svg);
    const g = ART.gap.reach;
    const at = (i) => [100 + g.tip[i][0], 188 + g.tip[i][1]];
    const last = {};
    return {
      done: 0.92,
      scroll(p) {
        draw(k.want, seg(p, 0, 0.16));
        const out = seg(p, 0.16, 0.44);
        const back = seg(p, 0.5, 0.6);
        const go = seg(p, 0.62, 0.92);
        const i = p < 0.61 ? Math.round(8 * out * (1 - back)) : go > 0 ? 8 + Math.max(1, Math.round(8 * go)) : 0;
        setArt(k, 'man', g.fr[i], last);
        const n = Math.round(8 * out);
        k.miss.setAttribute('d', n > 0 ? poly(Array.from({ length: n + 1 }, (_, j) => at(j))) : '');
        show(k.miss, 1 - seg(p, 0.5, 0.64));
        const m = Math.round(8 * go);
        k.hit.setAttribute('d', m > 0 ? poly([at(0), ...Array.from({ length: m }, (_, j) => at(9 + j))]) : '');
        set(k.ball, { fill: go > 0.97 ? BLUE : '#fff', r: go > 0.97 ? 9.5 : 8 });
      },
    };
  },
};

/** Training / Engagement: many repetitions, then the brain joins in. */
const REPS = 7;
const engage = {
  body() {
    const g = ART.gap.raise;
    return `<path d="M20 190H240" stroke="${GRID}" stroke-width="2"/>
      ${art(g.fr[0], { k: 'man', at: 'translate(86 188)' })}
      <circle data-k="aura" cx="${86 + g.head[0]}" cy="${188 + g.head[1] - 1}" r="24" fill="${BLUE}" opacity="0"/>
      <g data-k="brain">${art(ART.brainL, { c: [BLUE, '#174a96', '#ffffff'], at: `translate(${86 + g.head[0]} ${188 + g.head[1] - 2}) scale(-0.115 0.115)` })}</g>
      ${Array.from({ length: REPS }, (_, i) => `<rect data-k="rep${i}" x="${168 + i * 11}" y="158" width="5" height="22" rx="2.5" fill="${GRID}"/>`).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const g = ART.gap.raise;
    const last = {};
    const mix = SKIN.map((c, i) => mixer(c, TINT.blue[i]));
    return {
      done: 0.62,
      scroll(p) {
        const on = seg(p, 0.54, 0.64);
        // four passive repetitions, then three with the brain on
        const w = p < 0.56 ? (p / 0.56) * 4 : 4 + ((p - 0.56) / 0.44) * 2.5;
        const amp = lerp(0.55, 1, on);
        const up = Math.sin(Math.PI * (w % 1)) ** 2 * amp;
        const hold = p > 0.97 ? 1 : up;
        setArt(k, 'man', g.fr[Math.round(7 * hold)], last);
        ['f', 's', 'l'].forEach((n, i) => k[`man-${n}`].setAttribute('fill', mix[i](on)));
        show(k.brain, on);
        show(k.aura, 0.16 * on * (0.6 + 0.4 * hold));
        for (let i = 0; i < REPS; i++) {
          const did = w >= i + 0.5;
          set(k[`rep${i}`], { fill: !did ? '#eef1f5' : i < 4 ? '#b3bccb' : BLUE });
        }
      },
    };
  },
};

/** Laboratory / Real life: walking in place until the wall comes down. */
const leave = {
  body() {
    const g = ART.gap.walk;
    let grid = '';
    for (let x = 24; x <= 152; x += 16) grid += `M${x} 10V188`;
    for (let y = 28; y <= 180; y += 16) grid += `M8 ${y}H168`;
    return `<g data-k="lab"><path d="${grid}" stroke="#e9edf3" stroke-width="1"/><path d="M168 10H8V190" fill="none" stroke="${SEC}" stroke-width="2.5"/></g>
      <rect x="14" y="190" width="148" height="7" rx="3.5" fill="${GRID}"/><path data-k="belt" d="M22 193.500H154" stroke="#8a93a3" stroke-width="2.500" stroke-dasharray="3 15"/>
      <path data-k="wall" d="M168 190V10" stroke="${BLUE}" stroke-width="3.5" stroke-linecap="round"/>
      <path data-k="road" pathLength="1" d="M348 190H424" stroke="${BLUE}" stroke-width="3.5" stroke-linecap="round"/>
      ${art(g.fr[0], { k: 'man' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const g = ART.gap.walk;
    const last = {};
    const start = 86;
    const travel = 262;
    return {
      done: 0.94,
      scroll(p) {
        const inside = lin(p, 0, 0.46) * 2;
        const out = lin(p, 0.46, 0.96) * (travel / g.stride);
        const phase = inside + out;
        setArt(k, 'man', g.fr[Math.floor((phase % 1) * g.fr.length) % g.fr.length], last);
        k.man.setAttribute('transform', `translate(${f1(start + out * g.stride)} 189)`);
        k.belt.setAttribute('stroke-dashoffset', f1(inside * g.stride));
        const fall = lin(p, 0.32, 0.47) ** 2;
        k.wall.setAttribute('transform', `rotate(${f1(90 * fall)} 168 190)`);
        draw(k.road, seg(p, 0.46, 0.6));
        show(k.lab, 1 - 0.55 * fall);
      },
    };
  },
};

/* ══ The movement loop on a person ═══════════════════════════════════════
   Coordinates are those of ART.loop: right arm on the left of the picture. */
const LOOP = {
  m1: [102, -240],
  out: 'M102 -240C100 -208 97 -184 88 -156C82 -140 76 -136 75 -122L75 -70C72 -52 40 -44 4 -30C-44 -12 -84 6 -112 34',
  back: 'M-318 -96C-306 -44 -256 34 -206 80C-176 96 -134 58 -100 28C-60 -4 -10 -24 40 -40C74 -50 88 -56 88 -74L88 -124C90 -138 96 -142 102 -158C110 -184 112 -208 110 -234',
  reflexUp: 'M-104 46C-60 18 0 -4 50 -26C76 -38 82 -50 82 -62',
  reflexDown: 'M82 -62C70 -70 20 -58 -24 -40C-66 -20 -110 8 -130 40',
};
const loopArt = (id) => `<defs>${fade(`lf${id}`, 0, 190, 0, 318, [-440, -330, 880, 660])}</defs>
  <g mask="url(#lf${id})">${art(ART.loop.art)}</g>
  ${face(81.4, -146.1, 74)}
  ${art(ART.brainF, { c: ['#ffffff', '#dbe3ee', '#7d8da6'], at: 'translate(81 -216) scale(0.56)' })}
  <path d="M81 -112V210" stroke="#a9b6c9" stroke-width="11" stroke-linecap="round" mask="url(#lf${id})"/><path d="M81 -112V210" stroke="#dbe3ee" stroke-width="7" stroke-linecap="round" mask="url(#lf${id})"/>
  <path data-k="belly" fill="${RED}" fill-opacity="0.5"/>
  <path data-k="back" pathLength="1" d="${LOOP.back}" fill="none" stroke="${GREEN}" stroke-width="4.500" stroke-linecap="round"/>
  <path data-k="out" pathLength="1" d="${LOOP.out}" fill="none" stroke="${BLUE}" stroke-width="4.500" stroke-linecap="round"/>
  <g data-k="reflex" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"><path d="${LOOP.reflexUp}"/><path d="${LOOP.reflexDown}"/></g>
  <circle data-k="spark" cx="${LOOP.m1[0]}" cy="${LOOP.m1[1]}" r="9" fill="${BLUE}"/>
  <circle data-k="cord" cx="81" cy="-64" r="10" fill="none" stroke="${RED}" stroke-width="3"/>
  <g data-k="wave" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"><path d="M-300 -168Q-280 -156 -272 -136"/><path d="M-294 -186Q-266 -172 -254 -142"/></g>
  <circle data-k="dot" r="8" stroke="#fff" stroke-width="3"/>`;
function initLoopArt(svg) {
  const k = parts(svg);
  const outAt = along(k.out);
  const backAt = along(k.back);
  return {
    scroll(p) {
      const go = seg(p, 0.04, 0.34);
      const flex = seg(p, 0.32, 0.44);
      const ret = seg(p, 0.46, 0.8);
      const reflex = seg(p, 0.84, 0.95);
      draw(k.out, go);
      draw(k.back, ret);
      show(k.wave, flex);
      show(k.spark, p > 0.01 ? 1 : 0.35);
      show(k.reflex, reflex);
      show(k.cord, reflex);
      if (k.rl) show(k.rl, reflex);
      const w = lerp(13, 21, flex);
      k.belly.setAttribute('d', `M-88 6C-104 ${f1(12 - w)} -150 ${f1(46 - w)} -166 62C-150 ${f1(66 + w * 0.2)} -104 ${f1(34 + w * 0.5)} -88 6Z`);
      k.belly.setAttribute('fill-opacity', f1(0.25 + 0.4 * flex));
      const q = ret > 0 ? backAt(ret) : outAt(go);
      set(k.dot, { cx: f1(q.x), cy: f1(q.y), fill: ret > 0 ? GREEN : BLUE });
      show(k.dot, p > 0.02 && ret < 1 ? 1 : 0);
      svg.classList.toggle('is-closed', ret >= 1);
    },
  };
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const loopWide = {
  body(nodes) {
    const O = [540, 336];
    // name position, text side, leader line from the body to the label
    const L = {
      brain: [806, 62, 'start', [656, 96, 794, 58]],
      cord: [806, 186, 'start', [634, 270, 794, 184]],
      muscle: [330, 520, 'middle', [412, 372, 340, 488]],
      move: [30, 92, 'start', [186, 206, 98, 134]],
      sense: [30, 336, 'start', [226, 268, 128, 312]],
    };
    const label = (n) => {
      const [x, y, a, l] = L[n.at];
      return `<path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}" stroke="#aeb8c7" stroke-width="1.5"/><circle cx="${l[0]}" cy="${l[1]}" r="3.5" fill="#6b7280"/>
        <text x="${x}" y="${y}" text-anchor="${a}" class="bl-name">${esc(n.name)}</text>${n.acts
          .map(
            (c, i) =>
              `<a href="#${c.id}" data-jump="${c.id}"><text x="${x}" y="${y + 30 + i * 27}" text-anchor="${a}" class="bl-act"><tspan class="bl-verb">${esc(
                c.verb
              )}</tspan> ${esc(c.what)}</text></a>`
          )
          .join('')}`;
    };
    return `<g transform="translate(${O[0]} ${O[1]})">${loopArt('w')}</g><text data-k="rl" x="402" y="268" text-anchor="middle" font-size="17" font-weight="600" fill="${RED}">Stretch reflex</text>${nodes.map(label).join('')}`;
  },
  init: initLoopArt,
};
const loopPhone = {
  body(nodes) {
    const L = {
      brain: [262, 40, 'start'],
      cord: [252, 126, 'start'],
      muscle: [92, 246, 'middle'],
      move: [2, 60, 'start'],
      sense: [2, 178, 'start'],
    };
    return `<g transform="translate(186 160) scale(0.45)">${loopArt('p')}</g>${nodes
      .map((n) => `<text x="${L[n.at][0]}" y="${L[n.at][1]}" text-anchor="${L[n.at][2]}" class="bl-name">${esc(n.name)}</text>`)
      .join('')}`;
  },
  init: initLoopArt,
};

/* ══ Measure 1. Tendon tap — Bae 2025, Fig. 1 and 3 ══════════════════════
   Seen from the right, elbow at 120 degrees, as in the study. Reflex size in
   the five taps follows the participant's result: none below 13.8 mm, then
   growing with depth. Traces are schematic. */
const TAPS = [
  [4, 0],
  [8, 0],
  [12, 0],
  [14, 0.35],
  [18, 1],
];
const TAP = { at: [137, 214], s: 1.05 };
const AXIS = [-0.76, 0.65]; // direction of the press
const CROOK = [226, 309];
const tap = {
  body() {
    const tr = `translate(${TAP.at[0] + 84 * TAP.s} ${TAP.at[1] + 20 * TAP.s}) scale(${TAP.s})`;
    const a = (Math.atan2(AXIS[1], AXIS[0]) * 180) / Math.PI;
    // zoom window: skin, tendon and bone under the tapper
    const zoom = `<g transform="translate(306 14)">
      <rect width="166" height="174" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
      <clipPath id="zc"><rect x="1" y="1" width="164" height="172" rx="15"/></clipPath>
      <g clip-path="url(#zc)">
        <path data-k="flesh" fill="${SKIN[0]}"/><path data-k="skin" fill="none" stroke="${SKIN[2]}" stroke-width="2.5"/>
        <path data-k="cordz" fill="none" stroke="#fff" stroke-width="17"/><path data-k="tendz" fill="none" stroke="#c9a9a2" stroke-width="13"/>
        <path d="M-4 152C40 144 120 144 170 152V180H-4Z" fill="#fff" stroke="#aeb8c7" stroke-width="2"/>
        <g data-k="headz"><rect x="66" y="-120" width="22" height="106" fill="#c3ccd9"/><rect x="60" y="-22" width="34" height="22" rx="6" fill="${INK}"/></g>
      </g>
      ${[0, 5, 10, 15, 20].map((m) => `<path d="M150 ${46 + m * 4}H${m % 10 ? 156 : 160}" stroke="${MUTED}" stroke-width="1.5"/>`).join('')}
      <path data-k="ptr" d="M147 0L138 -5V5Z" fill="${INK}"/>
      ${t(12, 27, 'Skin', { a: 'start' })}${t(12, 168, 'Bone', { a: 'start' })}${t(12, 138, 'Tendon', { a: 'start' })}
    </g>`;
    const device = `<g data-k="dev"><g transform="translate(${CROOK[0]} ${CROOK[1]}) rotate(${f1(a)}) scale(-1 1)">
      <rect x="0" y="-8" width="13" height="16" rx="5" fill="${INK}"/><rect x="13" y="-4" width="22" height="8" fill="#9aa5b5"/>
      <rect x="35" y="-9" width="16" height="18" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
      <rect x="51" y="-15" width="74" height="30" rx="5" fill="#fff" stroke="${INK}" stroke-width="2.5"/>${[62, 71, 80, 89, 98, 107, 116].map((x) => `<path d="M${x} -15V15" stroke="${INK}" stroke-width="1.5"/>`).join('')}
      <rect x="125" y="-8" width="20" height="16" rx="3" fill="#c3ccd9" stroke="${INK}" stroke-width="2"/></g></g>`;
    return `<defs>${fade('tf', 0, 330, 0, 415, [-20, -20, 520, 540])}</defs>
      <g mask="url(#tf)">${art(ART.arm.art, { at: tr })}</g>
      <path d="M244 344L356 361" stroke="${SKIN[2]}" stroke-width="47" stroke-linecap="butt"/><path d="M245.500 344.200L354.500 360.800" stroke="#c9d8f1" stroke-width="42"/>
      <path d="M262 325L257 367M284 328L279 371M306 331L301 374M328 335L322 377" stroke="#a9c0e6" stroke-width="2"/>
      <rect x="276" y="384" width="54" height="24" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.500"/><path d="M214 409H420" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/>
      ${t(324, 326, 'Cast', { a: 'start' })}
      <path d="M121 88C127 128 122 168 108 210C99 240 97 270 100 300" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/><path d="M121 88C127 128 122 168 108 210C99 240 97 270 100 300" fill="none" stroke="#a9b6c9" stroke-width="10" stroke-linecap="round"/>
      <path data-k="tend" fill="none" stroke="#c9a9a2" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path data-k="belly" fill="#d9716a" fill-opacity="0.8" stroke="#8c2a2a" stroke-width="2"/>
      <g data-k="pads"><rect x="-8" y="-5" width="16" height="10" rx="3" fill="#fff" stroke="${GREEN}" stroke-width="2.500"/><rect x="-8" y="13" width="16" height="10" rx="3" fill="#fff" stroke="${GREEN}" stroke-width="2.500"/></g>
      <path data-k="up" pathLength="1" d="M196 268C184 240 170 224 156 206C146 192 134 186 122 180" fill="none" stroke="${GREEN}" stroke-width="4" stroke-linecap="round"/>
      <path data-k="down" pathLength="1" d="M114 192C130 200 138 210 146 222C156 238 164 248 172 262" fill="none" stroke="${BLUE}" stroke-width="4" stroke-linecap="round"/>
      <circle data-k="syn" cx="118" cy="186" r="9" fill="#fff" stroke="${RED}" stroke-width="3"/>
      <circle data-k="sig" r="6.500" stroke="#fff" stroke-width="2.500"/>
      ${device}${zoom}
      ${t(36, 148, 'Spinal')}${t(36, 167, 'cord')}<path d="M66 154L104 176" stroke="#aeb8c7" stroke-width="1.500"/>
      ${t(266, 212, 'Tapper')}
      ${t(474, 216, '', { a: 'end', size: 22, w: 700, c: INK, k: 'mm' })}
      ${t(474, 240, '', { a: 'end', size: 17, w: 700, k: 'say' })}
      ${t(0, 446, 'Force', { a: 'start' })}${t(0, 488, 'EMG', { a: 'start' })}
      <path d="M58 450H474M58 484H474" stroke="${GRID}" stroke-width="1.500"/>
      <path data-k="force" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/>
      <path data-k="emg" fill="none" stroke="${GREEN}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  },
  init(svg) {
    const k = parts(svg);
    const upAt = along(k.up);
    const downAt = along(k.down);
    const MM = 1.15; // drawing px per mm in the large view
    const force = [];
    const emg = [];
    // One recording: five windows, each a tap and, if the reflex fired, its answer
    TAPS.forEach(([, r], i) => {
      const x0 = 60 + i * 83;
      for (let n = 0; n <= 82; n++) {
        const tapF = 9 * Math.exp(-(((n - 16) / 2.2) ** 2));
        const refF = 27 * r * Math.exp(-(((n - 42) / 11) ** 2));
        force.push([x0 + n, 450 - tapF - refF]);
        const env = 15 * r * Math.exp(-(((n - 34) / 7) ** 2));
        emg.push([x0 + n, 484 + env * Math.sin(n * 2.3) * (0.7 + 0.3 * Math.sin(n * 0.9))]);
      }
    });
    return {
      scroll(p) {
        const n = TAPS.length;
        const i = Math.min(n - 1, Math.floor(p * n * 0.9999));
        const q = clamp(p * n - i);
        const prev = i ? TAPS[i - 1][0] : 0;
        const [mm, r] = TAPS[i];
        const depth = lerp(prev, mm, seg(q, 0, 0.24));
        const hit = Math.sin(Math.PI * lin(q, 0.28, 0.38)) ** 2; // the quick tap
        const up = lin(q, 0.36, 0.52);
        const down = r ? lin(q, 0.52, 0.66) : 0;
        const pull = r ? Math.sin((Math.PI / 2) * lin(q, 0.64, 0.76)) * (1 - seg(q, 0.88, 1)) * lerp(0.55, 1, r) : 0;
        const d = depth * MM * 1.35 + hit * 4 - pull * 7;

        k.dev.setAttribute('transform', `translate(${f1(AXIS[0] * (d - 8))} ${f1(AXIS[1] * (d - 8))})`);
        // Tendon: from the belly over the pressed point to the forearm
        const w = lerp(15, 25, pull);
        const top = [151, 224];
        const end = [lerp(204, 200, pull), lerp(300, 290, pull)];
        const press = [CROOK[0] + AXIS[0] * (d + 6), CROOK[1] + AXIS[1] * (d + 6)];
        k.tend.setAttribute('d', `M${f1(end[0])} ${f1(end[1])}Q${f1(press[0])} ${f1(press[1])} 238 336`);
        const [nx, ny] = [0.86, -0.51];
        const c1 = [lerp(top[0], end[0], 0.3), lerp(top[1], end[1], 0.3)];
        const c2 = [lerp(top[0], end[0], 0.75), lerp(top[1], end[1], 0.75)];
        const P = (c, v) => `${f1(c[0] + nx * v)} ${f1(c[1] + ny * v)}`;
        k.belly.setAttribute('d', `M${P(top, 0)}C${P(c1, w)} ${P(c2, w)} ${P(end, 0)}C${P(c2, -w * 0.55)} ${P(c1, -w * 0.55)} ${P(top, 0)}Z`);
        k.belly.setAttribute('fill-opacity', f1(lerp(0.55, 0.95, pull)));
        const mid = [lerp(top[0], end[0], 0.42), lerp(top[1], end[1], 0.42)];
        k.pads.setAttribute('transform', `translate(${P(mid, w * 0.35).replace(' ', ' ')}) rotate(-31)`);

        draw(k.up, up);
        draw(k.down, down);
        show(k.up, up > 0 ? (r ? 1 : 1 - 0.7 * lin(q, 0.55, 0.9)) : 0);
        show(k.down, down > 0 ? 1 : 0);
        const s = down > 0 ? downAt(down) : upAt(up);
        set(k.sig, { cx: f1(s.x), cy: f1(s.y), fill: down > 0 ? BLUE : GREEN });
        show(k.sig, up > 0 && (down > 0 ? down < 1 : up < 1) ? 1 : 0);
        k.syn.setAttribute('fill', r && up >= 1 ? RED : '#fff');

        // Zoom window, in the same millimetres as the chart below (4 px = 1 mm)
        const z = 46 + depth * 4 + hit * 4 - pull * 9;
        k.headz.setAttribute('transform', `translate(0 ${f1(z)})`);
        const dent = `M-6 46C34 46 48 46 58 ${f1(lerp(46, z, 0.55))}C64 ${f1(z)} 90 ${f1(z)} 96 ${f1(lerp(46, z, 0.55))}C106 46 120 46 172 46`;
        k.skin.setAttribute('d', dent);
        k.flesh.setAttribute('d', `${dent}V190H-6Z`);
        const tz = Math.max(100 - pull * 6, z + 10);
        const td = `M-6 100C30 100 50 ${f1(tz)} 77 ${f1(tz)}S124 100 172 100`;
        k.cordz.setAttribute('d', td);
        k.tendz.setAttribute('d', td);
        k.ptr.setAttribute('transform', `translate(0 ${f1(46 + depth * 4)})`);
        k.mm.textContent = `${depth.toFixed(0)} mm deep`;
        const fired = r && q > 0.66;
        k.say.textContent = fired ? 'It pushes back' : q > 0.5 && !r ? 'No reflex' : '';
        k.say.setAttribute('fill', fired ? RED : MUTED);

        const m = Math.round(clamp((i + (q < 0.26 ? 0 : lin(q, 0.26, 0.98))) / n) * (force.length - 1));
        k.force.setAttribute('d', m > 0 ? poly(force.slice(0, m + 1)) : '');
        k.emg.setAttribute('d', m > 0 ? poly(emg.slice(0, m + 1)) : '');
      },
    };
  },
};

/* ══ Measure 2. Reflex depth — Bae 2025, Table 1, participant S1 ═════════ */
const SPAS = [
  ['Before', 13.78, 13.55, 14.18, 3],
  ['2 h', 17.76, 17.58, 17.93, 3],
  ['4 h', 17.57, 17.33, 17.76, 3],
  ['6 h', 17.74, 17.12, 18.44, 3],
];
const depthY = (mm) => 78 + mm * 9.4;
const depth = {
  body() {
    let b = `${t(84, 16, 'Depth where the reflex starts', { a: 'start', c: INK, w: 600 })}<line x1="84" y1="78" x2="470" y2="78" stroke="${INK}" stroke-width="2"/>${t(76, 83, 'Skin', { a: 'end' })}`;
    [5, 10, 15, 20].forEach((mm) => {
      b += `<line x1="84" y1="${depthY(mm)}" x2="470" y2="${depthY(mm)}" stroke="${GRID}"/>${t(76, depthY(mm) + 5, mm === 20 ? '20 mm' : mm, { a: 'end' })}`;
    });
    SPAS.forEach(([name, v, lo, hi, mas], i) => {
      const x = 126 + i * 92;
      const c = i ? BLUE : INK;
      b += `${t(x, 54, name, { c: INK, w: 600 })}
        <g data-k="tap${i}"><rect x="${x - 6}" y="-400" width="12" height="392" fill="${c}" opacity="0.16"/><rect x="${x - 13}" y="-12" width="26" height="12" rx="4" fill="${c}"/></g>
        <line data-k="rod${i}" x1="${x}" y1="78" x2="${x}" y2="${depthY(v)}" stroke="${c}" stroke-width="3"/>
        <g data-k="hit${i}">
          <path d="M${x - 9} ${depthY(lo)}H${x + 9}M${x - 9} ${depthY(hi)}H${x + 9}" stroke="${c}" stroke-width="1.5"/>
          <circle cx="${x}" cy="${depthY(v)}" r="5.5" fill="${c}"/>
          ${t(x + 14, depthY(v) - 14, v.toFixed(1), { a: 'start', c, w: 600 })}
          ${t(x, 323, mas, { c: INK, w: 600 })}
        </g>`;
    });
    return `<clipPath id="dc"><rect x="84" y="62" width="390" height="230"/></clipPath>${b.replace(/<g data-k="tap/g, '<g clip-path="url(#dc)"><g data-k="tap').replace(/rx="4" fill="([^"]+)"\/><\/g>/g, 'rx="4" fill="$1"/></g></g>')}${t(76, 323, 'MAS', { a: 'end' })}`;
  },
  init(svg) {
    const k = parts(svg);
    return {
      scroll(p) {
        SPAS.forEach(([, v], i) => {
          const q = clamp((p - i * 0.22) / 0.28);
          const y = 78 + (depthY(v) - 78) * smooth(q);
          k[`rod${i}`].setAttribute('y2', f1(y));
          k[`tap${i}`].setAttribute('transform', `translate(0 ${f1(y)})`);
          show(k[`tap${i}`], q > 0 && q < 1 ? 1 : 0);
          show(k[`hit${i}`], q >= 1 ? 1 : 0);
        });
      },
    };
  },
};

/* ══ Measure 3. Force direction — Bae 2026 (JNER), Fig. 4 ════════════════ */
const ERR = [8.8, 7.6, 17.8, 24.5, 46.6, 21.8, 24.3, 11.8];
const [CX, CY, CR] = [196, 270, 108];
const pol = (deg, r) => [CX + r * Math.cos(rad(deg)), CY - r * Math.sin(rad(deg))];
const fan = (d, e) => {
  const [a, b] = [pol(d + e, CR), pol(d - e, CR)];
  return `M${CX} ${CY}L${f1(a[0])} ${f1(a[1])}A${CR} ${CR} 0 0 1 ${f1(b[0])} ${f1(b[1])}Z`;
};
const direction = {
  body() {
    const order = [4, 0, 1, 2, 3, 5, 6, 7];
    const fans = order.map((i) => `<path data-k="fan${i}" fill="${i === 4 ? RED : SEC}" fill-opacity="${i === 4 ? 0.3 : 0.17}"/>`).join('');
    const rays = ERR.map((e, i) => {
      const d = i * 45;
      const [lx, ly] = pol(d, CR + 14);
      const a = d === 90 || d === 270 ? 'middle' : d > 90 && d < 270 ? 'end' : 'start';
      const dy = d === 90 ? 0 : d === 270 ? 12 : 5;
      return `<line data-k="ray${i}" x1="${CX}" y1="${CY}" stroke="${INK}" stroke-width="1.8" stroke-dasharray="5 4"/>${t(f1(lx), f1(ly + dy), `${e.toFixed(0)}°`, {
        a,
        k: `val${i}`,
        halo: true,
        c: i === 4 ? RED : SEC,
        w: i === 4 ? 700 : 600,
        size: i === 4 ? 24 : 16,
      })}`;
    }).join('');
    return `<defs>${fade('df', 0, 330, 0, 428, [-100, -60, 640, 560])}${fade('dr', 430, 0, 480, 0, [-100, -60, 640, 560])}</defs>
      <g mask="url(#dr)"><g mask="url(#df)" opacity="0.8">${art(ART.dir.art, { at: 'translate(327 178)' })}<g transform="translate(327 178)">${face(62.4, -80.4, 49.9)}</g></g></g>
      <circle cx="${CX}" cy="${CY}" r="${CR}" fill="#fff" fill-opacity="0.45" stroke="${GRID}" stroke-width="1.5"/>
      ${fans}${rays}
      <g clip-path="url(#dh)">${art(ART.dir.art, { at: 'translate(327 178)' })}</g><clipPath id="dh"><circle cx="${CX - 6}" cy="${CY}" r="33"/></clipPath>
      <g data-k="arrow"><path data-k="shaft" stroke-width="7" stroke-linecap="round"/><path data-k="tipa"/></g>
      ${t(16, 306, 'Outward', { a: 'start', c: INK, halo: true })}${t(404, 306, 'Inward', { a: 'end', c: INK, halo: true })}
      ${t(CX, 126, 'Up', { c: INK, halo: true })}${t(CX, 424, 'Down', { c: INK, halo: true })}
      ${t(0, 28, '', { a: 'start', size: 20, w: 600, c: INK, k: 'ask' })}
      ${t(0, 66, '', { a: 'start', size: 34, w: 700, k: 'got' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const paint = (i, aim, open) => {
      const [x, y] = pol(i * 45, CR * aim);
      set(k[`ray${i}`], { x2: f1(x), y2: f1(y) });
      show(k[`ray${i}`], aim > 0 ? 1 : 0);
      k[`fan${i}`].setAttribute('d', open > 0.005 ? fan(i * 45, ERR[i] * open) : '');
      show(k[`val${i}`], open > 0.6 ? 1 : 0);
    };
    return {
      scroll(p) {
        const inn = lin(p, 0.02, 0.26);
        const out = lin(p, 0.28, 0.62);
        ERR.forEach((_, i) => {
          if (i === 0) paint(0, seg(inn, 0, 0.2), seg(inn, 0.25, 0.8));
          else if (i === 4) paint(4, seg(out, 0, 0.18), seg(out, 0.22, 0.75));
          else {
            const o = [1, 2, 3, 5, 6, 7].indexOf(i);
            paint(i, seg(p, 0.64 + o * 0.045, 0.69 + o * 0.045), seg(p, 0.67 + o * 0.045, 0.75 + o * 0.045));
          }
        });
        // The push itself: aims at the target, lands up to the mean error to either side
        const now = p < 0.27 ? [0, inn] : [4, out];
        const [i, q] = now;
        const swing = Math.sin(lin(q, 0.2, 0.95) * Math.PI * 3) * seg(q, 0.2, 0.7);
        const d = i * 45 + ERR[i] * swing;
        const [x, y] = pol(d, 84);
        const c = i === 4 ? RED : BLUE;
        k.shaft.setAttribute('d', `M${CX} ${CY}L${f1(x)} ${f1(y)}`);
        k.shaft.setAttribute('stroke', c);
        const [tx, ty] = pol(d, 104);
        const [a, b] = [pol(d + 9, 80), pol(d - 9, 80)];
        set(k.tipa, { d: `M${f1(tx)} ${f1(ty)}L${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}Z`, fill: c });
        show(k.arrow, q > 0.12 ? 1 - seg(p, 0.6, 0.66) : 0);
        const end = p > 0.62;
        k.ask.textContent = end ? 'Hardest direction:' : i === 4 ? 'Asked to push outward' : 'Asked to push inward';
        k.got.textContent = end ? 'outward' : q > 0.6 ? `${ERR[i].toFixed(0)}° off` : '';
        k.got.setAttribute('fill', end || i === 4 ? RED : BLUE);
      },
    };
  },
};

/* ══ Build 1. Hand robot — Patent KR 10-1866253, drawings 5 and 7 ════════ */
const HF = { P: [556, 480], E: [344, 407], Q: [516, 433], F: [317, 472] };
const HT = { P: [650, 240], E: [619, 663], Q: [710, 181], F: [574, 606] };
const handBar = fourBar(HF.P, HF.E, HF.Q, HF.F);
const thumbBar = fourBar(HT.P, HT.E, HT.Q, HT.F);
const HSEQ = ART.hand.seq;
const FIRST = (m) => HSEQ.findIndex((s) => s[0] === m);
const COUNT = (m) => HSEQ.filter((s) => s[0] === m).length;
const handLayers = (name, at) =>
  `<g transform="${at}" >${['pal', 'fin', 'thu', 's', 'l']
    .map((n, i) => `<path data-k="${name}-${n}" fill="${i < 3 ? SKIN[0] : i === 3 ? '#0b2a55' : SKIN[2]}"${i === 3 ? ' fill-opacity="0.13"' : ''}/>`)
    .join('')}</g>`;
const knob = (x, y, r, k) => {
  const n = 8;
  let d = '';
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * 2 * Math.PI;
    const q = r * (1 + 0.07 * Math.cos(n * a));
    d += `${i ? 'L' : 'M'}${f1(x + q * Math.cos(a))} ${f1(y + q * Math.sin(a))}`;
  }
  return `<g data-k="${k}"><path d="${d}Z" stroke="${INK}" stroke-width="5"/><rect x="${x - 12}" y="${y - 7}" width="24" height="14" rx="4" fill="#fff" stroke="${INK}" stroke-width="4"/></g>`;
};
const hand = {
  body() {
    const wheel = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="none" stroke="${INK}" stroke-width="3.5"/>`;
    const strap = (x) =>
      `<rect x="${x - 26}" y="318" width="62" height="40" rx="8" fill="#fff" stroke="${INK}" stroke-width="5"/><rect x="${x - 10}" y="352" width="30" height="104" rx="13" fill="#fff" fill-opacity="0.75" stroke="${INK}" stroke-width="5"/>`;
    const side = `<g mask="url(#hf)">${handLayers('side', 'translate(0 36) scale(0.36)')}</g>
    <g transform="translate(0 36) scale(0.36)" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M412 200H700Q735 200 735 235V388L604 524Q594 534 580 534H514Q500 534 492 524L392 340Q384 326 384 308V228Q384 200 412 200Z" fill="#fff" fill-opacity="0.35" stroke="${MUTED}" stroke-width="6"/>
      <path data-k="belt0" d="M462 234H616M462 342H616" stroke-width="6"/><path data-k="beltF" d="M412 306L522 498M512 268L596 466" stroke-width="6"/>
      ${wheel(462, 288, 54)}${wheel(616, 288, 54)}
      <g data-k="l430">${bar('M556 480L486 402L415 380L344 407', 40, 'c430')}</g>
      <g data-k="l420">${bar('M516 433L460 405L317 472', 40, 'c420')}</g>
      <g data-k="frame">${strap(150)}${strap(236)}${bar('M107 356L250 366L317 472', 38, 'cfr')}${pin([107, 356], 9)}${pin(HF.E, 10)}${pin(HF.F, 10)}</g>
      ${pin(HF.Q, 10)}${knob(556, 480, 52, 'hubF')}
    </g>`;
    const T = [221, 112, 0.272];
    const front = `${handLayers('front', `translate(${T[0]} ${T[1]}) scale(${T[2]})`)}
    <g transform="translate(${T[0] + 1400 * T[2]} ${T[1]}) scale(${-T[2]} ${T[2]})" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M413 275L550 138H738L760 180L690 304H413ZM413 304V435H550V304" fill="#fff" fill-opacity="0.6" stroke="${MUTED}" stroke-width="6"/>
      <path data-k="beltT" d="M440 366L484 236M502 380L544 250M514 206H650M514 274H650" stroke-width="6"/>
      ${wheel(470, 371, 34)}${wheel(514, 240, 34)}
      <g data-k="l830">${bar('M650 240L520 130Q430 64 350 160L252 390Q236 470 330 566L619 663', 32, 'c830')}</g>
      <g data-k="l820">${bar('M710 181L486 42Q376 -4 322 108L218 372Q206 500 330 554L574 606', 32, 'c820')}</g>
      <circle data-k="hubT" cx="650" cy="240" r="34" stroke="${INK}" stroke-width="5"/>${pin(HT.Q, 10)}
      <g data-k="seat">${bar('M574 606L619 663', 30, 'cse')}<path d="M602 588L640 560L672 602L634 632Z" fill="#fff" fill-opacity="0.8" stroke="${INK}" stroke-width="5"/>${pin(HT.E, 9)}${pin(HT.F, 9)}</g>
    </g>`;
    const gear = (x) => `<rect x="${x - 8}" y="22" width="16" height="42" rx="3"/>`;
    const top = `<line x1="112" y1="43" x2="448" y2="43" stroke="${GRID}" stroke-width="9" stroke-linecap="round"/>
      <g data-k="outF">${gear(130)}</g><g data-k="outT">${gear(430)}</g><g data-k="gearF">${gear(148)}</g><g data-k="gearT">${gear(412)}</g>
      <circle cx="280" cy="43" r="29" fill="${INK}"/><g data-k="motor"><line x1="280" y1="43" x2="280" y2="21" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g>
      ${t(280, 94, 'One motor', { c: INK, w: 600, size: 19 })}`;
    return `<defs>${fade('hf', 268, 0, 316, 0, [-60, 60, 460, 340])}</defs>${side}${front}${top}
      ${t(100, 386, 'Four fingers', { k: 'm0', size: 19 })}${t(280, 386, 'Thumb', { k: 'm1', size: 19 })}${t(460, 386, 'Pinch', { k: 'm2', size: 19 })}`;
  },
  init(svg) {
    const k = parts(svg);
    const paint = (names, attr, c) => names.forEach((n) => k[n].setAttribute(attr, c));
    let lastI = -1;
    return {
      scroll(p) {
        const once = (a, b) => Math.sin(Math.PI * clamp((p - a) / (b - a))) ** 2;
        const both = seg(p, 0.74, 0.97);
        const inF = Math.max(seg(p, 0, 0.05) * (1 - seg(p, 0.34, 0.38)), seg(p, 0.69, 0.74));
        const inT = seg(p, 0.35, 0.4);
        const mode = p < 0.36 ? 0 : p < 0.7 ? 1 : 2;
        // Hand drawings come in steps; the linkage uses the same steps so they stay together
        const u = mode === 0 ? once(0.06, 0.34) : mode === 1 ? once(0.4, 0.68) : both;
        const m = 'FTP'[mode];
        const idx = FIRST(m) + Math.round(u * (COUNT(m) - 1));
        const [, uF, uT] = HSEQ[idx];
        const fOn = inF > 0.6;
        const tOn = inT > 0.6;
        const cF = fOn ? BLUE : '#fff';
        const cT = tOn ? RED : '#fff';

        k.motor.setAttribute('transform', `rotate(${f1(p * 1080)} 280 43)`);
        k.gearF.setAttribute('transform', `translate(${f1(lerp(30, 0, inF))} 0)`);
        k.gearT.setAttribute('transform', `translate(${f1(lerp(-30, 0, inT))} 0)`);
        paint(['gearF', 'outF'], 'fill', fOn ? BLUE : SEC);
        paint(['gearT', 'outT'], 'fill', tOn ? RED : SEC);
        k.hubF.setAttribute('fill', cF);
        k.hubT.setAttribute('fill', cT);
        paint(['belt0'], 'stroke', INK);
        k.beltF.setAttribute('stroke', fOn ? BLUE : MUTED);
        k.beltT.setAttribute('stroke', tOn ? RED : MUTED);
        paint(['c430', 'c420', 'cfr'], 'stroke', fOn ? '#c5d9f7' : '#fff');
        paint(['c830', 'c820', 'cse'], 'stroke', tOn ? '#f7cfcc' : '#fff');
        paint(['side-fin', 'front-fin'], 'fill', fOn ? TINT.blue[0] : SKIN[0]);
        paint(['side-thu', 'front-thu'], 'fill', tOn ? TINT.red[0] : SKIN[0]);
        [BLUE, RED, INK].forEach((c, i) => set(k[`m${i}`], { fill: i === mode ? c : MUTED, 'font-weight': i === mode ? 700 : 500 }));

        if (idx === lastI) return;
        lastI = idx;
        ['side', 'front'].forEach((v) =>
          ['pal', 'fin', 'thu', 's', 'l'].forEach((n, i) => k[`${v}-${n}`].setAttribute('d', ART.hand[v][idx][i]))
        );
        const dF = 8 - 52 * uF;
        const h = handBar(dF);
        k.l430.setAttribute('transform', `rotate(${dF.toFixed(2)} ${HF.P.join(' ')})`);
        k.l420.setAttribute('transform', `rotate(${h.follow.toFixed(2)} ${HF.Q.join(' ')})`);
        k.frame.setAttribute('transform', h.matrix);
        const dT = 12 - 40 * uT;
        const s = thumbBar(dT);
        k.l830.setAttribute('transform', `rotate(${dT.toFixed(2)} ${HT.P.join(' ')})`);
        k.l820.setAttribute('transform', `rotate(${s.follow.toFixed(2)} ${HT.Q.join(' ')})`);
        k.seat.setAttribute('transform', s.matrix);
      },
    };
  },
};

/* ══ Build 2. Shoulder robot — Patent KR 10-2084168, drawings 2 to 5 ═════ */
const SO = [803, 478];
const SA = [793, 167];
const SG = [858, 466];
const SD = [313, 542];
const CRK = 85; // crank length
const ROD = Math.hypot(488, 75);
const shoulderBar = fourBar(SO, SA, SG, SD);
function shoulderPose(d, c) {
  const link = shoulderBar(d);
  const crank = [SO[0] + CRK * Math.sin(rad(c)), SO[1] - CRK * Math.cos(rad(c))];
  const back = rot([crank[0] - link.E[0] + SA[0], crank[1] - link.E[1] + SA[1]], SA, -link.r);
  const x = back[0] - Math.sqrt(ROD * ROD - (468 - back[1]) ** 2);
  return { link, crank, x, pin: link.carry([x, 468]), grip: link.carry([x - 243, 468]) };
}
const S0 = shoulderPose(0, 0);
const GRIP0 = Math.hypot(S0.grip[0] - SO[0], S0.grip[1] - SO[1]);
const shoulder = {
  body() {
    const K = 0.27;
    const O = [300, 228];
    const m = GRIP0 / 344; // person scaled so the fist meets the handle
    const flip = `scale(${-m} ${m})`;
    return `<defs>${fade('sf', 0, 340, 0, 372, [-20, -20, 520, 500])}</defs>
      <g mask="url(#sf)"><g transform="translate(${O[0]} ${O[1]}) scale(${K}) ${flip}">${art(ART.torso)}</g></g>
      <g transform="translate(${f1(O[0] - SO[0] * K)} ${f1(O[1] - SO[1] * K)}) scale(${K})" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path data-k="trail1" stroke="${BLUE}" stroke-width="13" stroke-opacity="0.35"/>
        <clipPath id="sb"><rect x="-200" y="-500" width="${SO[0] + 320}" height="2000"/></clipPath>
        <g clip-path="url(#sb)"><g data-k="reach"><g transform="translate(${SO.join(' ')}) ${flip}">${art(ART.reach)}</g></g></g>
        <g transform="translate(${SO.join(' ')}) ${flip}"><g data-k="blade" stroke-width="3.5"><path data-k="bladeP" d="M-9 -9C-17 -14 -24 -21 -25 -29C-22 -38 -9 -41 3 -38C5 -34 3 -31 -1 -31C-9 -32 -14 -29 -13 -25C-9 -18 -2 -14 6 -14C12 -16 17 -16 18 -12C17 -7 9 -5 4 -2C3 8 -3 16 -8 24C-15 44 -24 66 -33 88C-38 93 -43 90 -43 84C-38 60 -30 36 -20 16C-14 8 -10 0 -9 -9Z"/></g></g>
        <circle data-k="ring" cx="${SO[0]}" cy="${SO[1]}" r="${CRK}" stroke="${GREEN}" stroke-width="7" stroke-dasharray="4 22"/>
        <g data-k="l400">${bar('M313 542H720V368H907V468H858', 26, 'c400')}</g>
        <g data-k="l300">
          <g data-k="slot"><path d="M-62 372H242" stroke="${GREEN}" stroke-width="12" stroke-opacity="0.25"/><path data-k="seen" stroke="${GREEN}" stroke-width="12" stroke-opacity="0.5"/><circle data-k="mark" cy="372" r="17" fill="${GREEN}"/></g>
          ${bar('M620 468H392', 22)}${bar('M793 167H620V542H313', 26, 'c300')}
          <g data-k="slider"><path d="M-20 440H14V496H-150V478H-150V458H-20Z" fill="#fff" stroke="${INK}" stroke-width="8" data-k="csl"/><path d="M-150 468H-243" stroke="${INK}" stroke-width="18"/><circle cx="-243" cy="468" r="24" fill="#fff" stroke="${INK}" stroke-width="9"/></g>
          ${pin(SA, 13)}
        </g>
        <g data-k="l200">${bar(`M${SO.join(' ')}L${SA.join(' ')}`, 26, 'c200')}</g>
        <path data-k="rodO" stroke="${INK}" stroke-width="26"/><path data-k="rod" stroke-width="17"/><path data-k="crankO" stroke="${INK}" stroke-width="34"/><path data-k="crank" stroke-width="24"/>
        ${pin([0, 0], 13, 'jD')}${pin([0, 0], 13, 'jC')}${pin([0, 0], 13, 'jP')}${pin(SG, 13)}
        <circle cx="${SO[0]}" cy="${SO[1]}" r="52" fill="${INK}"/><g data-k="motor"><path d="M803 478V440" stroke="#fff" stroke-width="15"/></g>
      </g>
      ${t(376, 262, 'One motor', { c: INK, w: 600, a: 'start' })}
      ${t(0, 418, 'Flexion · extension', { a: 'start', k: 'm0' })}
      ${t(0, 446, 'Abduction · adduction', { a: 'start', k: 'm1' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const arc = [];
    for (let d = -100; d <= 80; d += 4) arc.push(shoulderPose(d, d).grip);
    let p0 = 0;
    let spin = 0; // extra crank turns added by real time
    function pose() {
      const p = p0;
      const up = seg(p, 0.04, 0.38);
      const level = seg(p, 0.4, 0.54);
      const d = lerp(lerp(-100, 80, up), 0, level);
      const second = p >= 0.56;
      const c = second ? lin(p, 0.56, 1) * 720 + spin : d;
      const s = shoulderPose(d, c);
      const dir = [(s.grip[0] - SO[0]) / 1, (s.grip[1] - SO[1]) / 1];
      const len = Math.hypot(...dir);
      const turn = wrap180(ang(SO, s.grip) - 180);
      const off = len - GRIP0;

      k.l200.setAttribute('transform', `rotate(${d.toFixed(2)} ${SO.join(' ')})`);
      k.l400.setAttribute('transform', `rotate(${s.link.follow.toFixed(2)} ${SG.join(' ')})`);
      k.l300.setAttribute('transform', s.link.matrix);
      k.slider.setAttribute('transform', `translate(${f1(s.x)} 0)`);
      k.reach.setAttribute('transform', `translate(${f1((dir[0] / len) * off)} ${f1((dir[1] / len) * off)}) rotate(${turn.toFixed(2)} ${SO.join(' ')})`);
      const lift = second ? '#fff' : '#c5d9f7';
      ['c200', 'c300', 'c400'].forEach((n) => k[n].setAttribute('stroke', lift));
      k.csl.setAttribute('fill', second ? '#bfe3cf' : '#c5d9f7');
      ['rod', 'rodO'].forEach((n) => k[n].setAttribute('d', poly([s.crank, s.pin])));
      ['crank', 'crankO'].forEach((n) => k[n].setAttribute('d', poly([SO, s.crank])));
      ['rod', 'crank'].forEach((n) => k[n].setAttribute('stroke', second ? '#7fc79f' : '#fff'));
      set(k.jC, { cx: f1(s.crank[0]), cy: f1(s.crank[1]) });
      set(k.jP, { cx: f1(s.pin[0]), cy: f1(s.pin[1]) });
      set(k.jD, { cx: f1(s.link.F[0]), cy: f1(s.link.F[1]) });
      k.motor.setAttribute('transform', `rotate(${f1(c)} ${SO.join(' ')})`);
      // Shoulder blade follows the slide
      const slide = second ? -(s.x - S0.x) / (GRIP0 / 344) : 0;
      k.blade.setAttribute('transform', `translate(${f1(6 + slide * 0.62)} ${f1(-slide * 0.05)}) rotate(${f1(-slide * 0.2)})`);
      set(k.bladeP, { fill: second ? '#8fd3ae' : '#f4f7fb', 'fill-opacity': second ? 0.95 : 0.8, stroke: second ? GREEN : '#9aa8bd' });
      const n = Math.round(up * (arc.length - 1));
      k.trail1.setAttribute('d', n > 0 ? poly(arc.slice(0, n + 1)) : '');
      show(k.trail1, second ? 0.25 : 1);
      show(k.slot, second ? 1 : 0);
      show(k.ring, second ? 1 : 0);
      const mx = s.x - 243;
      k.mark.setAttribute('cx', f1(mx));
      k.seen.setAttribute('d', `M${f1(Math.min(mx, 70))} 372H${f1(Math.max(mx, 70))}`);
      set(k.m0, { fill: second ? MUTED : BLUE, 'font-weight': second ? 500 : 700 });
      set(k.m1, { fill: second ? GREEN : MUTED, 'font-weight': second ? 700 : 500 });
    }
    return {
      scroll(p) {
        p0 = p;
        if (p < 0.55) spin = 0;
        pose();
      },
      live(time, dt) {
        if (p0 < 0.6) return;
        spin = (spin + dt * 130) % 360;
        pose();
      },
    };
  },
};

/* ══ Build 3. VR gestures — Bae & Park 2023, Figs. 1 and 2 ═══════════════ */
const GEST = ['Finger extension', 'Medium wrap', 'Lateral pinch'];
const CUBES = Array.from({ length: 14 }, (_, i) => [((i * 137.5) % 360) - 90, 38 + ((i * 29) % 44), 6 + ((i * 7) % 7)]);
const gestures = {
  body() {
    return `<circle cx="240" cy="12" r="8" fill="${GRID}"/>${GEST.map((name, i) => {
      const fr = ART.vr[i];
      return `${art(fr[0], { k: `h${i}`, at: `translate(${80 + i * 160} 190)` })}
        <rect x="${i * 160}" y="288" width="160" height="14" fill="#fff"/>
        ${t(80 + i * 160, 318, name, { c: INK, w: 600, k: `lb${i}` })}
        ${art(fr[fr.length - 1], { c: VIVID[i], k: `tg${i}` })}
        <g data-k="cb${i}" fill="${VIVID[i][1]}">${CUBES.map(() => '<rect/>').join('')}</g>`;
    }).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const cubes = GEST.map((_, i) => [...k[`cb${i}`].children]);
    const mixes = VIVID.map((v) => SKIN.map((c, n) => mixer(c, v[n])));
    const last = {};
    return {
      scroll(p) {
        GEST.forEach((_, i) => {
          const q = clamp((p - i * 0.32) / 0.34);
          const morph = lin(q, 0.08, 0.5);
          const known = seg(q, 0.48, 0.58);
          const fly = clamp((q - 0.05) / 0.75);
          const burst = clamp((q - 0.8) / 0.2);
          const fr = ART.vr[i];
          setArt(k, `h${i}`, fr[Math.round(morph * (fr.length - 1))], last);
          ['f', 's', 'l'].forEach((n, c) => k[`h${i}-${n}`].setAttribute('fill', mixes[i][c](known)));
          k[`lb${i}`].setAttribute('fill', known > 0.5 ? VIVID[i][1] : INK);
          const [tx, ty] = [80 + i * 160, 172];
          const e = fly * fly;
          const s = lerp(0.12, 0.62, e);
          k[`tg${i}`].setAttribute('transform', `translate(${f1(lerp(240, tx, e))} ${f1(lerp(14, ty, e))}) scale(${s.toFixed(3)})`);
          show(k[`tg${i}`], q > 0.05 && burst === 0 ? 1 : 0);
          const g = 1 - (1 - burst) ** 2;
          cubes[i].forEach((r, n) => {
            const [a, far, size] = CUBES[n];
            const [x, y] = [tx + Math.cos(rad(a)) * far * (0.35 + g), ty + Math.sin(rad(a)) * far * (0.35 + g)];
            set(r, { x: f1(x - size / 2), y: f1(y - size / 2), width: size, height: size, transform: `rotate(${f1(a + g * 120)} ${f1(x)} ${f1(y)})` });
            r.style.opacity = burst > 0 ? 1 - burst : 0;
          });
        });
      },
    };
  },
};

/* ══ Test. Movement speed — Bae 2017, Fig. 1 and 3 ═══════════════════════
   Wrist robot through its range (80° flexion to 75° extension) at the real
   0.25, 0.5 and 0.75 Hz. Glow and bars: HbO in left SM1, mean and SE. */
const SPEED = [
  [0.25, 0.0001, 0.0003],
  [0.5, 0.0037, 0.0023],
  [0.75, 0.0004, 0.00075],
];
const ZERO = 486;
const KB = 17000;
const wristAt = (hz, s) => 2.5 + 77.5 * Math.sin(2 * Math.PI * hz * s);
const speed = {
  body() {
    const cog = (x, y, r, k = '') => {
      let d = '';
      for (let i = 0; i < 24; i++) {
        const q = i % 2 ? r : r * 1.16;
        [i - 0.32, i + 0.32].forEach((j, m) => {
          const a = (j / 24) * 2 * Math.PI;
          d += `${i || m ? 'L' : 'M'}${f1(q * Math.cos(a))} ${f1(q * Math.sin(a))}`;
        });
      }
      return `<g transform="translate(${x} ${y})"><g data-k="${k}"><path d="${d}Z" fill="#fff" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle r="${r * 0.3}" fill="${INK}"/><path d="M0 ${f1(-r * 0.75)}V${f1(-r * 0.45)}" stroke="${INK}" stroke-width="2"/></g></g>`;
    };
    const b = SPEED.map(([hz, v, se], i) => {
      const x = 80 + i * 160;
      const w = x + 14;
      const best = hz === 0.5;
      const c = best ? BLUE : SEC;
      const g = ART.brainL;
      return `<g transform="translate(${w} 98)">
          <g clip-path="url(#sc)">${art(ART.wfore, { at: 'scale(0.45)' })}</g>
          <g data-k="w${i}">
            <rect x="-52" y="-52" width="6" height="96" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.8"/><rect x="-38" y="-48" width="6" height="88" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.8"/>
            ${art(ART.whand, { at: 'scale(0.45)', c: best ? TINT.blue : SKIN })}
            <path d="M0 -20H-58" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M0 -20H-58" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M0 -20V0" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M0 -20V0" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
          </g>
          <rect x="20" y="-34" width="44" height="22" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.8"/><rect x="20" y="17" width="44" height="30" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.8"/>
          ${cog(52, -23, 7, `ga${i}`)}${cog(35, -23, 7, `gb${i}`)}${cog(18, -13, 8, `gc${i}`)}${cog(0, 0, 10, `hub${i}`)}
        </g>
        <path data-k="wave${i}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-opacity="${best ? 1 : 0.7}"/><circle data-k="dot${i}" r="5" fill="${c}"/>
        <g transform="translate(${x} 306) scale(0.76)">${art(g, { c: ['#f3f5f9', '#dbe2ec', '#8797ae'] })}<circle data-k="glow${i}" cx="9" cy="-42" r="38" fill="url(#sg)"/></g>
        <rect data-k="bar${i}" x="${x - 26}" width="52" fill="${c}" fill-opacity="${best ? 1 : 0.55}"/>
        <line data-k="se${i}" x1="${x}" y1="${f1(ZERO - (v + se) * KB)}" x2="${x}" y2="${f1(ZERO - (v - se) * KB)}" stroke="${INK}" stroke-width="1.5"/>
        ${t(x, 512, `${hz} Hz`, { c: best ? BLUE : INK, w: best ? 700 : 600 })}`;
    }).join('');
    return `<defs><clipPath id="sc"><rect x="-12" y="-60" width="76" height="120"/></clipPath>
      <radialGradient id="sg"><stop offset="0" stop-color="#e2231a"/><stop offset="0.45" stop-color="#f58220" stop-opacity="0.85"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>
      ${b}<line x1="20" y1="${ZERO}" x2="460" y2="${ZERO}" stroke="${INK}" stroke-width="1.5"/>${t(20, 404, 'Brain response', { a: 'start' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const live = (time) => {
      SPEED.forEach(([hz], i) => {
        const x = 80 + i * 160;
        const a = wristAt(hz, time);
        k[`w${i}`].setAttribute('transform', `rotate(${f1(-a)})`);
        k[`hub${i}`].setAttribute('transform', `rotate(${f1(-a)})`);
        [['gc', 1.25], ['gb', -1.4], ['ga', 1.4]].forEach(([g, r]) => k[`${g}${i}`].setAttribute('transform', `rotate(${f1(a * r)})`));
        const pts = [];
        for (let n = 0; n <= 56; n++) pts.push([x - 58 + n * 2, 216 + (wristAt(hz, time - ((56 - n) / 56) * 4) / 80) * 18]);
        k[`wave${i}`].setAttribute('d', poly(pts));
        const end = pts[pts.length - 1];
        set(k[`dot${i}`], { cx: f1(end[0]), cy: f1(end[1]) });
      });
    };
    live(4.35);
    return {
      live,
      scroll(p) {
        SPEED.forEach(([, v], i) => {
          const g = seg(p, 0.35 + i * 0.13, 0.65 + i * 0.13);
          const h = Math.max(1, v * KB * g);
          set(k[`bar${i}`], { y: f1(ZERO - h), height: f1(h) });
          show(k[`se${i}`], clamp((g - 0.8) * 5));
          show(k[`glow${i}`], g * Math.min(1, v / 0.0037));
        });
      },
    };
  },
};

export const SCENES = { reach, engage, leave, loopWide, loopPhone, tap, depth, direction, hand, shoulder, gestures, speed };
