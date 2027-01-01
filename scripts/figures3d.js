/**
 * The three robot figures: Jin's own robots on A3, the character of this page.
 * - Hand robot, Patent KR 10-1866253
 * - Shoulder robot, Patent KR 10-2084168
 * - Wrist robot, Bae et al. 2017, Fig. 1
 * The build is the one in the drawings. Only lengths are fitted to the short,
 * thick arm of A3, and the edges are rounder. A3 keeps its shape, proportions,
 * color and material; nothing but its own joints turns.
 * The linkages are solved from the places of their pivots.
 * Each scene takes the empty <svg>, puts a canvas behind it, and returns
 * { scroll(p), live(time, dt, p) }. p goes from 0 to 1 through the story; from
 * 1 to 1.1 everything goes back to the start, for the next round.
 */
import { ART } from '../data/art.js?v=20261231c';
import { A3 } from '../data/a3.js?v=20261231c';
import { ROBOTS, POSES } from '../data/robots.js?v=20261231c';
import { solids, figure, unpack, mul, shift, turnXY, turnZY, UNIT } from './clay3d.js?v=20261231c';
import { MAT, mesh, stage, beat } from './stage3d.js?v=20261231c';
import { INK, SEC, MUTED, GRID, BLUE, RED, GREEN, clamp, seg, lin, lerp, rad, f1, set, show, poly, parts, t, brain, scale, tail, drawTail, ang, fourBar } from './draw.js?v=20261231c';

/* the color of a movement on the part of the frame that makes it */
const TINT = { blue: [0.05, 0.19, 0.72], red: [0.62, 0.07, 0.06], green: [0.03, 0.33, 0.11] };
const robotMesh = (name) => mesh(name, () => solids(ROBOTS[name]));
const groupsOf = (name) => Object.fromEntries(ROBOTS[name].g.map((n, i) => [n, i]));

/* ── How A3 moves ───────────────────────────────────────────────────────
   A bone is the move of its leader times something fixed. The moves of the
   leaders stand in short tables, one row for each step of the robot. */
