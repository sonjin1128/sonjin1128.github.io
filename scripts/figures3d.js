/**
 * The three robot figures, drawn from solid models:
 * - Hand robot, Patent KR 10-1866253
 * - Shoulder robot, Patent KR 10-2084168
 * - Wrist robot, Bae et al. 2017, Fig. 1
 * The linkages are solved from the pivot positions in the patent drawings.
 * Each scene takes the empty <svg>, puts a canvas behind it, and returns
 * { scroll(p), live(time, dt, p) }. p goes from 0 to 1 through the story; from
 * 1 to 1.1 everything goes back to the start, for the next round.
 */
import { ART } from '../data/art.js?v=20261230b';
import { MODELS } from '../data/models.js?v=20261230b';
import { studio, solids, skin, unpack, camera, look, mul, shift, turnXY, turnZY, UNIT } from './ink3d.js?v=20261230b';
import { INK, SEC, MUTED, GRID, BLUE, RED, GREEN, clamp, seg, lin, lerp, rad, f1, set, show, poly, parts, t, brain, scale, tail, drawTail, ang, wrap180, fourBar, rot } from './draw.js?v=20261230b';

const BODYLINE = '#5b6b85'; // the hand: pale, softly lit, thin line
const TOYLINE = '#2f63bd'; // the person: the round blue toy
/* metal, dark metal, black, belt, padding, strap, -, accent, person, hand */
const MATERIALS = [
  ['#ffffff', '#e2e8f1', '#c4cedc'], ['#dfe6ef', '#c0cbda', '#9fadc1'], ['#414b5c', '#2b3341', '#1b212b'], ['#6b7686', '#515b6a', '#3d4552'],
  ['#dbe6f6', '#bccde6', '#9db3d3'], ['#5b6b84', '#46546a', '#364254'], ['#141a26', '#141a26', '#141a26'], ['#8fb4ea', '#6f9cdd', '#4c7cc4'],
  ['#b2d1ff', '#82b1fb', '#5790ef'], ['#ffffff', '#e6ecf5', '#a9b7cb'], ['#ffffff', '#ffffff', '#ffffff'], ['#ffffff', '#ffffff', '#ffffff'],
];
const LINES = [INK, INK, INK, INK, INK, INK, INK, INK, TOYLINE, BODYLINE, INK, INK];
const PALE = { blue: [0.62, 0.76, 0.95], red: [0.95, 0.66, 0.64], green: [0.56, 0.8, 0.66] };
const DEEP = { blue: [0.36, 0.56, 0.86], red: [0.82, 0.38, 0.36], green: [0.3, 0.62, 0.44] };

let S; // the shared renderer
const meshes = {};
const mesh = (name, make) => meshes[name] || (meshes[name] = S.mesh(make()));
const kitMesh = (name) => mesh(name, () => solids(MODELS[name]));
const groupsOf = (name) => Object.fromEntries(MODELS[name].g.map((n, i) => [n, i]));

/* Slow graphics: fewer pixels first, then fewer pictures, so scrolling stays
   smooth. One hiccup does not count, nor does a window left in the background. */
const FLOOR = 0.64;
const pace = { quality: 1, cost: 0, slow: 0, lag: 0, good: 0, tries: 2, last: 0 };
function lighten() {
  pace.quality = Math.max(FLOOR, pace.quality * 0.8);
  pace.cost *= 0.64;
  pace.slow = pace.lag = pace.good = 0;
}
/** ms: how long one picture took */
function spent(ms) {
  pace.cost = pace.cost ? pace.cost * 0.7 + ms * 0.3 : ms;
  if (ms <= 24) pace.slow = Math.max(0, pace.slow - 1);
  else {
    pace.slow += ms > 150 ? 4 : ms > 60 ? 2 : 1;
    pace.good = 0;
  }
  if (pace.slow >= 8 && pace.quality > FLOOR) lighten();
}
/** Called for every picture while a scene runs by itself */
function beat() {
  const now = performance.now();
  const gap = now - pace.last;
  pace.last = now;
  if (gap < 8 || gap > 400) return;
  const late = gap > 45;
  pace.lag = late ? pace.lag + 1 : Math.max(0, pace.lag - 1);
  pace.good = late ? 0 : pace.good + 1;
  if (pace.lag >= 12 && pace.quality > FLOOR) lighten();
  else if (pace.good > 240 && pace.quality < 1 && pace.tries > 0) {
    // smooth for a while: try full sharpness again
    pace.tries -= 1;
    pace.good = 0;
    pace.quality = 1;
  }
}

