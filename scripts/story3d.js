/**
 * The story of a cup, in 3D: a round toy, a cup, and a chain of dominoes that
 * stands for everything between the wish and the movement.
 * Every moment is worked out from the step and the time since it began, so a
 * step can be shown at any point, finished or not.
 */
import { TOY } from '../data/toy.js?v=20261224b';
import { clamp, seg, lin, lerp, smooth, player } from './draw.js?v=20261224b';
import { LONG, RUN as T1, WAVE } from './figures-story.js?v=20261224b';
import { room, block, lathe, string, plate, add, sub, dot, cross, unit, pose, STILL, swing, turn, times } from './toy3d.js?v=20261224b';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const DEG = Math.PI / 180;
const UP = [0, 1, 0];
const TY = TOY.table; // the top of the table

/* ── The chain: 36 dominoes from the wish to the cup, 8 back ────────────── */
const OUT = 36;
const BACK = 8;
const N = OUT + BACK;
const SIZE = { h: 0.46, w: 0.27, d: 0.078 };
/* first tile of each link, its colour */
const LINKS = [
  [0, '#cbb9f8'], [4, '#b29bf3'], [9, '#977bea'], [14, '#f6c945'], [22, '#f2a437'], [30, '#dd4f45'], [OUT, '#45c290'], [OUT + 4, '#2f74dc'],
];
const HUE = Array.from({ length: N }, (_, i) => hex(LINKS.filter(([from]) => from <= i).pop()[1]));
const [BLUE, RED, PALE] = [hex('#2f74dc'), hex('#ff2d1f'), hex('#d9d3cb')];
/** Tiles at even distances along a curve through points on the table */
function track(ctrl, n) {
  const p = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const [a, b, c, d] = [ctrl[Math.max(0, i - 1)], ctrl[i], ctrl[i + 1], ctrl[Math.min(ctrl.length - 1, i + 2)]];
    for (let t = 0; t < 1; t += 0.02) p.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
  }
  p.push(ctrl[ctrl.length - 1]);
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const gap = s[s.length - 1] / (n - 1);
  const at = (v) => {
    let i = 1;
    while (i < s.length - 1 && s[i] < v) i += 1;
    const k = clamp((v - s[i - 1]) / (s[i] - s[i - 1]));
    return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)];
  };
  return {
    gap,
    tiles: Array.from({ length: n }, (_, i) => {
      const [a, b, c] = [at(Math.max(0, (i - 0.4) * gap)), at(i * gap), at((i + 0.4) * gap)];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      return { x: b[0], z: b[1], tx: (c[0] - a[0]) / l, tz: (c[1] - a[1]) / l };
    }),
  };
}
const outward = track([[1.45, 1.28], [2.18, 1.62], [2.5, 2.5], [2.12, 3.5], [1.05, 4.08], [-0.2, 4.14], [-1.45, 4.02], [-2.4, 3.42], [-2.56, 2.72], [-2.02, 2.28]], OUT);
const inward = track([[-0.74, 2.26], [-0.2, 2.5], [0.2, 2.16], [0.2, 1.5], [0.08, 0.98]], BACK);
const TILES = [...outward.tiles, ...inward.tiles];
const GAP = (i) => (i < OUT ? outward.gap : inward.gap);
/** How far a tile leans when it rests on the next one, which leans by t */
const behind = (t, gap) => t + Math.asin(clamp((gap * Math.cos(t) - SIZE.d) / SIZE.h, -1, 1));
/** The dominoes from..to have fallen as far as w (counted from `from`) */
function fall(ang, from, to, w) {
  if (w <= 0) return;
  const n = Math.min(to - from - 1, Math.floor(w));
  const u = w - n;
  const touch = behind(0, GAP(from));
  let t = touch * Math.min(1, u) ** 1.35;
  if (u > 1) t += (Math.PI / 2 - touch) * Math.min(1, (u - 1) / 1.6) ** 1.8; // nothing left to lean on
  for (let i = from + n; i >= from; i--) {
    ang[i] = Math.max(ang[i], t);
    t = behind(t, GAP(from));
  }
}
/** A quantity that goes through [time, value] pairs in straight lines */
const through = (knots, s) => {
  if (s <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) if (s < knots[i][0]) return lerp(knots[i - 1][1], knots[i][1], (s - knots[i - 1][0]) / (knots[i][0] - knots[i - 1][0]));
  return knots[knots.length - 1][1];
};

