/**
 * The story of a cup, in 3D: A3, a cup, and a chain of dominoes that stands for
 * everything between the wish and the movement.
 * Every moment is worked out from the step and the time since it began, so a
 * step can be shown at any point, finished or not.
 * Axes here: x to the viewer's right, y up, z toward the viewer.
 */
import { A3 } from '../data/a3.js?v=20261231c';
import { clamp, seg, lin, lerp, smooth, player } from './draw.js?v=20261231c';
import { LONG, RUN as T1, WAVE } from './figures-story.js?v=20261231c';
import { figure } from './clay3d.js?v=20261231c';
import { MAT, mesh, stage, beat, linear } from './stage3d.js?v=20261231c';
import { person, joint, add, sub, on, times, turn } from './rig.js?v=20261231c';
import { block, lathe, plate, join } from './shapes.js?v=20261231c';

const hex = linear;
const TY = 0.42; // the top of the table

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
const [BLUE, RED, PALE] = ['#2f74dc', '#e8301f', '#d9d3cb'].map(hex);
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
const outward = track([[1.6, 1.0], [2.22, 1.28], [2.5, 1.98], [2.2, 2.78], [1.15, 3.28], [-0.1, 3.4], [-1.35, 3.28], [-2.22, 2.86], [-2.34, 2.32], [-1.78, 2.06], [-1.2, 2.16]], OUT);
const inward = track([[-0.36, 2.02], [0.02, 2.02], [0.2, 1.66], [0.2, 1.24], [0.12, 0.9]], BACK);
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

/* ── A3 at the table ────────────────────────────────────────────────────── */
const TALL = 7.1; // its height in this scene
const LOW = 1.78 - 0.602 * TALL; // where its feet are
/** From the axes of the character (x its left, -y front, z up; height 1) to the scene, and back */
const toScene = ([x, y, z]) => [x * TALL, z * TALL + LOW, -y * TALL];
const toBody = ([x, y, z]) => [x / TALL, -z / TALL, (y - LOW) / TALL];
const LEAN = 9; // degrees toward the table
const CUP = { r: 0.33, h: 0.86 };
/* The right hand round a cup of this size, found by closing every joint until it
   touches: the axis of the cup in the hand, its middle, the turns of the fingers */