/** Canvas behind the svg, both in the same drawing units */
function stage(svg) {
  S = S || studio({ materials: MATERIALS, lines: LINES });
  if (!S) throw new Error('no WebGL2');
  const [w, h] = svg.getAttribute('viewBox').split(' ').slice(2).map(Number);
  const wrap = document.createElement('div');
  wrap.className = 'fig-stage';
  wrap.dataset.fig = svg.dataset.scene || '';
  const canvas = document.createElement('canvas');
  canvas.className = 'fig-solid';
  canvas.setAttribute('aria-hidden', 'true');
  svg.before(wrap);
  wrap.append(canvas, svg);
  const ctx = canvas.getContext('2d');
  let css = 0;
  let last = null;
  let drawn = 0;
  let shown = 0;
  let later = 0;
  const paint = () => {
    if (!css || !last) return;
    const start = performance.now();
    if (pace.quality <= FLOOR && pace.cost > 45 && start - shown < pace.cost * 2) {
      later = later || setTimeout(() => {
        later = 0;
        paint();
      }, pace.cost * 2);
      return;
    }
    const k = css / w;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const ink = last.ink / Math.sqrt(k);
    S.draw(ctx, last.layers, { ...last.view, w, h }, k * (dpr < 1.5 ? 2 : Math.min(3, dpr * 1.25)) * pace.quality, [1.25 * ink, 0.65 * ink]);
    shown = performance.now();
    drawn += 1;
    if (drawn < 4) return; // the first ones also send the model to the graphics card
    spent(shown - start);
  };
  new ResizeObserver(() => {
    css = wrap.clientWidth;
    paint();
  }).observe(wrap);
  css = wrap.clientWidth;
  return {
    /** at: the model point shown at `to` (drawing units); ink: line weight; returns a projector */
    frame(layers, { az, el, at, scale, to = [w / 2, h / 2], ink = 1 }) {
      const cam = camera(az, el);
      const c = look(cam, at);
      const o = [c[0] - (to[0] - w / 2) / scale, c[1] - (to[1] - h / 2) / scale];
      // the renderer wants the model point at the centre of the picture
      const mid = cam[0].map((_, i) => cam[0][i] * o[0] + cam[1][i] * o[1] + cam[2][i] * c[2]);
      last = { layers, ink, view: { cam, at: mid, scale } };
      paint();
      return (p) => {
        const v = look(cam, p);
        return [(v[0] - o[0]) * scale + w / 2, (v[1] - o[1]) * scale + h / 2];
      };
    },
  };
}

/* ── One motor, two outputs: a gear slides in to pick one ──────────────── */
const drive = (id, left, right) => {
  const gear = (x, k) =>
    `<g data-k="${k}"><rect x="${x - 8}" y="20" width="16" height="40" rx="2.500"/><path d="M${x - 8} 27H${x + 8}M${x - 8} 33.500H${x + 8}M${x - 8} 40H${x + 8}M${x - 8} 46.500H${x + 8}M${x - 8} 53H${x + 8}" stroke="#fff" stroke-opacity="0.45" stroke-width="1.500"/></g>`;
  return `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0.86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><rect x="-4" y="-4" width="568" height="118" fill="url(#${id})"/>
    <path d="M124 40H436" stroke="${GRID}" stroke-width="9" stroke-linecap="round"/>
    ${gear(132, 'outL')}${gear(428, 'outR')}${gear(149, 'inL')}${gear(411, 'inR')}
    <circle cx="280" cy="40" r="27" fill="${INK}"/><path data-k="motor" d="M280 40V20" stroke="#fff" stroke-width="5.500" stroke-linecap="round"/>
    ${t(140, 86, left, { k: 'nameL' })}${t(280, 90, 'One motor', { c: INK, w: 600 })}${t(420, 86, right, { k: 'nameR' })}`;
};
function setDrive(k, { l, r, turn, cl, cr }) {
  k.motor.setAttribute('transform', `rotate(${f1(turn)} 280 40)`);
  k.inL.setAttribute('transform', `translate(${f1(lerp(34, 0, l))} 0)`);
  k.inR.setAttribute('transform', `translate(${f1(lerp(-34, 0, r))} 0)`);
  [['L', l, cl], ['R', r, cr]].forEach(([s, v, c]) => {
    [`in${s}`, `out${s}`].forEach((n) => k[n].setAttribute('fill', v > 0.6 ? c : '#9aa4b3'));
    set(k[`name${s}`], { fill: v > 0.6 ? c : MUTED, 'font-weight': v > 0.6 ? 700 : 500 });
  });
}