/* ── The toy ────────────────────────────────────────────────────────────── */
const raw = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
function toyMesh() {
  const v = raw(TOY.v, Int16Array);
  const n = raw(TOY.n, Int8Array);
  const a = raw(TOY.a, Uint8Array);
  const b = raw(TOY.b, Uint8Array);
  const w = raw(TOY.w, Uint8Array);
  return {
    p: Array.from(v, (x) => x / TOY.q),
    n: Array.from(n, (x) => x / 127),
    k: Array.from(a).flatMap((x, i) => [x / 255, b[2 * i], b[2 * i + 1], w[i] / 255]),
    i: Array.from(raw(TOY.t, Uint16Array)),
  };
}
const [S0, E0, W0, PALM] = [TOY.S, TOY.E, TOY.W, TOY.palm];
const [LU, LF] = [Math.hypot(...sub(E0, S0)), Math.hypot(...sub(W0, E0))];
const SIDE = cross(UP, PALM); // toward the thumb
const HOLD = 0.64; // from the wrist to the middle of a cup in the hand
const CUP = { r: 0.3, h: 0.7 };
const SET = [-1.3, TY + CUP.h / 2, 2.05]; // the cup on the table
const wristFor = (c) => add(c, PALM, -HOLD);
const AT_CUP = wristFor(SET);
const REST = add(add(AT_CUP, PALM, -0.5), [0.08, -0.02, 0]);
const HIGH = wristFor([-1.5, 2.3, 1.72]);
const CHEER = wristFor([-1.72, 2.95, 1.7]);
/** Joints for a hand at w, tilted by tip */
function joints({ w, tip, look, hop }) {
  let d = sub(w, S0);
  const far = Math.min(Math.hypot(...d), (LU + LF) * 0.998);
  d = unit(d);
  const wr = add(S0, d, far);
  const c = (LU * LU + far * far - LF * LF) / (2 * LU * far);
  let out = [-1.05, -0.8, -0.1];
  out = unit(sub(out, d.map((x) => x * dot(out, d))));
  const e = add(add(S0, d, LU * c), out, LU * Math.sqrt(Math.max(0, 1 - c * c)));
  const up = [0, hop, 0];
  const R = times(turn(SIDE, tip[0]), turn(PALM, tip[1]));
  const H = times(turn(UP, look[0]), turn([1, 0, 0], look[1]));
  const M = [
    pose(STILL, [0, 0, 0], up),
    pose(swing(unit(sub(E0, S0)), unit(sub(e, S0))), S0, add(S0, up)),
    pose(swing(unit(sub(W0, E0)), unit(sub(wr, e))), E0, add(e, up)),
    pose(R, W0, add(wr, up)),
    pose(H, TOY.neck, add(TOY.neck, up)),
  ];
  return { M, wr: add(wr, up), R };
}
const inHand = ({ wr, R }) => add(wr, R.map((r) => dot(r, PALM) * HOLD));
/** Three fingers and a thumb round a cup that may not be there; curl 0: open, 1: closed */
function fingers({ wr, R }, curl) {
  const out = { p: [], n: [], i: [] };
  const mid = PALM.map((x) => x * HOLD);
  const put = (a, h, r) => {
    const q = add(add(add(mid, PALM, -Math.cos(a) * r), SIDE, -Math.sin(a) * r), UP, h);
    return add(wr, R.map((row) => dot(row, q)));
  };
  const one = (h0, h1, from, to, fat) => {
    const n = 9;
    const pts = Array.from({ length: n + 2 }, (_, j) => {
      const u = Math.min(1, j / n);
      return put((from + (to - from) * u) * DEG, lerp(h0, h1, u), CUP.r + 0.085 + (1 - curl) * 0.16 * u);
    });
    const end = unit(sub(pts[n], pts[n - 1]));
    pts[n + 1] = add(pts[n], end, fat * 0.62);
    string(pts, pts.map((_, j) => (j <= n - 1 ? fat * (1 - 0.012 * j) : j === n ? fat * 0.8 : fat * 0.2)), 10, out);
  };
  [0.2, 0, -0.2].forEach((h) => one(h * 0.9, h, 8, lerp(62, 142, curl), 0.112));
  one(0.02, 0.12, -8, -lerp(52, 112, curl), 0.105);
  return out;
}