const f32 = (s) => unpack(s, Float32Array);
function rig(d) {
  const k = f32(d.k);
  const own = A3.bones.map((_, i) => Array.from(k.subarray(i * 12, i * 12 + 12)));
  const tables = d.tables.map(f32);
  const n = d.lead.length;
  return {
    own,
    slot: d.slot,
    /** moves of the leaders in table t, u from 0 to 1 */
    at(t, u) {
      const x = clamp(u) * (d.rows[t] - 1);
      const i = Math.min(d.rows[t] - 2, Math.floor(x));
      const f = tables[t];
      return Array.from({ length: n }, (_, q) => Array.from({ length: 12 }, (_, j) => lerp(f[(i * n + q) * 12 + j], f[((i + 1) * n + q) * 12 + j], x - i)));
    },
    bones(moves, before) {
      return own.map((o, i) => {
        const m = mul(moves[d.slot[i]], o);
        return before ? mul(before(i), m) : m;
      });
    },
  };
}
const turnY = (d, c) => {
  const [k, s] = [Math.cos(rad(d)), Math.sin(rad(d))];
  return [k, 0, s, c[0] - k * c[0] - s * c[2], 0, 1, 0, 0, -s, 0, k, c[2] + s * c[0] - k * c[2]];
};
const mixView = (a, b, k) => ({
  az: lerp(a.az, b.az, k),
  el: lerp(a.el, b.el, k),
  scale: lerp(a.scale, b.scale, k),
  at: a.at.map((v, i) => lerp(v, b.at[i], k)),
  to: a.to.map((v, i) => lerp(v, b.to[i], k)),
});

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
const WIDE = 29; // how much both sides of the robot stand further out than in the drawings
const zy = ([u, v]) => [316 + WIDE + 1.6 * (550 - u), 288 + 1.6 * (v - 371)]; // drawing 7
const [HP, HE, HQ, HF] = [[556, 480], [454, 424], [525, 435], [424, 496]];
const [TP, TE, TQ, TF] = [[650, 240], [619, 663], [710, 181], [574, 606]].map(zy);
const [SHAFT, OUTPUT, IDLER] = [[462, 288], [616, 288], [560, 362]];
const [WHEEL1, WHEEL2, WHEEL3] = [[444 + WIDE, 288], zy([514, 240]), zy([547, 285])]; // drive of the thumb
const fingerBar = fourBar(HP, HE, HQ, HF);
const thumbBar = fourBar(TP, TE, TQ, TF);
/* finger seats: where they stand on their bars, and how they are turned to the finger */
const SEATS = [[362, 161.3, 1], [338, 41.2, 6], [372, -67.3, 8.2], [409, -170.3, 13.6]];
let HAND;
function handModel() {
  if (HAND) return HAND;
  const g = groupsOf('hand');
  const P = POSES.hand;
  const [fingers, thumb] = [rig(P.fingers), rig(P.thumb)];
  const isThumb = A3.bones.map((n) => n.startsWith('RightHandThumb'));
  const slideAt = (u, i) => {
    const x = clamp(u) * (P.slide.length - 1);
    const n = Math.min(P.slide.length - 2, Math.floor(x));
    return lerp(P.slide[n][i], P.slide[n + 1][i], x - n);
  };
  HAND = {
    robot: robotMesh('hand'),
    body: mesh('a3-hand', () => figure(A3, { mat: MAT.skin, fine: true, keep: A3.bones.filter((n) => /^Right(Hand|Fore|Arm)/.test(n)) })),
    /** uF, uT: how far fingers and thumb have moved; inF, inT: gears slid in; idle: turn of the motor while nothing hangs on it */
    pose({ uF = 0, uT = 0, inF = 0, inT = 0, whole = null, arm = null }) {
      const [f, d] = [lerp(...P.f, uF), -lerp(...P.t, uT)];
      const [h, u] = [fingerBar(f), thumbBar(d)];
      const motor = inF > inT ? (f * 34) / 38 : -(d + P.t[0]) * 2; // degrees; one motor for both
      const G = ROBOTS.hand.g.map(() => null);
      G[g.shaft] = turnXY(motor, SHAFT);
      G[g.p221] = turnXY(motor, OUTPUT);
      G[g.idler] = turnXY(-motor * 1.6, IDLER);
      G[g.wheelF] = turnXY((motor * 38) / 34, HP);
      G[g.l430] = turnXY(f, HP);
      G[g.l420] = turnXY(h.follow, HQ);
      G[g.frame] = turnXY(h.r, HE, h.E);
      SEATS.forEach(([x, z, yaw], i) => {
        const s = slideAt(uF, i);
        G[g[`blk${i}`]] = mul(mul(G[g.frame], shift(s, (s * 12) / 194, 0)), turnY(yaw, [x, 0, z]));
      });
      G[g.barFn] = mul(turnXY(f, HP), shift(0, 0, lerp(40, 0, inF)));
      G[g.barFf] = mul(turnXY(f, HP), shift(0, 0, lerp(-40, 0, inF)));
      const w = d + P.t[0]; // the wheels of the thumb start where the thumb starts
      G[g.barT] = mul(turnXY(inT > 0.5 ? motor : 0, SHAFT), shift(0, 0, lerp(-32, 0, inT)));
      G[g.ring] = turnZY(w, WHEEL1);
      G[g.pT2] = turnZY(w, WHEEL2);
      G[g.p831] = turnZY(w, TP);
      G[g.idl] = turnZY(-w * 1.7, WHEEL3);
      G[g.l830] = turnZY(d, TP);
      G[g.l820] = turnZY(u.follow, TQ);
      G[g.seat] = turnZY(u.r, TE, u.E);
      const T = ROBOTS.hand.g.map(() => null);
      const dye = (names, c, a) => names.forEach((n) => (T[g[n]] = [...c, a]));
      dye(['l430', 'l420', 'frame'], TINT.blue, 0.92 * inF);
      dye(['l830', 'l820', 'seat'], TINT.red, 0.92 * inT);
      const [mf, mt] = [fingers.at(0, uF), thumb.at(0, uT)];
      const B = A3.bones.map((_, i) => (isThumb[i] ? mul(mt[thumb.slot[i]], thumb.own[i]) : mul(mf[fingers.slot[i]], fingers.own[i])));
      if (!whole) return { G, T, B };
      // the wrist turns: hand and hand robot go along, the forearm stays
      return { G: G.map((m) => mul(whole, m || UNIT)), T, B: B.map((m, i) => (A3.bones[i].startsWith('RightHand') ? mul(whole, m) : arm[i])) };
    },
    items(p, end = 1180) {
      return [
        { mesh: HAND.robot, groups: p.G, tints: p.T },
        { mesh: HAND.body, bones: p.B, fade: [-1 / 170, 0, 0, end / 170] },
      ];
    },
  };
  return HAND;
}
export function hand(svg) {
  const st = stage(svg);
  const M = handModel();
  svg.innerHTML = `${drive('dh', 'Four fingers', 'Thumb')}${t(8, 552, '', { a: 'start', k: 'view', c: INK, w: 600, halo: true })}${t(552, 552, '', { a: 'end', k: 'mode', w: 700, halo: true })}`;
  const k = parts(svg);
  const whole = { az: 42, el: 16, scale: 0.4, at: [500, 330, 230], to: [280, 347] };
  const side = { az: 24, el: 10, scale: 0.405, at: [560, 330, 230], to: [276, 350] };
  const front = { az: 64, el: 9, scale: 0.389, at: [500, 330, 260], to: [268, 361] };
  const tips = { az: 20, el: 2, scale: 0.62, at: [560, 470, 230], to: [280, 300] };
  let p = 0;
  let still = true; // no motion wanted: the last picture is the pinch
  const twice = (a, b) => (1 - Math.cos(4 * Math.PI * lin(p, a, b))) / 2; // there and back, two times
  function pose() {
    const home = seg(p, 1, 1.1); // on the way back to the start
    const inF = Math.max(seg(p, 0.05, 0.11) * (1 - seg(p, 0.38, 0.43)), seg(p, 0.76, 0.81)) * (1 - home);
    const inT = seg(p, 0.44, 0.5) * (1 - home);
    const [f, h, both] = [twice(0.1, 0.34), twice(0.48, 0.7), still && p === 1 ? 1 : twice(0.82, 1)];
    const uF = Math.max(f, both);
    const uT = Math.max(h, both * 0.62);
    let v = mixView(whole, side, seg(p, 0.03, 0.13));
    v = mixView(v, front, seg(p, 0.38, 0.5));
    v = mixView(v, tips, seg(p, 0.76, 0.86));
    v = mixView(v, whole, home);
    st.frame(M.items(M.pose({ uF, uT, inF, inT })), { ...v, reach: 540 }); // the lamp reaches the end of the arm
    setDrive(k, { l: inF, r: inT, turn: 250 * Math.max(uF, uT), cl: BLUE, cr: RED });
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
const [SO, SA, SG, SD] = [[803, 478], [793, 167], [858, 466], [560, 542]];
const CRANK = 48;
const ROD = Math.hypot(218, 38);
const GRIP = -234; // the handle, seen from the pin of the rod
const shoulderBar = fourBar(SO, SA, SG, SD);
const put = (m, [x, y]) => [m[0] * x + m[1] * y + m[3], m[4] * x + m[5] * y + m[7]];
function shoulderPose(d, c) {
  const link = shoulderBar(d);
  const M = turnXY(link.r, SA, link.E);
  const crank = [SO[0] + CRANK * Math.sin(rad(c)), SO[1] - CRANK * Math.cos(rad(c))];
  const r = rad(-link.r);
  const [u, v] = [crank[0] - link.E[0], crank[1] - link.E[1]];
  const pin = [SA[0] + u * Math.cos(r) - v * Math.sin(r), SA[1] + u * Math.sin(r) + v * Math.cos(r)]; // the crank pin, seen from the frame
  const x = pin[0] - Math.sqrt(ROD * ROD - (468 - pin[1]) ** 2);
  return { link, M, crank, x, pin: put(M, [x, 468]), grip: put(M, [x + GRIP, 468]) };
}
const FLOOR_Y = 1572;
export function shoulder(svg) {
  const st = stage(svg);
  const g = groupsOf('shoulder');
  const robot = robotMesh('shoulder');
  const person = mesh('a3', () => figure(A3, { mat: MAT.skin }));
  const P = POSES.shoulder;
  const arm = rig(P);
  const [d0, d1] = P.d;
  const [MID, AMP] = [-7, 50]; // degrees up and down
  svg.innerHTML = `${drive('ds', 'Linkage', 'Crank')}
    ${tail('a', BLUE)}${tail('b', GREEN)}
    <circle data-k="mark" r="8" stroke="#fff" stroke-width="2.500"/>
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
    const G = ROBOTS.shoulder.g.map(() => null);
    const motor = p > 0.56 ? turned : d;
    G[g.ipulley] = turnXY(motor, SO);
    G[g.mpulley] = turnXY(motor * 1.5, [803, 602]);
    G[g.shaft] = turnXY(c, SO);
    G[g.clutch] = mul(turnXY(c, SO), shift(0, 0, lerp(0, 14.5, second)));
    G[g.l200] = turnXY(d, SO);
    G[g.l400] = turnXY(s.link.follow, SG);
    G[g.l300] = s.M;
    G[g.cuffU] = second > 0.5 ? shift(0, 0, 1e6) : s.M; // only used for up and down
    G[g.crank] = turnXY(c, SO);
    G[g.slider] = mul(s.M, shift(s.x, 0, 0));
    G[g.rod] = turnXY(ang(s.pin, s.crank), [0, 0], s.pin);
    const T = ROBOTS.shoulder.g.map(() => null);
    const lift = Math.min(1, seg(p, 0.05, 0.11)) * (1 - seg(p, 0.5, 0.56));
    ['l200', 'l300', 'l400'].forEach((n) => (T[g[n]] = [...TINT.blue, 0.92 * lift]));
    ['crank', 'rod', 'slider'].forEach((n) => (T[g[n]] = [...TINT.green, 0.92 * second]));
    const B = arm.bones(p > 0.56 ? arm.at(1, spin / 360) : arm.at(0, (d - d0) / (d1 - d0)));
    const at = st.frame([{ mesh: robot, groups: G, tints: T, end: [562, 34] }, { mesh: person, bones: B, end: [548, 52] }], { ...mixView(VIEW, VIEW2, second), key: [-0.28, -0.64, 0.716] });

    // the end of the handle leaves a fading trail
    const end = (g) => at([...g, 336]);
    const lit = Math.max(lift * run, second);
    const steps = Array.from({ length: 17 }, (_, i) => i);
    drawTail(k, 'a', steps.map((i) => { const u = swing(phase - i * 0.05); return end(shoulderPose(u, u).grip); }), second > 0 ? 0 : lift);
    drawTail(k, 'b', steps.map((i) => end(shoulderPose(0, Math.max(0, turned - i * 7)).grip)), second);
    const m = end(s.grip);
    set(k.mark, { cx: f1(m[0]), cy: f1(m[1]), fill: second > 0.5 ? GREEN : BLUE });
    show(k.mark, lit);

    // names of the parts, before anything moves
    const tags = Math.max(1 - run, home);
    show(k.tags, tags);
    if (tags > 0)
      [
        ['t0', [...s.grip, 330], [470, 462], 'start'],
        ['t1', [...put(s.M, [528, 372]), 236], [142, 174], 'end'],
        ['t2', [...put(s.M, [664, 402]), 258], [142, 204], 'end'],
        ['t3', [803, 640, -300], [116, 494], 'middle'],
      ].forEach(([n, a, b, side]) => {
        const e = at(a);
        k[`${n}l`].setAttribute('d', poly([e, side === 'middle' ? [b[0], b[1] - 18] : [b[0] + (side === 'end' ? 7 : -7), b[1] - 6]]));
        set(k[`${n}c`], { cx: f1(e[0]), cy: f1(e[1]) });
        set(k[n], { x: b[0], y: b[1], 'text-anchor': side });
      });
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
const VIEW = { az: 126, el: 17, scale: 0.345, at: [640, 480, 180], to: [286, 392] };
const VIEW2 = { az: 134, el: 35, scale: 0.365, at: [660, 470, 160], to: [272, 418] };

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
const GEARS = [[792, 478, 48], [884.5, 480, 46], [991, 478, 62], [1025, 323.7, 98], [1053, 205, 26]];
export function speed(svg) {
  const st = stage(svg);
  const M = handModel();
  const g = groupsOf('wrist');
  const rest = robotMesh('wrist');
  const W0 = rig(POSES.wrist);
  const still = W0.bones(Array(POSES.wrist.lead.length).fill(UNIT)); // forearm level, in the channel of the robot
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
    const both = M.pose({ uF: 0.06, uT: 0.1, inF: 0, inT: 0, whole: W, arm: still });
    const G = ROBOTS.wrist.g.map(() => null);
    G[g.joint] = W;
    G[g.g0] = W;
    let r = -a;
    for (let n = 1; n < 5; n++) {
      r *= -GEARS[n - 1][2] / GEARS[n][2];
      G[g[`g${n}`]] = turnXY(r, GEARS[n]);
    }
    st.frame([...M.items(both, 1330), { mesh: rest, groups: G }], { az: 24, el: 13, scale: 0.262, at: [792, 478, 60], to: [312, 186], near: 90 });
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