/* ══ Hand robot ══════════════════════════════════════════════════════════ */
const zy = ([u, v]) => [300 + 1.6 * (550 - u), 288 + 1.6 * (v - 371)];
const HP = [556, 480];
const HE = [344, 407];
const HQ = [516, 433];
const HF = [317, 472];
const [TP, TE, TQ, TF] = [[650, 240], [619, 663], [710, 181], [574, 606]].map(zy);
const fingerBar = fourBar(HP, HE, HQ, HF);
const thumbBar = fourBar(TP, TE, TQ, TF);
const BLOCKS = [270, 222, 252, 340]; // where the finger blocks sit in the model
const table = (s, rows, bones) => {
  const f = unpack(s, Float32Array);
  const n = bones * 12;
  return (u) => {
    const x = clamp(u) * (rows - 1);
    const i = Math.min(rows - 2, Math.floor(x));
    const k = x - i;
    return Array.from({ length: n }, (_, j) => lerp(f[i * n + j], f[(i + 1) * n + j], k));
  };
};
let HAND;
function handModel() {
  if (HAND) return HAND;
  const m = MODELS.hand;
  const g = groupsOf('handRobot');
  const [fingers, thumb, pinch] = [table(m.F, 9, 12), table(m.T, 9, 3), table(m.P, 9, 3)];
  const slideAt = (u, i) => {
    const x = clamp(u) * 8;
    const n = Math.min(7, Math.floor(x));
    return lerp(m.slide[n][i], m.slide[n + 1][i], x - n);
  };
  HAND = {
    robot: kitMesh('handRobot'),
    hand: mesh('hand', () => skin(m, { mat: 9, id: 900, bones: 17, smooth: true })),
    /** uF, uT: how far the finger and thumb drives have moved; pin: thumb tip toward the index finger */
    pose({ uF = 0, uT = 0, pin = 0, inF = 0, inT = 0, whole = null }) {
      const dF = lerp(m.dF[0], m.dF[1], uF);
      const dT = -lerp(m.dT[0], m.dT[1], uT);
      const [f, h] = [fingerBar(dF), thumbBar(dT)];
      const G = MODELS.handRobot.g.map(() => null);
      G[g.l430] = turnXY(dF, HP);
      G[g.l420] = turnXY(f.follow, HQ);
      G[g.frame] = turnXY(f.r, HE, f.E);
      BLOCKS.forEach((x, i) => {
        const s = slideAt(uF, i) - x;
        G[g[`blk${i}`]] = mul(G[g.frame], shift(s, s * 0.049, 0));
      });
      G[g.barF] = shift(0, 0, lerp(34, 0, inF));
      G[g.barT] = shift(0, 0, lerp(48, 0, inT));
      G[g.l830] = turnZY(dT, TP);
      G[g.l820] = turnZY(h.follow, TQ);
      G[g.seat] = turnZY(h.r, TE, h.E);
      const T = MODELS.handRobot.g.map(() => null);
      const dye = (names, c, a) => names.forEach((n) => (T[g[n]] = [...c, a]));
      dye(['l430', 'l420', 'frame', 'blk0', 'blk1', 'blk2', 'blk3'], PALE.blue, 0.85 * inF);
      dye(['barF', 'wheelF'], DEEP.blue, 0.8 * inF);
      dye(['l830', 'l820', 'seat'], PALE.red, 0.85 * inT);
      dye(['barT', 'wheelT'], DEEP.red, 0.8 * inT);
      const B = new Float32Array(54 * 4);
      const a = thumb(uT);
      const b = pinch(uT);
      [UNIT, a.map((v, i) => lerp(v, b[i], pin)), fingers(uF), UNIT].reduce((at, r) => (B.set(r, at), at + r.length), 0);
      if (whole) {
        for (let i = 0; i < G.length; i++) G[i] = mul(whole, G[i] || UNIT);
        for (let i = 0; i < 16; i++) B.set(mul(whole, Array.from(B.subarray(i * 12, i * 12 + 12))), i * 12);
      }
      return { G, T, B };
    },
    items(p, fadeX = 1290) {
      return [
        { mesh: HAND.robot, groups: p.G, tints: p.T },
        { mesh: HAND.hand, bones: p.B, fade: [-1 / 150, 0, 0, fadeX / 150] },
      ];
    },
  };
  return HAND;
}
const mixView = (a, b, k) => ({
  az: lerp(a.az, b.az, k),
  el: lerp(a.el, b.el, k),
  scale: lerp(a.scale, b.scale, k),
  at: a.at.map((v, i) => lerp(v, b.at[i], k)),
  to: a.to.map((v, i) => lerp(v, b.to[i], k)),
});
export function hand(svg) {
  const st = stage(svg);
  const M = handModel();
  svg.innerHTML = `${drive('dh', 'Four fingers', 'Thumb')}${t(8, 552, '', { a: 'start', k: 'view', c: INK, w: 600 })}${t(552, 552, '', { a: 'end', k: 'mode', w: 700 })}`;
  const k = parts(svg);
  const whole = { az: 36, el: 15, scale: 0.375, at: [470, 262, 290], to: [276, 332] };
  const side = { az: 17, el: 8, scale: 0.385, at: [520, 300, 250], to: [276, 338] };
  const front = { az: 72, el: 9, scale: 0.37, at: [440, 262, 220], to: [262, 338] };
  const tips = { az: 13, el: 3, scale: 0.5, at: [520, 470, 250], to: [276, 332] };
  let p = 0;
  let still = true; // no motion wanted: the last picture is the pinch
  const twice = (a, b) => (1 - Math.cos(4 * Math.PI * lin(p, a, b))) / 2; // there and back, two times
  function pose() {
    const home = seg(p, 1, 1.1); // on the way back to the start
    const inF = Math.max(seg(p, 0.05, 0.11) * (1 - seg(p, 0.38, 0.43)), seg(p, 0.76, 0.81)) * (1 - home);
    const inT = seg(p, 0.44, 0.5) * (1 - home);
    const [f, h, both] = [twice(0.1, 0.34), twice(0.48, 0.7), still && p === 1 ? 1 : twice(0.82, 1)];
    const uF = Math.max(f, both);
    const uT = Math.max(h * 0.95, both * 0.6);
    let v = mixView(whole, side, seg(p, 0.03, 0.13));
    v = mixView(v, front, seg(p, 0.38, 0.5));
    v = mixView(v, tips, seg(p, 0.76, 0.86));
    v = mixView(v, whole, home);
    st.frame([{ items: M.items(M.pose({ uF, uT, pin: seg(p, 0.77, 0.86) * (1 - home), inF, inT })) }], v);
    setDrive(k, { l: inF, r: inT, turn: 250 * Math.max(uF, uT / 0.95), cl: BLUE, cr: RED });
  }
  return {
    scroll(v) {
      p = v;
      const mode = p < 0.05 || p > 1.03 ? -1 : p < 0.41 ? 0 : p < 0.76 ? 1 : 2;
      k.view.textContent = mode === 1 ? 'Front view' : mode < 0 ? '' : 'Side view';
      k.mode.textContent = ['Bends four fingers', 'Moves the thumb', 'Both: a pinch'][mode] || '';
      k.mode.setAttribute('fill', [BLUE, RED, INK][mode] || INK);
      pose();
    },
    live(time, dt, v) {
      if (!v && !p) return; // waits at the start
      still = false;
      beat();
      this.scroll(v);
    },
  };
}