/* ── One moment ─────────────────────────────────────────────────────────── */
const VIEW = {
  near: { at: [-0.25, 2.36, 0.9], w: 5.3, h: 5.2, az: -14, el: 13 },
  all: { at: [0, 2.0, 1.9], w: 6.9, h: 6.7, az: -6, el: 29 },
  lift: { at: [-0.35, 2.4, 1], w: 5.4, h: 5.3, az: -12, el: 16 },
};
const cam = ({ at, w, h, az, el }) => [...at, w, h, az, el];
const between = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const zero = () => new Array(N).fill(0);
const still = () => ({ cam: cam(VIEW.near), ang: zero(), grow: zero(), drop: zero(), red: zero(), blue: zero(), worn: zero(), ghost: zero(), w: REST.slice(), tip: [0, 0], curl: [0], look: [0, 0.12], hop: [0], cup: SET.slice(), held: [0], ball: [0, 3.4, 0.9, 0], ring: [0, 0, 0, 0] });
const mix = (a, b, k) => Object.fromEntries(Object.keys(b).map((n) => [n, between(a[n], b[n], k)]));
/** Turns the face toward a point on the table */
const look = (q, k = 0.62) => {
  const d = sub(q, TOY.head);
  return [Math.atan2(d[0], d[2]) * k, Math.atan2(-d[1], Math.hypot(d[0], d[2])) * k * 0.8];
};
/** The hand goes to the cup (a..b), closes, lifts it to `top` (c..d) */
function take(o, s, [a, b, c, d], top = HIGH) {
  const go = seg(s, a, b);
  const up = seg(s, c, d);
  o.w = between(REST, AT_CUP, go);
  o.curl = [seg(s, b - 0.08, c)];
  if (up > 0) {
    o.w = add(between(AT_CUP, top, up), [0, 0.12 * Math.sin(Math.PI * up), 0]);
    o.cup = null; // goes with the hand
  }
}
/** …and puts it back: the first `long` seconds of a step */
function give(o, s, long, from) {
  const k = 1 - seg(s, 0, long * 0.62);
  if (k > 0) {
    o.w = add(between(AT_CUP, from, k), [0, 0.1 * Math.sin(Math.PI * k), 0]);
    o.curl = [1];
    o.cup = null;
  } else {
    o.w = between(AT_CUP, REST, seg(s, long * 0.72, long));
    o.curl = [1 - seg(s, long * 0.62, long * 0.78)];
  }
}
const pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
const FIRST = TILES[0];
/** The wish leaves the head and lands on the first tile */
function wish(o, s, from, to) {
  const u = lin(s, from, to);
  if (s < from - 0.25 || s > to + 0.5) return;
  const [a, b] = [[0.42, 3.95, 0.86], [FIRST.x - FIRST.tx * 0.12, TY + SIZE.h + 0.06, FIRST.z - FIRST.tz * 0.12]];
  const q = between(a, b, u);
  q[1] += Math.sin(Math.PI * u) * 0.75;
  const after = s - to;
  if (after > 0) q[1] += 0.9 * after - 2.6 * after * after;
  o.ball = [q[0] - (after > 0 ? after * FIRST.tx * 0.5 : 0), q[1], q[2], 0.125 * seg(s, from - 0.25, from) * (1 - seg(s, to + 0.12, to + 0.45))];
}
const HEAD = (w) => TILES[Math.round(clamp(w, 0, OUT - 1))];
/** The chain breaks: what is wrong, and how far the wave gets */
const BREAK = {
  stroke: { spot: 11, gone: [10, 11, 12], run: [[0, 0], [0.62, 10], [1.0, 12.8]], stop: 10 },
  cord: { spot: 17, gone: [16, 17, 18], run: [[0, 0], [0.86, 16], [1.24, 18.8]], stop: 16 },
  parkinson: { spot: 5.5, slow: [3, 4, 5, 6, 7, 8], run: [[0, 0], [0.2, 3], [1.75, 9], [2.75, OUT], [3.1, OUT + 2.6]], stop: OUT },
  ms: { spot: 21, thin: [15, 17, 19, 21, 23, 25], run: [[0, 0], [0.7, 15], [2.0, 22], [2.45, 24.8]], stop: 22 },
};
const KIND = ['stroke', 'cord', 'parkinson', 'ms'];
function moment(step, s, up0) {
  const o = still();
  const down = up0 ? 0.95 : 0; // seconds to put the cup back first
  if (step <= 0) {
    if (step < 0) return o;
    take(o, s, [0.1, 0.62, 0.8, 1.55]);
    const sip = seg(s, 1.6, 1.95) * (1 - seg(s, 2.2, 2.6));
    o.tip = [-0.42 * sip, 0];
    o.look = [lerp(-0.18, 0, seg(s, 0.8, 1.5)), lerp(0.28, -0.06, seg(s, 0.8, 1.5))];
    return o;
  }
  const all = cam(VIEW.all);
  if (step === 1) {
    for (let i = 0; i < N; i++) o.grow[i] = pop(lin(s, 0.5 + i * 0.022, 0.95 + i * 0.022));
    const t = s - T1;
    const w = through(WAVE, t);
    if (t > 0) {
      fall(o.ang, 0, OUT, w);
      fall(o.ang, OUT, N, through([[5.75, 0], [6.6, BACK], [6.95, BACK + 2.6]], t));
    }
    if (s < 1.2) give(o, s, 1.1, up0 || AT_CUP);
    else take(o, t, [4.25, 4.8, 4.98, 5.75]);
    if (!up0 && s < 1.2) o.w = REST.slice();
    wish(o, s, T1 - 0.5, T1);
    const shake = seg(t, 5.55, 5.8) * (1 - seg(t, 6.2, 6.7));
    o.tip = [0.17 * shake * Math.sin(t * 17), 0.13 * shake * Math.sin(t * 13 + 1)];
    // the eye of the camera follows the wave
    const near = [-6, -3, 0, 3, 6].map((k) => HEAD(w + k));
    const mid = [near.reduce((x, q) => x + q.x, 0) / 5, TY + 0.36, near.reduce((x, q) => x + q.z, 0) / 5];
    const follow = [...mid, 3.3, 2.9, lerp(all[5], -4, 0.5), 33];
    o.cam = between(cam(VIEW.near), all, seg(s, 0.1, 1.1));
    o.cam = between(o.cam, follow, seg(t, -0.35, 0.75));
    o.cam = between(o.cam, cam(VIEW.lift), seg(t, 4.35, 5.4));
    const q = HEAD(w);
    o.look = between(look([FIRST.x, TY, FIRST.z]), look([q.x, TY, q.z]), seg(t, 0, 0.5));
    o.look = between(o.look, [-0.12, 0.02], seg(t, 5, 5.7));
    o.look = between([0, 0.1], o.look, seg(s, 0.6, 1.1));
    return o;
  }
  o.cam = all;
  o.grow.fill(1);
  if (step < 6) {
    const b = BREAK[KIND[step - 2]];
    const t = s - 1.05;
    const shown = seg(s, 0.3, 0.75);
    const pulse = 0.62 + 0.38 * Math.sin(s * 5.2);
    (b.gone || []).forEach((i) => {
      o.grow[i] = 1 - shown;
      o.ghost[i] = shown * pulse;
    });
    (b.slow || []).forEach((i) => (o.red[i] = shown * 0.8 * pulse));
    (b.thin || []).forEach((i) => {
      o.worn[i] = shown;
      o.red[i] = shown * 0.25 * pulse;
    });
    // a ring that spreads from the place where it breaks
    const [m, m1] = [TILES[Math.floor(b.spot)], TILES[Math.ceil(b.spot)]];
    const beat = (Math.max(0, s - 0.45) % 1.15) / 1.15;
    o.ring = [(m.x + m1.x) / 2, (m.z + m1.z) / 2, 0.42 + 0.5 * beat, shown * (1 - beat) ** 1.4];
    o.cam = cam({ ...VIEW.all, w: 6.2, h: 6.3, at: [clamp((m.x + m1.x) / 2, -0.3, 0.3), 1.98, 1.9] });
    wish(o, s, 0.6, 1.05);
    if (t > 0) fall(o.ang, 0, b.stop, through(b.run, t));
    if (up0) give(o, s, 0.9, up0);
    const sad = seg(t, 1.1, 1.9);
    o.look = between(look([TILES[Math.min(OUT - 1, b.stop)].x, TY, TILES[Math.min(OUT - 1, b.stop)].z]), [-0.28, 0.44], sad);
    if (step === 4) {
      // resting tremor; then a late, slow, small movement
      const tremble = 0.028 * seg(s, 0.7, 1) * Math.sin(s * 31);
      const go = seg(t, 1.9, 2.9);
      if (s > 0.9) {
        o.w = add(between(REST, AT_CUP, go), [tremble, tremble * 0.7, 0]);
        o.curl = [seg(t, 2.75, 3.0)];
        const lift = 0.34 * seg(t, 3.0, 3.5);
        if (lift > 0) {
          o.w[1] += lift;
          o.cup = null;
          o.tip = [tremble * 2.6, tremble * 2];
        }
      }
    }
    return o;
  }
  // everything mended: the missing pieces come in, the chain runs through
  const lost = [...BREAK.stroke.gone, ...BREAK.cord.gone];
  lost.forEach((i, j) => {
    const at = 0.75 + j * 0.13;
    const u = lin(s, at, at + 0.34);
    const after = s - at - 0.34;
    o.drop[i] = u < 1 ? 1.9 * (1 - u * u) : 0.13 * Math.abs(Math.sin(Math.min(Math.PI, after * 14))) * Math.exp(-after * 5);
    o.grow[i] = u > 0 ? 1 : 0;
    o.ghost[i] = 0.9 * (1 - u);
    o.blue[i] = 1;
  });
  if (up0) give(o, s, 0.9, up0);
  wish(o, s, 1.62, 2.0);
  const t = s - 2.0;
  if (t > 0) {
    fall(o.ang, 0, OUT, through([[0, 0], [1.5, OUT], [1.9, OUT + 2.6]], t));
    fall(o.ang, OUT, N, through([[2.3, 0], [2.75, BACK], [3.05, BACK + 2.6]], t));
  }
  if (s > 1.4) take(o, t, [1.05, 1.5, 1.62, 2.3], CHEER);
  o.hop = [0.16 * Math.abs(Math.sin(Math.PI * 2 * lin(t, 2.15, 2.95)))];
  const q = HEAD(through([[0, 0], [1.5, OUT]], t));
  o.look = between(between([-0.05, 0.16], look([q.x, TY, q.z]), seg(s, 1.4, 1.9)), [-0.1, -0.1], seg(t, 1.6, 2.2));
  o.cam = between(all, cam({ ...VIEW.lift, w: 5.9, h: 5.6, at: [-0.2, 2.35, 1.1], el: 18 }), seg(t, 1.4, 2.6));
  return o;
}