const GRIP = {
  axis: [-0.8116, 0, 0.5842],
  middle: [-0.2465, -0.0889, 0.4026],
  fingers: { Index: [24.2, 30.4, 20.3], Middle: [25.4, 32, 21.3], Ring: [23.6, 29.6, 19.8], Pinky: [20.5, 25.7, 17.2] },
  thumb: [[[0.079, 0.706, 0.704], 83.3], [[-0.58, 0.495, -0.647], 0], [[0.448, -0.626, 0.638], 8.1]],
};
const CURL = [-0.8116, 0, 0.5842]; // fingers bend about this direction
/** The hand holds the cup upright and points past it, a little inward */
const UPRIGHT = (() => {
  const along = sub(joint('RightHandMiddle1'), joint('RightHand'));
  const stand = [GRIP.axis, [0, 1, 0]]; // the axis of the cup, the back of the hand
  const third = [stand[0][1] * stand[1][2] - stand[0][2] * stand[1][1], stand[0][2] * stand[1][0] - stand[0][0] * stand[1][2], stand[0][0] * stand[1][1] - stand[0][1] * stand[1][0]];
  // rest axes of the hand -> the scene: the cup stands up, the back of the hand looks to the side
  const s = along[0] * third[0] + along[1] * third[1] + along[2] * third[2] < 0 ? -1 : 1;
  const yaw = turn([0, 0, 1], 8);
  const to = [[0, 0, 1], on(yaw, [-1, 0, 0]), on(yaw, [0, -1, 0])];
  const from = [stand[0], stand[1], third.map((x) => x * s)];
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => to[0][i] * from[0][j] + to[1][i] * from[1][j] + to[2][i] * from[2][j]));
})();
const HOLD = sub(GRIP.middle, joint('RightHand')); // from the wrist to the middle of the cup, in the hand
const SET = [-0.72, TY + CUP.h / 2, 1.36]; // the cup on the table
const REST = add(SET, [-0.42, 0.02, -0.12]);
const HIGH = [-0.62, 1.98, 1.5];
const CHEER = [-1.0, 2.62, 1.34];
const BALL = [0, 0, 0.839]; // the middle of the head
const HEAD_AT = [0, 3.4, 0.42];
const body = person();
const LEFT = { hand: null };
/** The whole body for one moment: w: where the hand holds, tip: tilt, curl: 0 open, 1 closed */
function joints({ w, tip, curl, look, hop }) {
  const bend = (n, k, more = 0) => (body.whole[n] = turn([1, 0, 0], LEAN * k + more));
  bend('Spine', 0.35);
  bend('Spine1', 0.7);
  bend('Spine2', 1);
  body.whole.Neck = times(turn([0, 0, 1], look[0] * 57.3), turn([1, 0, 0], LEAN * 0.55 + look[1] * 57.3));
  body.move([0, 0, hop / TALL]);
  // the right hand goes where the cup is held
  const R = times(times(turn([1, 0, 0], tip[0] * 57.3), turn([0, -1, 0], tip[1] * 57.3)), UPRIGHT);
  const off = on(R, HOLD);
  const wrist = body.arm('Right', sub(toBody(add(w, [0, hop, 0])), off), R, toBody([-1.9, 0.9, 0.2]));
  Object.entries(GRIP.fingers).forEach(([f, a]) => a.forEach((d, i) => (body.own[`RightHand${f}${i + 1}`] = turn(CURL, d * curl))));
  GRIP.thumb.forEach(([u, d], i) => (body.own[`RightHandThumb${i + 1}`] = turn(u, d * curl)));
  // the left hand lies on the table
  body.arm('Left', toBody([0.86, TY + 0.235, 0.98 + 0.02]), LEFT.hand, toBody([1.7, 1.1, 0.1]));
  return { held: toScene(add(wrist, off)), R };
}
// palm down, fingers to the front: the left hand hangs with the palm to the front in the rest pose
LEFT.hand = (() => {
  const along = sub(joint('LeftHandMiddle1'), joint('LeftHand'));
  const l = Math.hypot(...along);
  const a = along.map((x) => x / l);
  const palm = [0, -1, 0];
  const side = [a[1] * palm[2] - a[2] * palm[1], a[2] * palm[0] - a[0] * palm[2], a[0] * palm[1] - a[1] * palm[0]];
  const yaw = turn([0, 0, 1], -14);
  const [A, P] = [on(yaw, [0, -1, 0]), [0, 0, -1]];
  const Q = [A[1] * P[2] - A[2] * P[1], A[2] * P[0] - A[0] * P[2], A[0] * P[1] - A[1] * P[0]];
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i] * a[j] + P[i] * palm[j] + Q[i] * side[j]));
})();
['Index', 'Middle', 'Ring', 'Pinky'].forEach((f) => [6, 9, 6].forEach((d, i) => (body.own[`LeftHand${f}${i + 1}`] = turn([-0.8116, 0, -0.5842], d))));