/* ══ Shoulder robot ══════════════════════════════════════════════════════ */
const SO = [803, 478];
const SA = [793, 167];
const SG = [858, 466];
const SD = [313, 542];
const CRANK = 85;
const ROD = Math.hypot(488, 75);
const shoulderBar = fourBar(SO, SA, SG, SD);
const put = (m, [x, y]) => [m[0] * x + m[1] * y + m[3], m[4] * x + m[5] * y + m[7]];
function shoulderPose(d, c) {
  const link = shoulderBar(d);
  const M = turnXY(link.r, SA, link.E);
  const crank = [SO[0] + CRANK * Math.sin(rad(c)), SO[1] - CRANK * Math.cos(rad(c))];
  const pin = rot([crank[0] - link.E[0] + SA[0], crank[1] - link.E[1] + SA[1]], SA, -link.r);
  const x = pin[0] - Math.sqrt(ROD * ROD - (468 - pin[1]) ** 2);
  return { link, M, crank, x, pin: put(M, [x, 468]), grip: put(M, [x - 243, 468]) };
}
const S0 = shoulderPose(0, 0);
/** Undo a rigid move */
const back = (m) => {
  const r = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0];
  [0, 1, 2].forEach((i) => (r[i * 4 + 3] = -(r[i * 4] * m[3] + r[i * 4 + 1] * m[7] + r[i * 4 + 2] * m[11])));
  return r;
};
const HELD = back(mul(S0.M, shift(S0.x, 0, 0)));
export function shoulder(svg) {
  const st = stage(svg);
  const g = groupsOf('shoulderRobot');
  const robot = kitMesh('shoulderRobot');
  const person = mesh('p-mann', () => skin(MODELS.person.mann, { mat: 8, id: 900, bones: 8, smooth: true }));
  const armAt = table(MODELS.arm.table, 9, 7);
  const [a0, a1] = MODELS.arm.ang;
  const REST = Array.from(unpack(MODELS.arm.rest, Float32Array)); // arm and hand, holding the grip
  const [MID, AMP] = [-7, 53]; // degrees up and down
  svg.innerHTML = `${drive('ds', 'Linkage', 'Crank')}
    ${tail('a', BLUE)}${tail('b', GREEN)}${tail('c', GREEN, 14, 4.5)}
    <circle data-k="pin" r="5.500" fill="${GREEN}" stroke="#fff" stroke-width="2"/><circle data-k="mark" r="9" stroke="#fff" stroke-width="2.500"/>
    <g data-k="tags">${[['t0', 'Grip'], ['t1', 'Forearm cuff'], ['t2', 'Upper-arm cuff'], ['t3', 'Motor']]
      .map(([n, s]) => `<path data-k="${n}l" stroke="#8a93a3" stroke-width="1.500"/><circle data-k="${n}c" r="3" fill="#5b6470"/>${t(0, 0, s, { k: n, c: INK, halo: true })}`)
      .join('')}</g>
    ${t(8, 578, 'Up and down', { a: 'start', k: 'm0', halo: true })}${t(8, 600, 'Flexion, extension', { a: 'start', size: 15, halo: true })}
    ${t(552, 578, 'Forward and back', { a: 'end', k: 'm1', halo: true })}${t(552, 600, 'Abduction, adduction', { a: 'end', size: 15, halo: true })}`;
  const k = parts(svg);
  let p = 0;
  function pose() {
    const phase = 2 * Math.PI * lin(p, 0.12, 0.46); // up, down and back once
    const turned = 720 * lin(p, 0.56, 1); // the crank turns twice
    const spin = turned % 360;
    const home = seg(p, 1, 1.1); // on the way back to the start
    const run = seg(p, 0.12, 0.2);
    const level = seg(p, 0.46, 0.56);
    const second = seg(p, 0.56, 0.62) * (1 - home);
    const swing = (x) => lerp(lerp(0, MID + AMP * Math.sin(Math.max(0, x) + Math.asin(-MID / AMP)), run), 0, level);
    const d = swing(phase);
    const c = p > 0.56 ? spin : d;
    const s = shoulderPose(d, c);
    const G = MODELS.shoulderRobot.g.map(() => null);
    G[g.l200] = turnXY(d, SO);
    G[g.l400] = turnXY(s.link.follow, SG);
    G[g.l300] = s.M;
    G[g.cuffU] = second > 0.5 ? shift(0, 0, 1e6) : s.M; // only used for up and down
    G[g.crank] = turnXY(c, SO);
    G[g.shaft] = G[g.crank];
    G[g.clutch] = mul(G[g.crank], shift(0, 0, lerp(-2, 6, second)));
    G[g.slider] = mul(s.M, shift(s.x, 0, 0));
    G[g.rod] = turnXY(ang(s.pin, s.crank), [0, 0], s.pin);
    const T = MODELS.shoulderRobot.g.map(() => null);
    const lift = Math.min(1, seg(p, 0.05, 0.11)) * (1 - seg(p, 0.5, 0.56));
    ['l200', 'l300', 'l400'].forEach((n) => (T[g[n]] = [...PALE.blue, 0.85 * lift]));
    ['crank', 'rod'].forEach((n) => (T[g[n]] = [...DEEP.green, 0.9 * second]));
    T[g.slider] = [...PALE.green, 0.5 * second];
    T[g.clutch] = [...(second > 0.5 ? DEEP.green : DEEP.blue), 0.9 * Math.max(lift, second)];
    // grip and cuffs carry the arm, so hand and handle never move against each other;
    // the shoulder girdle takes up what is left
    const D = mul(mul(s.M, shift(s.x, 0, 0)), HELD);
    const joint = put(D, SO);
    const slip = [joint[0] - SO[0], joint[1] - SO[1]];
    const rows = armAt((wrap180(ang(SO, s.grip) - 180) - a0) / (a1 - a0));
    const B = new Float32Array(54 * 4);
    B.set(UNIT); // the trunk stays still
    for (let i = 0; i < 7; i++) {
      let m;
      if (i < 2) {
        m = rows.slice(i * 12, i * 12 + 12);
        const w = i ? 0.75 : 0.45;
        m[3] += slip[0] * w;
        m[7] += slip[1] * w;
      } else m = mul(D, REST.slice((i - 2) * 12, (i - 1) * 12));
      B.set(m, (i + 1) * 12);
    }
    const fade = [0, -1 / 150, 0, 1090 / 150];
    const machine = { mesh: robot, groups: G, tints: T, fade: [0, -1 / 200, 0, 1330 / 200] };
    const all = [machine, { mesh: person, bones: B, fade }];
    const ghost = lerp(1, 0.52, second);
    const at = st.frame(ghost < 1 ? [{ items: [machine] }, { items: all, mix: ghost }] : [{ items: all }], {
      az: lerp(47, 34, second),
      el: lerp(14, 9, second),
      scale: 0.37,
      at: [640, 470, 240],
      to: [290, lerp(336, 350, second)],
    });

    // the end of the grip leaves a fading trail
    const end = (q) => { const e = at([...q, 262]); return [e[0], e[1] + 36 * second]; }; // forward and back: just below the hand
    const lit = Math.max(lift * run, second);
    const steps = Array.from({ length: 17 }, (_, i) => i);
    const spinAt = (i, by) => Math.max(0, turned - i * by);
    drawTail(k, 'a', steps.map((i) => { const u = swing(phase - i * 0.05); return end(shoulderPose(u, u).grip); }), second > 0 ? 0 : lift);
    drawTail(k, 'b', steps.map((i) => end(shoulderPose(0, spinAt(i, 7)).grip)), second);
    drawTail(k, 'c', steps.slice(0, 15).map((i) => at([SO[0] + CRANK * Math.sin(rad(spinAt(i, 9))), SO[1] - CRANK * Math.cos(rad(spinAt(i, 9))), 128])), second);
    const m = end(s.grip);
    set(k.mark, { cx: f1(m[0]), cy: f1(m[1]), fill: second > 0.5 ? GREEN : BLUE });
    show(k.mark, lit);
    const q = at([...s.crank, 128]);
    set(k.pin, { cx: f1(q[0]), cy: f1(q[1]) });
    show(k.pin, second);

    // names of the parts, before anything moves
    const tags = Math.max(1 - run, home);
    show(k.tags, tags);
    if (tags > 0) {
      const cuff = put(s.M, [620, 540]);
      const fore = put(s.M, [s.x - 65, 508]);
      [
        ['t0', [...s.grip, 262], [44, 452], 'middle'],
        ['t1', [...fore, 174], [128, 500], 'middle'],
        ['t2', [...cuff, 191], [236, 540], 'middle'],
        ['t3', [SO[0], SO[1], -300], [46, 238], 'middle'],
      ].forEach(([n, a, b, side]) => {
        const e = at(a);
        const below = b[1] > e[1];
        k[`${n}l`].setAttribute('d', poly([e, [b[0], b[1] + (below ? -18 : 8)]]));
        set(k[`${n}c`], { cx: f1(e[0]), cy: f1(e[1]) });
        set(k[n], { x: b[0], y: b[1], 'text-anchor': side });
      });
    }
    setDrive(k, { l: seg(p, 0.04, 0.1) * (1 - seg(p, 0.48, 0.54)), r: seg(p, 0.54, 0.6) * (1 - home), turn: p > 0.56 ? spin : d * 2, cl: BLUE, cr: GREEN });
    set(k.m0, { fill: lift > 0.5 ? BLUE : MUTED, 'font-weight': lift > 0.5 ? 700 : 500 });
    set(k.m1, { fill: second > 0.5 ? GREEN : MUTED, 'font-weight': second > 0.5 ? 700 : 500 });
  }
  return {
    scroll(v) {
      p = v;
      pose();
    },
    live(time, dt, v) {
      if (!v && !p) return; // waits at the start
      beat();
      this.scroll(v);
    },
  };
}