/* ── The scene on the page ──────────────────────────────────────────────── */
export function story(svg) {
  const [w, h] = svg.getAttribute('viewBox').split(' ').slice(2).map(Number);
  const wrap = document.createElement('div');
  wrap.className = 'fig-stage story-stage';
  const canvas = document.createElement('canvas');
  canvas.className = 'fig-solid';
  canvas.setAttribute('aria-hidden', 'true');
  const S = room(canvas);
  if (!S) throw new Error('no WebGL2');
  svg.before(wrap);
  wrap.append(canvas, svg);

  const skin = S.mesh(toyMesh());
  const hand = S.mesh(fingers({ wr: W0, R: STILL }, 0), true);
  const tile = S.mesh(block([SIZE.w / 2, SIZE.h / 2, SIZE.d / 2], 0.03));
  const mark = S.mesh(block([SIZE.w / 2, SIZE.h / 2, SIZE.d / 2], 0.03));
  const top = S.mesh(plate([3.3, 0.09, 2.25], 0.08, 2.35));
  const [r, y] = [CUP.r, CUP.h / 2];
  const cup = S.mesh(lathe([[0, -y], [r * 0.74, -y], [r * 0.82, -y + 0.02], [r * 0.86, -y + 0.07], [r * 0.985, y - 0.03], [r, y - 0.008], [r * 0.98, y], [r * 0.93, y - 0.008], [r * 0.9, y - 0.04], [r * 0.8, -y + 0.09], [0, -y + 0.07]]));
  const band = S.mesh(lathe([[r * 0.93, -0.06], [r * 0.945, -0.055], [r * 0.968, 0.055], [r * 0.955, 0.06]]));
  const tea = S.mesh(lathe([[r * 0.885, y - 0.115], [0, y - 0.115]]));
  const halo = S.mesh(lathe([[1.0, 0], [0.86, 0]], 48));
  const ball = S.mesh(lathe(Array.from({ length: 15 }, (_, i) => [Math.sin((i / 14) * Math.PI), -Math.cos((i / 14) * Math.PI)]), 24));
  const [SKIN, WHITE, TABLE, TEA, WISH] = ['#6fa3f7', '#ffffff', '#e9f0fc', '#7a4a2c', '#ffcf3f'].map(hex);

  let css = 0;
  let now = still();
  let gaze = [0, 0]; // where the pointer pulls the face
  let sharp = 1; // fewer pixels on a slow machine
  let slow = 0;
  let last = 0;
  const row = (M, c, glow = 0) => [...M, [...c, glow]];
  function paint() {
    if (!css) return;
    const o = now;
    const J = joints({ w: o.w, tip: o.tip, look: [o.look[0] + gaze[0], o.look[1] + gaze[1]], hop: o.hop[0] });
    const held = inHand(J);
    const at = o.cup.map((x, i) => lerp(x, held[i], o.held[0]));
    const lean = STILL.map((line, i) => line.map((x, j) => lerp(x, J.R[i][j], o.held[0])));
    S.reshape(hand, fingers(J, o.curl[0]));
    const tiles = [];
    const ghosts = [];
    for (let i = 0; i < N; i++) {
      const q = TILES[i];
      const tall = 1 - 0.45 * o.worn[i];
      const make = (k, a, lift) => {
        // turned about the front edge of its foot, in the direction of the chain
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        const u = [q.tz, 0, -q.tx]; // across
        const f = [q.tx, 0, q.tz]; // along
        const X = u;
        const Y = add(UP.map((x) => x * ca), f, sa);
        const Z = add(f.map((x) => x * ca), UP, -sa);
        const foot = [q.x + (f[0] * SIZE.d) / 2, TY + lift, q.z + (f[2] * SIZE.d) / 2];
        const mid = add(add(foot, Y, (SIZE.h * tall * k) / 2), Z, -SIZE.d / 2);
        return [0, 1, 2].map((c) => [X[c], Y[c] * tall * k, Z[c], mid[c]]);
      };
      const g = Math.max(0, o.grow[i]);
      if (g > 0.01) {
        let c = between(HUE[i], PALE, o.worn[i] * 0.85);
        c = between(between(c, BLUE, o.blue[i]), RED, o.red[i] * 0.75);
        tiles.push(row(make(g, o.ang[i], o.drop[i]), c, 0.3 * o.red[i]));
      }
      if (o.ghost[i] > 0.02) ghosts.push(row(make(1, 0, 0), RED, 0.34 * o.ghost[i]));
    }
    const [x, yy, z, vw, vh, az, el] = o.cam;
    const view = Math.max(vh, (vw * h) / w);
    const far = 17;
    const [a, e] = [az * DEG, el * DEG];
    const eye = [x + far * Math.sin(a) * Math.cos(e), yy + far * Math.sin(e), z + far * Math.cos(a) * Math.cos(e)];
    const cupAt = pose(lean, [0, 0, 0], at);
    const lifted = clamp((at[1] - SET[1]) / 0.8);
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5) * sharp;
    S.draw(
      [
        { mesh: top, kind: 1, copies: [row(pose(STILL, [0, 0, 0], [0, TY - 0.09, 2.62]), TABLE)] },
        { mesh: skin, bones: new Float32Array(J.M.flat(2)), copies: [row(pose(STILL), SKIN)] },
        { mesh: hand, copies: [row(pose(STILL), SKIN)] },
        { mesh: tile, copies: tiles },
        { mesh: cup, copies: [row(cupAt, WHITE)] },
        { mesh: band, copies: [row(cupAt, BLUE)] },
        { mesh: tea, copies: [row(cupAt, TEA)] },
        { mesh: ball, copies: o.ball[3] > 0.004 ? [row([[o.ball[3], 0, 0, o.ball[0]], [0, o.ball[3], 0, o.ball[1]], [0, 0, o.ball[3], o.ball[2]]], WISH, 0.55)] : [] },
        { mesh: halo, kind: 2, copies: o.ring[3] > 0.01 ? [row([[o.ring[2], 0, 0, o.ring[0]], [0, 1, 0, TY + 0.012], [0, 0, o.ring[2], o.ring[1]]], RED, 0.7 * o.ring[3])] : [] },
        { mesh: mark, kind: 2, copies: ghosts },
      ],
      { eye, at: [x, yy, z], view, shift: [0, 0], fine: sharp > 0.9, blobs: [[0, 0.2, 1.05, 0.4], [at[0], at[2], 0.42, 0.42 * (1 - lifted)], [1.0, 1.35, 0.42, 0.3]] },
      Math.round(css * dpr),
      Math.round((css * dpr * h) / w)
    );
  }
  canvas.addEventListener('again', paint);
  new ResizeObserver(() => {
    css = wrap.clientWidth;
    paint();
  }).observe(wrap);
  css = wrap.clientWidth;

  let step = -1;
  let from = null; // the picture the step began with
  let up0 = null;
  let said = () => {};
  const whole = (n, s) => {
    const o = moment(n, s, up0);
    const J = joints({ w: o.w, tip: o.tip, look: o.look, hop: o.hop[0] });
    o.held = [o.cup ? 0 : 1];
    o.cup = o.cup || inHand(J);
    return o;
  };
  /** Pictures that come late for a while: draw fewer pixels */
  function pace() {
    const t = performance.now();
    const gap = t - last;
    last = t;
    if (gap > 300 || sharp < 0.55) return;
    // a phone that saves power shows 30 pictures a second: that is not slow
    slow = gap > 42 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 10) return;
    sharp *= 0.72;
    slow = 0;
  }
  const clip = player((s) => {
    pace();
    const o = step < 0 ? whole(-1, 0) : whole(step, s);
    const k = from ? smooth(clamp(s / 0.45)) : 1;
    now = k < 1 ? mix(from, o, k) : o;
    said(s);
    paint();
  });
  paint();
  return {
    /** n: the step; fast: only its last moment */
    play(n, fast = false) {
      from = n < 0 ? null : now;
      up0 = now.held[0] > 0.5 && now.w[1] > AT_CUP[1] + 0.1 ? now.w.slice() : null;
      step = n;
      if (n < 0) clip.end(0);
      else if (fast) {
        from = null;
        clip.end(n === 1 ? T1 - 0.15 : LONG[n]); // the chain is best seen before it falls
      } else clip.play(LONG[n]);
    },
    /** Tells how far the step has come */
    on(fn) {
      said = fn;
    },
    /** The face follows the pointer a little */
    gaze(x, yy) {
      gaze = [x, yy];
      paint();
    },
    paint,
  };
}