/* ── One moment ─────────────────────────────────────────────────────────── */
const VIEW = {
  near: { at: [-0.1, 2.44, 0.9], w: 5.4, h: 5.35, az: -14, el: 13 },
  all: { at: [0, 2.06, 1.5], w: 6.5, h: 6.5, az: -6, el: 29 },
  lift: { at: [-0.2, 2.46, 0.9], w: 5.4, h: 5.5, az: -12, el: 16 },
};
const cam = ({ at, w, h, az, el }) => [...at, w, h, az, el];
const between = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const zero = () => new Array(N).fill(0);
const still = () => ({ cam: cam(VIEW.near), ang: zero(), grow: zero(), drop: zero(), red: zero(), blue: zero(), worn: zero(), ghost: zero(), w: REST.slice(), tip: [0, 0], curl: [0], look: [0, 0.12], hop: [0], cup: SET.slice(), held: [0], ball: [0, 3.4, 0.9, 0], ring: [0, 0, 0, 0] });
const mix = (a, b, k) => Object.fromEntries(Object.keys(b).map((n) => [n, between(a[n], b[n], k)]));
/** Turns the face toward a point on the table */
const look = (q, k = 0.62) => {
  const d = sub(q, HEAD_AT);
  return [Math.atan2(d[0], d[2]) * k, Math.atan2(-d[1], Math.hypot(d[0], d[2])) * k * 0.8];
};
/** The hand goes to the cup (a..b), closes, lifts it to `top` (c..d) */
function take(o, s, [a, b, c, d], top = HIGH) {
  const go = seg(s, a, b);
  const up = seg(s, c, d);
  o.w = between(REST, SET, go);
  o.curl = [seg(s, b - 0.08, c)];
  if (up > 0) {
    o.w = add(between(SET, top, up), [0, 0.12 * Math.sin(Math.PI * up), 0]);
    o.cup = null; // goes with the hand
  }
}
/** …and puts it back: the first `long` seconds of a step */
function give(o, s, long, from) {
  const k = 1 - seg(s, 0, long * 0.62);
  if (k > 0) {
    o.w = add(between(SET, from, k), [0, 0.1 * Math.sin(Math.PI * k), 0]);
    o.curl = [1];
    o.cup = null;
  } else {
    o.w = between(SET, REST, seg(s, long * 0.72, long));
    o.curl = [1 - seg(s, long * 0.62, long * 0.78)];
  }
}
const pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2);
const FIRST = TILES[0];
/** The wish leaves the head and lands on the first tile */
function wish(o, s, from, to) {
  const u = lin(s, from, to);
  if (s < from - 0.25 || s > to + 0.5) return;
  const [a, b] = [[0.42, 3.95, 1.1], [FIRST.x - FIRST.tx * 0.12, TY + SIZE.h + 0.06, FIRST.z - FIRST.tz * 0.12]];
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
    if (s < 1.2) give(o, s, 1.1, up0 || SET);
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
    o.cam = cam({ ...VIEW.all, w: 6.1, h: 6.3, at: [clamp((m.x + m1.x) / 2, -0.3, 0.3), 2.04, 1.5] });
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
        o.w = add(between(REST, SET, go), [tremble, tremble * 0.7, 0]);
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
  o.cam = between(all, cam({ ...VIEW.lift, w: 5.8, h: 5.9, at: [-0.1, 2.46, 1], el: 18 }), seg(t, 1.4, 2.6));
  return o;
}