/* ══ Wrist robot and movement speed ══════════════════════════════════════
   The wrist moves at the real 0.25, 0.5 and 0.75 Hz. Bars: oxy-hemoglobin in
   the left sensorimotor cortex, mean and standard error; the map over each
   brain has the same strength as its bar. */
const SPEEDS = [
  [0.25, 0.0001, 0.0003],
  [0.5, 0.0037, 0.0023],
  [0.75, 0.0004, 0.00075],
];
const PACE = ['4 s a cycle', '2 s a cycle', '1.3 s a cycle'];
// what the brain did, not what is good for recovery: that was not tested
const VERDICT = [[['Too slow'], '#5a6678', 'Slow'], [['Strongest', 'response'], BLUE, 'Medium'], [['Too fast'], RED, 'Fast']];
/* a speedometer: slow on the left, fast on the right, the good zone in the middle */
const DIAL = [498, 80, 50];
const onDial = (deg, r) => `${f1(DIAL[0] + r * Math.cos(rad(deg)))} ${f1(DIAL[1] - r * Math.sin(rad(deg)))}`;
const arc = (a, b, c, w) => `<path d="M${onDial(a, DIAL[2])}A${DIAL[2]} ${DIAL[2]} 0 0 1 ${onDial(b, DIAL[2])}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const NEEDLE = [152, 90, 28];
const dial = `${arc(180, 121, '#c3cddb', 12)}${arc(117, 63, BLUE, 12)}${arc(59, 0, '#eab0ab', 12)}<path data-k="needle" d="M-4.5 0L0 -43L4.5 0A4.5 4.5 0 0 1 -4.5 0Z" fill="${INK}"/>${t(DIAL[0] - 46, DIAL[1] + 19, 'slow', { size: 14 })}${t(DIAL[0] + 46, DIAL[1] + 19, 'fast', { size: 14 })}`;
/* About the range in the paper's photographs: hand 50° down, 38° up; the parts keep clear of each other */
const DOWN = 50;
const UP = 38;
const wristAt = (hz, s) => (DOWN - UP) / 2 + ((DOWN + UP) / 2) * Math.sin(2 * Math.PI * hz * s);
const GEARS = [[872, 474, 48], [960, 476, 46], [1070, 474, 70], [1076, 338, 72], [1170, 334, 28]];
export function speed(svg) {
  const st = stage(svg);
  const M = handModel();
  const g = groupsOf('wristRobot');
  const hg = groupsOf('handRobot');
  const rig = kitMesh('wristRobot');
  const ZERO = 636; // foot of the bars
  const KB = 22000;
  const cols = [96, 280, 464];
  svg.innerHTML = `
    ${VERDICT.map(([say, c], i) => `<g data-k="say${i}" class="fig-word">${say.map((line, n) => t(8, 40 - (say.length - 1) * 5 + n * 35, line, { a: 'start', size: say.length > 1 ? 34 : 38, w: 700, c })).join('')}</g>`).join('')}
    ${t(8, 70, '', { a: 'start', k: 'pace' })}
    ${dial}
    ${t(24, 398, 'Brain response', { a: 'start', c: INK, w: 600 })}
    ${scale(536, 398, 98, 'cb3')}
    ${SPEEDS.map(([hz, v, se], i) => {
      const x = cols[i];
      const best = hz === 0.5;
      const c = best ? BLUE : SEC;
      return `<g data-k="col${i}"><path data-k="wave${i}" fill="none" stroke="${c}" stroke-width="2.500" stroke-linejoin="round"/><circle data-k="dot${i}" r="5" fill="${c}"/>
        <g data-k="brain${i}">${brain(ART.brainL, '', `<image data-k="glow${i}" href="assets/figures/map-wrist.webp" x="-100" y="-75" width="200" height="150"/>`)}${best ? [0, 1].map((n) => `<circle data-k="ring${n}" cx="5" cy="-38" fill="none" stroke="#d8432b" stroke-width="3" opacity="0"/>`).join('') : ''}</g>
        <rect data-k="bar${i}" x="${x - 30}" width="60" fill="${c}" fill-opacity="${best ? 1 : 0.6}"/>
        <path data-k="se${i}" d="M${x} ${f1(ZERO - (v + se) * KB)}V${f1(ZERO - (v - se) * KB)}M${x - 7} ${f1(ZERO - (v + se) * KB)}h14M${x - 7} ${f1(ZERO - (v - se) * KB)}h14" stroke="${INK}" stroke-width="1.500"/>
        ${t(x, 662, VERDICT[i][2], { c: best ? BLUE : INK, w: 700, size: 18 })}${t(x, 685, `${hz} Hz`, {})}</g>`;
    }).join('')}
    <path d="M20 ${ZERO}H540" stroke="${INK}" stroke-width="1.500"/>`;
  const k = parts(svg);
  let time = 4.35;
  let p = 0;
  const show3 = [0, 2, 1]; // slow, fast, then the speed that worked best
  function pose() {
    const home = seg(p, 1, 1.1); // on the way back to the start
    const x = p < 0.3 ? 0 : p < 0.38 ? seg(p, 0.3, 0.38) : p < 0.62 ? 1 : 1 + seg(p, 0.62, 0.7);
    const i = Math.min(1, Math.floor(x));
    const mix = (of) => lerp(lerp(of(show3[i]), of(show3[i + 1]), x - i), of(show3[0]), home);
    const a = mix((n) => wristAt(SPEEDS[n][0], time));
    const now = show3[home > 0.5 ? 0 : Math.round(x)];
    const W = turnXY(-a, GEARS[0]);
    const pose3 = M.pose({ uF: 0.12, uT: 0, whole: W });
    pose3.G[hg.aft] = shift(0, 0, 1e6); // the hand robot's own forearm rest is not used here
    const G = MODELS.wristRobot.g.map(() => null);
    G[g.joint] = W;
    G[g.g0] = W;
    let r = -a;
    for (let n = 1; n < 5; n++) {
      r *= -GEARS[n - 1][2] / GEARS[n][2];
      G[g[`g${n}`]] = turnXY(r, GEARS[n]);
    }
    st.frame([{ items: [...M.items(pose3, 1400), { mesh: rig, groups: G, id: 300 }] }], { az: 9, el: 7, scale: 0.214, at: [872, 474, 0], to: [334, 192], ink: 0.85 });
    k.pace.textContent = PACE[now];
    k.pace.setAttribute('y', 35 * VERDICT[now][0].length + 32);
    // the words change places quietly; only the wrist and the pens keep the pace
    VERDICT.forEach((_, n) => k[`say${n}`].classList.toggle('is-on', n === now));
    k.needle.setAttribute('transform', `translate(${DIAL[0]} ${DIAL[1]}) rotate(${f1(90 - mix((n) => NEEDLE[n]))})`);
    // at the right speed the brain answers every cycle
    const answer = seg(p, 0.84, 0.92) * (1 - home);
    [0, 1].forEach((n) => {
      const u = (time * 0.5 + n * 0.5) % 1;
      set(k[`ring${n}`], { r: f1(14 + 62 * u), opacity: (answer * 0.75 * (1 - u) ** 1.5).toFixed(2) });
    });
    SPEEDS.forEach(([hz], n) => {
      const cx = cols[n];
      const pts = [];
      for (let m = 0; m <= 60; m++) pts.push([cx - 72 + m * 2.4, 351 + (wristAt(hz, time - ((60 - m) / 60) * 4) / DOWN) * 17]);
      k[`wave${n}`].setAttribute('d', poly(pts));
      const e = pts[60];
      set(k[`dot${n}`], { cx: f1(e[0]), cy: f1(e[1]) });
      show(k[`col${n}`], (p > 0.96 && p < 1.05) || n === now ? 1 : 0.42);
    });
  }
  return {
    scroll(v) {
      p = v;
      const at = [0.08, 0.72, 0.4];
      SPEEDS.forEach(([, val], i) => {
        const q = seg(p, at[i], at[i] + 0.2) * (1 - seg(p, 1, 1.1));
        const h = Math.max(1, val * KB * q);
        set(k[`bar${i}`], { y: f1(ZERO - h), height: f1(h) });
        show(k[`se${i}`], clamp((q - 0.8) * 5));
        show(k[`glow${i}`], q * Math.min(1, val / 0.0037));
        // the brain stands on its bar
        k[`brain${i}`].setAttribute('transform', `translate(${cols[i]} ${f1(ZERO - 50 - (val + SPEEDS[i][2]) * KB * q)}) scale(0.74)`);
      });
      pose();
    },
    live(s, dt, v) {
      time += dt;
      beat();
      this.scroll(v);
    },
  };
}