/* ── The scene on the page ──────────────────────────────────────────────── */
const K = 100; // the studio counts in smaller steps
/** A move of the scene (rows, y up) for the studio, whose axes run down */
const move = (m) => [m[0].map((x) => x * K), m[1].map((x) => -x * K), m[2].map((x) => x * K)].flat();
const place = (at, R = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) => R.map((r, i) => [...r, at[i]]);
/* the character's own axes -> the studio */
const A = [[TALL * K, 0, 0], [0, 0, -TALL * K], [0, -TALL * K, 0]];
const B = [0, -LOW * K, 0];
/** The tilt of the hand (axes of the character) as a tilt of the cup (axes of the scene) */
const cupTilt = (R) => {
  const Q = times(R, [0, 1, 2].map((i) => [UPRIGHT[0][i], UPRIGHT[1][i], UPRIGHT[2][i]]));
  const a = [0, 2, 1];
  const s = [1, 1, -1];
  return [0, 1, 2].map((i) => [0, 1, 2].map((j) => s[i] * s[j] * Q[a[i]][a[j]]));
};
export function story(svg) {
  const st = stage(svg, 'story');
  st.wrap.classList.add('story-stage');
  const [w, h] = svg.getAttribute('viewBox').split(' ').slice(2).map(Number);
  const box = () => block([SIZE.w / 2, SIZE.h / 2, SIZE.d / 2], 0.03);
  const a3 = mesh('a3', () => figure(A3, { mat: MAT.skin }));
  const tiles = mesh('tiles', () => join(Array.from({ length: N + 1 }, (_, i) => [i < N ? box() : lathe(Array.from({ length: 13 }, (_, k) => [Math.sin((k / 12) * Math.PI), -Math.cos((k / 12) * Math.PI)]), 24), MAT.paint, i])));
  const marks = mesh('marks', () => join(Array.from({ length: N + 1 }, (_, i) => [i < N ? box() : lathe([[1.0, 0], [0.86, 0]], 48), MAT.paint, i])));
  const [r, y] = [CUP.r, CUP.h / 2];
  const things = mesh('table', () => join([
    [plate([3.05, 0.09, 1.62], 0.08, 2.35), MAT.table, 0],
    [lathe([[0, -y], [r * 0.74, -y], [r * 0.82, -y + 0.02], [r * 0.86, -y + 0.07], [r * 0.985, y - 0.03], [r, y - 0.008], [r * 0.98, y], [r * 0.93, y - 0.008], [r * 0.9, y - 0.04], [r * 0.8, -y + 0.09], [0, -y + 0.07]]), MAT.china, 1],
    [lathe([[r * 0.93, -0.06], [r * 0.945, -0.055], [r * 0.968, 0.055], [r * 0.955, 0.06]]), MAT.blue, 1],
    [lathe([[r * 0.885, y - 0.115], [0, y - 0.115]]), MAT.tea, 1],
  ]));
  const TABLE = move(place([0, TY - 0.09, 2.27]));
  const WISH = [1.3, 0.82, 0.1]; // brighter than paint
  const AWAY = [1e-4, 0, 0, 0, 0, 1e-4, 0, 1e5, 0, 0, 1e-4, 0];

  let now = still();
  let gaze = [0, 0]; // where the pointer pulls the face
  function paint() {
    const o = now;
    const J = joints({ w: o.w, tip: o.tip, curl: o.curl[0], look: [o.look[0] + gaze[0], o.look[1] + gaze[1]], hop: o.hop[0] });
    const at = o.cup.map((x, i) => lerp(x, J.held[i], o.held[0]));
    const tilt = cupTilt(J.R);
    const lean = [0, 1, 2].map((i) => [0, 1, 2].map((j) => lerp(i === j ? 1 : 0, tilt[i][j], o.held[0])));
    const [G, C, G2, C2] = [[], [], [], []];
    for (let i = 0; i < N; i++) {
      const q = TILES[i];
      const tall = 1 - 0.45 * o.worn[i];
      const make = (k, a, lift) => {
        // turned about the front edge of its foot, in the direction of the chain
        const [ca, sa] = [Math.cos(a), Math.sin(a)];
        const u = [q.tz, 0, -q.tx]; // across
        const f = [q.tx, 0, q.tz]; // along
        const Y = add([0, ca, 0], f, sa);
        const Z = add(f.map((x) => x * ca), [0, 1, 0], -sa);
        const foot = [q.x + (f[0] * SIZE.d) / 2, TY + lift, q.z + (f[2] * SIZE.d) / 2];
        const mid = add(add(foot, Y, (SIZE.h * tall * k) / 2), Z, -SIZE.d / 2);
        return move([0, 1, 2].map((c) => [u[c], Y[c] * tall * k, Z[c], mid[c]]));
      };
      const g = Math.max(0, o.grow[i]);
      let c = between(HUE[i], PALE, o.worn[i] * 0.85);
      c = between(between(c, BLUE, o.blue[i]), RED, o.red[i] * 0.75);
      G.push(g > 0.01 ? make(g, o.ang[i], o.drop[i]) : AWAY);
      C.push([...c, 1]);
      G2.push(o.ghost[i] > 0.02 ? make(1, 0, 0) : AWAY);
      C2.push([0.93, 0.2, 0.13, 0.42 * o.ghost[i]]);
    }
    const [bx, by, bz, br] = o.ball;
    G.push(br > 0.004 ? move([[br, 0, 0, bx], [0, br, 0, by], [0, 0, br, bz]]) : AWAY);
    C.push([...WISH, 1]);
    const [rx, rz, rr, ra] = o.ring;
    G2.push(ra > 0.01 ? move([[rr, 0, 0, rx], [0, 1, 0, TY + 0.012], [0, 0, rr, rz]]) : AWAY);
    C2.push([0.93, 0.2, 0.13, 0.7 * ra]);
    const [x, yy, z, vw, vh, az, el] = o.cam;
    const cup = move(place(at, lean));
    const items = [
      { mesh: things, groups: [TABLE, cup] },
      { mesh: a3, bones: body.bones(A, B), fade: [0, -1 / 20, 0, -0.25] }, // the table hides where the picture of the body ends
      { mesh: tiles, groups: G, tints: C },
    ];
    if (o.ring[3] > 0.01 || o.ghost.some((g) => g > 0.02)) items.push({ mesh: marks, groups: G2, tints: C2, flat: true });
    st.frame(items, { az: -az, el, at: [x * K, -yy * K, z * K], scale: h / (Math.max(vh, (vw * h) / w) * K), near: 60 });
  }

  let step = -1;
  let from = null; // the picture the step began with
  let up0 = null;
  let said = () => {};
  const whole = (n, s) => {
    const o = moment(n, s, up0);
    o.held = [o.cup ? 0 : 1];
    o.cup = o.cup || o.w.slice();
    return o;
  };
  const clip = player((s) => {
    beat();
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
      up0 = now.held[0] > 0.5 && now.w[1] > SET[1] + 0.1 ? now.w.slice() : null;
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
