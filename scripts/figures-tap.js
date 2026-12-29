/**
 * Measure 1 and 2: the tendon tap, and what the depth of the tap tells.
 *
 * Setup after Chardon 2014, Fig. 1 and Bae 2025, Fig. 1: seated, forearm in a
 * cast; a linear motor on a stage presses a short round tip on the biceps tendon
 * in the elbow crease, then taps. The order of events after Bae 2025, Fig. 2:
 * the tap (4 ms), the muscle's electrical answer about 20 ms later, and only
 * then the force that pushes the tip back. Signals are schematic.
 *
 * One lens follows the signal: first the tip on the skin, then the spinal cord.
 */
import { BODY } from '../data/bodies.js?v=20261229a';
import { skinView } from './skin.js?v=20261229a';
import { INK, SEC, MUTED, GRID, BLUE, RED, GREEN, PILL, TYPE, clamp, seg, lin, lerp, f1, set, show, poly, parts, t, along, draw, player, pic } from './draw.js?v=20261229a';

const [EMGC, FORCEC] = ['#c26a00', '#7a4fc4']; // each sensor and its recording share a colour

/** Steps that can be pressed also answer to the keyboard */
export const keys = (svg) =>
  svg.querySelectorAll('.tap-stop').forEach((g) =>
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    })
  );

/* ══ 1. The tap ══════════════════════════════════════════════════════════ */
const T_ = BODY.tap;
// depth in mm, size of the reflex, and how far the signal fills the nerve cell that has to fire
const TAPS = [
  [4, 0, 0.34],
  [8, 0, 0.72],
  [12, 0.4, 1],
  [16, 0.7, 1],
  [20, 1, 1],
];
const START = 12;
const LENS = [446, 114, 104]; // where the lens hangs, and its radius
const K_MM = 4; // px per mm in the lens
const SKIN_Y = -26; // the skin in the lens
const view = skinView({ id: 'tz', k: K_MM, half: 28, floor: 40, labels: false, step: 1 });
/* inside the cord, seen from above, back of the body to the left: in on one side, out on the other */
const CELL = [32, 20];
const IN = `M-58 104C-58 76 -62 48 -40 34C-24 24 -6 20 ${CELL[0] - 15} ${CELL[1]}`;
const OUT = `M${CELL[0] + 13} ${CELL[1] + 4}C58 30 62 52 56 104`;
/* one clip, in seconds */
const BEAT = { press: [0.05, 0.55], tap: [0.68, 0.8], up: [0.82, 1.16], turn: [0.84, 1.06], in: [1.1, 1.42], fill: [1.38, 1.7], cell: [1.66, 2.02], out: [1.78, 2.04], down: [2, 2.26], fire: [2.24, 3], pull: [2.42, 2.74], ease: [3.1, 3.8] };
const CLIP = [2.5, 3.9]; // without and with a reflex
const REC = { x0: 10, x1: 550, emg: 492, force: 566, tap: 96 }; // the two recordings
/** where the pen is on the paper, s seconds in; slow motion, so the paper runs evenly after the tap */
const penAt = (s) => (s < BEAT.tap[1] ? lerp(REC.x0, REC.tap + 10, lin(s, 0.05, BEAT.tap[1])) : lerp(REC.tap + 10, REC.x1, lin(s, BEAT.tap[1], 3.7)));
const FIRE_X = penAt(BEAT.fire[0]);
const PULL_X = penAt(BEAT.pull[0]);
const stepX = (i) => 60 + i * 110;
const STEP_Y = 652; // the switch: one place for every depth
const BAR_Y = 620; // the results stand on it
const [M0, M1] = [T_.belly[0].slice(0, 2), T_.belly[0].slice(2)];
const MID = [(M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2];
const ROOT = T_.root; // where the nerve meets the cord
const [SX, SY] = T_.shoulder;
const UP = `M${f1(lerp(M0[0], M1[0], 0.34))} ${f1(lerp(M0[1], M1[1], 0.34))}C${f1(SX + 26)} ${f1(SY + 10)} ${f1(SX + 16)} ${f1(SY - 20)} ${ROOT[0]} ${ROOT[1] - 5}`;
const DOWN = `M${ROOT[0]} ${ROOT[1] + 7}C${f1(SX + 2)} ${f1(SY - 6)} ${f1(SX + 8)} ${f1(SY + 22)} ${f1(MID[0] - 13)} ${f1(MID[1] - 1)}`;

export const tap = {
  body() {
    const [lx, ly, lr] = LENS;
    const [bx, by, bx1, by1] = T_.box;
    const { x0, x1, emg, force } = REC;
    const spr = (n) => pic(`tapper-${n}`, T_[n][0], T_[n][1], T_[n][2] - T_[n][0], T_[n][3] - T_[n][1]);
    const [ex, ey] = T_.patch[0];
    const ring = 2 * Math.PI * 25;
    const cord = `<g data-k="l2" opacity="0"><rect x="-110" y="-110" width="220" height="220" fill="#f3f7fd"/>
      <path d="M-6 -62C-46 -64 -74 -40 -74 -8C-74 26 -44 52 -4 52C38 52 74 28 74 -8C74 -42 36 -64 -6 -62Z" fill="#fff7e0" stroke="#d3a83f" stroke-width="3"/>
      <path d="M-46 -38C-38 -46 -26 -40 -14 -34C6 -30 30 -46 44 -38C60 -28 52 -10 34 -10C18 -10 8 -10 8 -5C8 0 18 0 34 0C62 0 64 40 34 40C10 40 -4 26 -20 26C-34 30 -48 30 -48 20C-48 10 -30 8 -20 0C-14 -4 -14 -6 -20 -10C-30 -18 -52 -26 -46 -38Z" fill="#efd89c"/>
      <path d="${IN}" fill="none" stroke="#cfe3d6" stroke-width="13" stroke-linecap="round"/><path d="${OUT}" fill="none" stroke="#cfdcf0" stroke-width="13" stroke-linecap="round"/>
      <path data-k="cin" pathLength="1" d="${IN}" fill="none" stroke="${GREEN}" stroke-width="8" stroke-linecap="round"/><path data-k="cout" pathLength="1" d="${OUT}" fill="none" stroke="${BLUE}" stroke-width="8" stroke-linecap="round"/>
      <circle data-k="flash" cx="${CELL[0]}" cy="${CELL[1]}" r="46" fill="${RED}" opacity="0"/>
      <g transform="translate(${CELL[0]} ${CELL[1]})"><circle r="25" fill="#fff" stroke="#f1dbd8" stroke-width="8"/><circle data-k="gauge" r="25" fill="none" stroke="${RED}" stroke-width="8" stroke-dasharray="0 ${f1(ring)}" transform="rotate(-90)" stroke-linecap="butt"/>
        <path d="M-3 -4L-9 -14M4 -5L10 -13M7 1L16 4M3 6L6 15M-5 5L-12 12M-7 -1L-16 -2" stroke="${RED}" stroke-width="3" stroke-linecap="round"/><circle data-k="cell" r="8.500" fill="#fff" stroke="${RED}" stroke-width="3"/></g>
      <circle data-k="csig" r="8" stroke="#fff" stroke-width="2.500"/>
      ${t(-2, -72, 'Spinal cord', { size: 16, c: INK, w: 700, fixed: true })}${t(-46, 88, 'In', { a: 'start', size: 16, c: GREEN, w: 700, k: 'win', fixed: true })}${t(46, 88, 'Out', { a: 'end', size: 16, c: BLUE, w: 700, k: 'wout', fixed: true })}</g>`;
    const skin = `<g data-k="l1"><rect x="-110" y="-110" width="220" height="220" fill="#f3f7fd"/><g transform="translate(-8 ${SKIN_Y})">${view.body}</g>
      <g data-k="dim"><path data-k="dimv" stroke="${INK}" stroke-width="2"/><path data-k="dimh" stroke="${INK}" stroke-width="2"/></g>
      ${t(-92, SKIN_Y + 18, 'Skin', { a: 'start', size: 14.5, c: '#6b4a3c', w: 600, fixed: true })}${t(-91, SKIN_Y + 50, 'Tendon', { a: 'start', size: 13, c: '#6b4a3c', w: 600, fixed: true })}</g>`;
    return `${spr('mot')}${spr('rod')}${pic('tap', 0, 0, 560, 440)}
      ${Array.from({ length: T_.n - 1 }, (_, i) => pic(`tap-${i + 1}`, bx, by, bx1 - bx, by1 - by, `data-k="arm${i + 1}" visibility="hidden"`)).join('')}
      <g data-k="shock" stroke="${RED}" stroke-width="5" stroke-linecap="round">${[-62, -31, 0, 31].map((a) => `<path d="M0 -50V-66" transform="rotate(${a})"/>`).join('')}</g>
      <path data-k="up0" d="${UP}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path data-k="up" pathLength="1" d="${UP}" fill="none" stroke="${GREEN}" stroke-width="5.500" stroke-linecap="round"/>
      <path data-k="down0" d="${DOWN}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path data-k="down" pathLength="1" d="${DOWN}" fill="none" stroke="${BLUE}" stroke-width="5.500" stroke-linecap="round"/>
      <circle data-k="halo" cx="${ex}" cy="${ey}" r="19" fill="${EMGC}" opacity="0"/><circle data-k="halof" cx="${T_.sens[0]}" cy="${T_.sens[1]}" r="26" fill="${FORCEC}" opacity="0"/>
      <path data-k="lead" stroke="#5b6a82" stroke-width="2"/><circle data-k="spot" r="15" fill="none" stroke="#1d2b45" stroke-width="2.500"/>
      <circle data-k="sig" r="8" stroke="#fff" stroke-width="3"/>
      <g transform="translate(${lx} ${ly})"><circle r="${lr + 3}" cy="3" fill="#0b1b3a" fill-opacity="0.10"/><clipPath id="tlens"><circle r="${lr}"/></clipPath><circle r="${lr}" fill="#fff"/><g clip-path="url(#tlens)">${skin}${cord}</g><circle r="${lr}" fill="none" stroke="#1d2b45" stroke-width="3.500"/></g>
      <path d="M${T_.sens[0] + 11} ${T_.sens[1] + 9}L262 262" stroke="${FORCEC}" stroke-width="2" stroke-linecap="round"/>${t(266, 270, 'Force', { a: 'start', size: 15, c: FORCEC, w: 700, halo: true })}${t(ex + 27, ey - 20, 'EMG', { a: 'start', size: 15, c: EMGC, w: 700, halo: true })}${t(236, 128, 'Linear motor', { a: 'middle', size: 15, halo: true })}
      ${t(556, 262, '', { a: 'end', size: 28, w: 700, c: INK, k: 'mm', halo: true })}${t(556, 288, '', { a: 'end', size: 18, w: 700, k: 'say', halo: true })}
      ${t(172, 392, '', { a: 'start', size: 19, w: 700, k: 'line1', halo: true })}${t(172, 416, '', { a: 'start', size: 16, k: 'line2', halo: true })}
      ${t(x0, 456, 'EMG', { a: 'start', size: 16, c: EMGC, w: 700 })}${t(x0 + 48 * TYPE, 456, 'the muscle’s electrical signal', { a: 'start', size: 15 })}
      ${t(x0, 532, 'Force', { a: 'start', size: 16, c: FORCEC, w: 700 })}${t(x0 + 54 * TYPE, 532, 'on the tip, felt by the sensor behind it', { a: 'start', size: 15 })}
      <path d="M${x0} ${emg}H${x1}M${x0} ${force + 14}H${x1}" stroke="${GRID}" stroke-width="1.500"/>
      <g data-k="tapped"><path d="M${REC.tap} ${emg - 26}V${emg + 22}M${REC.tap} ${emg + 50}V${force + 16}" stroke="${INK}" stroke-width="1.500" stroke-dasharray="3 4"/>${t(REC.tap + 7, emg - 14, 'tap', { a: 'start', size: 15, c: INK, w: 600 })}</g>
      <path data-k="emg" fill="none" stroke="${EMGC}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/><path data-k="frc" fill="none" stroke="${FORCEC}" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/>
      <g data-k="first">${t(556, 456, '1. The muscle fires', { a: 'end', size: 15.500, c: EMGC, w: 700, halo: true })}</g><g data-k="then">${t(556, 532, '2. Then it pulls', { a: 'end', size: 15.500, c: FORCEC, w: 700, halo: true })}</g>
      <rect x="4" y="${STEP_Y - 24}" width="552" height="48" rx="24" fill="#e8eef7"/>
      <g data-k="thumb"><rect x="-51" y="${STEP_Y - 18}" width="102" height="40" rx="20" fill="#0b1b3a" fill-opacity="0.07"/><rect x="-51" y="${STEP_Y - 20}" width="102" height="40" rx="20" fill="#fff" stroke="#c9d4e4"/></g>
      ${TAPS.map(([mm], i) => `<g data-stop="${i}" class="tap-stop" role="button" tabindex="0" aria-label="Tap at ${mm} mm"><rect x="${stepX(i) - 55}" y="${BAR_Y - 34}" width="110" height="92" fill="transparent"/><rect data-k="be${i}" x="${stepX(i) - 15}" width="13" rx="2.500" fill="${EMGC}"/><rect data-k="bf${i}" x="${stepX(i) + 2}" width="13" rx="2.500" fill="${FORCEC}"/>${t(stepX(i), STEP_Y + 6.5, `${mm} mm`, { size: 18, k: `w${i}` })}</g>`).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const [upAt, downAt, cinAt, coutAt] = [along(k.up), along(k.down), along(k.cin), along(k.cout)];
    const { x0, x1, emg, force } = REC;
    const [lx, ly, lr] = LENS;
    const [px, py] = T_.push;
    /* the two recordings for each depth. EMG: quiet, a blip at the tap, a burst if the reflex fires.
       Force: it rises while the tip presses in, jumps at the tap, and swells a moment after the burst */
    const waves = TAPS.map(([mm, r], n) => {
      const [e, f] = [[], []];
      const before = n ? TAPS[n - 1][0] : 0;
      for (let x = x0; x <= x1; x += 2) {
        const hum = 1.1 * Math.sin(x * 1.7 + n) * Math.sin(x * 0.63 + 2 * n);
        const blip = 7 * Math.exp(-(((x - REC.tap - 5) / 4) ** 2)) * Math.sin((x - REC.tap) * 0.9);
        const u = (x - FIRE_X) / 24;
        const burst = u > 0 ? 27 * r ** 0.75 * u * Math.exp(1 - u) : 0;
        e.push([x, emg + hum + blip - burst * Math.sin(x * 1.05) * (0.74 + 0.26 * Math.sin(x * 0.37))]);
        const v = (x - PULL_X) / 44;
        const push = v > 0 ? 28 * r * (v * Math.exp(1 - v)) ** 1.5 : 0;
        const hold = 0.5 * lerp(before, mm, lin(x, x0 + 4, REC.tap - 26));
        f.push([x, force + 12 - hold - 15 * Math.exp(-(((x - REC.tap - 4) / 3.6) ** 2)) - push + 0.4 * Math.sin(x * 0.8 + n)]);
      }
      return [e, f];
    });
    let level = -1; // which depth is shown
    let from = -5; // the depth the tip comes from
    let now = -5; // the depth it has reached; negative: above the skin
    let slot = 0; // where the switch comes from
    let arm = 0; // the picture of the arm in front
    const seen = new Set(); // depths tapped so far
    const ring = 2 * Math.PI * 25;

    function render(s) {
      const [mm, r, full] = level < 0 ? [-5, 0, 0] : TAPS[level];
      const q = ([a, b]) => (level < 0 ? 0 : lin(s, a, b));
      const depth = lerp(from, mm, level < 0 ? 1 : seg(s, ...BEAT.press));
      now = depth;
      const hit = Math.sin(Math.PI * q(BEAT.tap)) ** 2; // the quick tap
      const [up, cin] = [q(BEAT.up), q(BEAT.in)];
      const [cout, down] = r ? [q(BEAT.out), q(BEAT.down)] : [0, 0];
      const fire = r ? Math.sin(Math.PI * q(BEAT.fire)) ** 0.7 * lerp(0.5, 1, r) : 0;
      const ease = 1 - seg(s, ...BEAT.ease);
      const pull = r ? Math.sin((Math.PI / 2) * q(BEAT.pull)) * ease * r ** 0.8 : 0;
      // the muscle jumps, swings past, and settles
      const w = Math.max(0, s - BEAT.fire[0]);
      const jump = r && w > 0 ? clamp(r ** 0.7 * (1 - Math.exp(-w * 9) * (Math.cos(w * 15) - 0.18 * Math.sin(w * 15))) * ease, 0, 1) : 0;

      // the tapper: the motor follows the depth, the tip also taps and is pushed back
      const deep = depth * T_.mm;
      const d = deep + hit * 3.2 - pull * 6;
      k.mot ||= svg.querySelector('[data-src*="tapper-mot"]');
      k.rod ||= svg.querySelector('[data-src*="tapper-rod"]');
      set(k.mot, { transform: `translate(${f1(px * deep)} ${f1(py * deep)})` });
      set(k.rod, { transform: `translate(${f1(px * d)} ${f1(py * d)})` });

      // the arm
      const i = Math.round(jump * (T_.n - 1));
      if (i !== arm) {
        if (arm) k[`arm${arm}`].setAttribute('visibility', 'hidden');
        if (i) k[`arm${i}`].setAttribute('visibility', 'visible');
        arm = i;
      }
      const [ex, ey] = T_.patch[i];
      set(k.halo, { cx: ex, cy: ey, opacity: (0.5 * fire).toFixed(2) });
      set(k.halof, { opacity: (0.45 * Math.max(hit, pull)).toFixed(2) });
      const kick = r ? Math.sin(Math.PI * lin(s, BEAT.fire[0] + 0.02, BEAT.fire[0] + 0.5)) * r : 0;
      set(k.shock, { transform: `translate(${f1(MID[0] + T_.out[0] * 16)} ${f1(MID[1] + T_.out[1] * 16)}) rotate(${f1((Math.atan2(T_.out[1], T_.out[0]) * 180) / Math.PI + 90)}) scale(${(0.6 + 0.55 * kick).toFixed(2)})` });
      show(k.shock, kick.toFixed(2));

      // the signal on the body
      draw(k.up, up);
      draw(k.down, down);
      const dim = r ? 1 - 0.7 * seg(s, BEAT.fire[0], BEAT.fire[0] + 0.25) : 1 - 0.7 * lin(s, 1.7, 2.1);
      [k.up, k.up0].forEach((e) => show(e, up > 0 ? dim : 0));
      [k.down, k.down0].forEach((e) => show(e, down > 0 ? dim : 0));
      const e = down > 0 ? downAt(down) : upAt(up);
      set(k.sig, { cx: f1(e.x), cy: f1(e.y), fill: down > 0 ? BLUE : GREEN });
      show(k.sig, (up > 0 && up < 1) || (down > 0 && down < 1) ? 1 : 0);

      // the lens: the tip on the skin first, then the spinal cord
      const turn = level < 0 ? 0 : seg(s, ...BEAT.turn);
      const go = level < 0 ? 0 : seg(s, BEAT.up[0], BEAT.up[1]);
      show(k.l2, turn);
      const at = [lerp(T_.tip[0] + px * Math.max(0, d), ROOT[0], go), lerp(T_.tip[1] + py * Math.max(0, d), ROOT[1], go)];
      const way = Math.hypot(lx - at[0], ly - at[1]);
      const u = [(lx - at[0]) / way, (ly - at[1]) / way];
      set(k.spot, { cx: f1(at[0]), cy: f1(at[1]) });
      k.lead.setAttribute('d', `M${f1(at[0] + u[0] * 15)} ${f1(at[1] + u[1] * 15)}L${f1(lx - u[0] * lr)} ${f1(ly - u[1] * lr)}`);
      if (turn < 1) {
        view.move(k, { d: depth, hit, pull });
        const [y0, y1] = [SKIN_Y, SKIN_Y + view.y(Math.max(0, depth))];
        k.dimv.setAttribute('d', `M58 ${y0}V${f1(y1)}`);
        k.dimh.setAttribute('d', `M50 ${y0}H66M50 ${f1(y1)}H66`);
        show(k.dim, clamp(depth / 3));
      }
      draw(k.cin, cin);
      draw(k.cout, cout);
      show(k.cin, cin > 0 ? 1 : 0);
      show(k.cout, cout > 0 ? 1 : 0);
      show(k.win, cin > 0 ? 1 : 0.25);
      show(k.wout, cout > 0 ? 1 : 0.25);
      const c = cout > 0 ? coutAt(cout) : cinAt(cin);
      set(k.csig, { cx: f1(c.x), cy: f1(c.y), fill: cout > 0 ? BLUE : GREEN });
      show(k.csig, (cin > 0 && cin < 1) || (cout > 0 && cout < 1) ? 1 : 0);
      const fill = full * q(BEAT.fill) ** 0.8 * (r ? 1 : 1 - 0.55 * lin(s, 1.95, 2.4));
      k.gauge.setAttribute('stroke-dasharray', `${f1(fill * ring)} ${f1(ring)}`);
      const lit = r && s > BEAT.cell[0] ? 1 : 0;
      k.cell.setAttribute('fill', lit ? RED : '#fff');
      k.flash.setAttribute('opacity', (r ? 0.42 * Math.sin(Math.PI * q(BEAT.cell)) : 0).toFixed(2));

      // words
      k.mm.textContent = level < 0 ? '' : `${depth.toFixed(0)} mm deep`;
      const quiet = level >= 0 && !r && s > 1.78;
      const fired = r && s > BEAT.fire[0] + 0.05;
      k.say.textContent = fired ? (mm === START ? 'The reflex starts' : 'A stronger reflex') : quiet ? 'No reflex' : '';
      k.say.setAttribute('fill', fired ? RED : MUTED);
      const line = level < 0
        ? ['Press on the tendon, then tap.', '', INK]
        : s < BEAT.up[0]
          ? ['The tip presses in, then taps.', '', INK]
          : s < BEAT.fill[0]
            ? ['The stretch is felt', 'and a signal runs to the spinal cord.', GREEN]
            : !r
              ? s < 1.72 ? ['Is it strong enough?', '', INK] : ['Too weak.', 'The spinal cord stays quiet.', MUTED]
              : s < BEAT.fire[0]
                ? s < BEAT.cell[0] ? ['Is it strong enough?', '', INK] : ['Yes. The spinal cord answers', 'by itself, without asking the brain.', BLUE]
                : ['The muscle jumps.', 'That is the stretch reflex.', RED];
      if (k.line1.textContent !== line[0]) {
        [k.line1.textContent, k.line2.textContent] = line;
        k.line1.setAttribute('fill', line[2]);
      }

      // the pens run from the tap on
      const x = level < 0 ? 0 : r ? penAt(s) : lerp(x0, x1, s < BEAT.tap[1] ? (penAt(s) - x0) / (x1 - x0) : lin(s, BEAT.tap[1] - 0.17, CLIP[0]));
      const n = Math.max(0, Math.round((x - x0) / 2));
      const [we, wf] = waves[Math.max(0, level)];
      k.emg.setAttribute('d', n > 1 ? poly(we.slice(0, n + 1)) : '');
      k.frc.setAttribute('d', n > 1 ? poly(wf.slice(0, n + 1)) : '');
      show(k.tapped, x > REC.tap ? 1 : 0);
      show(k.first, fired ? 1 : 0);
      show(k.then, r && s > BEAT.pull[0] + 0.15 ? 1 : 0);
      k.thumb.setAttribute('transform', `translate(${f1(stepX(lerp(slot, Math.max(0, level), seg(s, 0, 0.45))))} 0)`);
      show(k.thumb, level < 0 ? 0 : 1);
      TAPS.forEach(([, v], j) => {
        const here = j === level;
        const old = seen.has(j);
        // a depth without a reflex leaves a flat line
        [['be', BEAT.fire], ['bf', [BEAT.pull[0], BEAT.pull[1] + 0.2]]].forEach(([id, [a, b]]) => {
          const g = old ? 1 : here ? seg(s, a, b) : 0;
          const h = old || here ? Math.max(2.5 * (old ? 1 : lin(s, 1.7, 1.8)), 30 * v * g) : 0;
          set(k[id + j], { y: f1(BAR_Y - h), height: f1(h) });
        });
        set(k[`w${j}`], { fill: here ? INK : SEC, 'font-weight': here ? 700 : 500 });
      });
      if (level >= 0 && s >= CLIP[r ? 1 : 0] - 0.05) seen.add(level);
    }
    const clip = player(render);
    render(0);
    keys(svg);
    return {
      stops: TAPS.length,
      dwell: (n) => (TAPS[n][1] ? 3 : 2.05),
      step(n) {
        if (level >= 0) seen.add(level);
        if (n < 0) seen.clear();
        [from, slot] = [now, Math.max(0, level)];
        level = n;
        if (n < 0) clip.end(0);
        else clip.play(CLIP[TAPS[n][1] ? 1 : 0]);
      },
      /** Everything tapped, the deepest one shown */
      finish() {
        TAPS.forEach((_, i) => seen.add(i));
        this.step(TAPS.length - 1);
        clip.end(CLIP[1]);
      },
    };
  },
};

/* ══ 2. Reflex depth — Bae 2025, Table 1, participant S1 ═════════════════
   At every visit the tip presses in until the reflex fires. How deep it is then
   goes straight across into the chart. Below, at the same four times, the
   clinical test: a therapist snaps the arm straight and feels for the catch.
   The depth moves, the score does not. */
const SPAS = [
  ['Before', 13.78, 13.55, 14.18, 3],
  ['2 h', 17.76, 17.58, 17.93, 3],
  ['4 h', 17.57, 17.33, 17.76, 3],
  ['6 h', 17.74, 17.12, 18.44, 3],
];
const COLS = [282, 382, 455, 528];
const [WIN, FLOOR_Y] = [204, 324]; // the window with the skin: its width, its lower edge
const SKY = 58; // its upper edge
const SKIN = 158; // the skin, in the window and in the chart
const MM = 6.7; // px per mm, the same in both
const depthY = (mm) => SKIN + mm * MM;
const big = skinView({ id: 'dz', k: MM, half: WIN / 2 / MM + 0.5, floor: 30, bone: 24, labels: false });
const SCORE_Y = 366;
const X_ = BODY.exam;
const EXAMS = Array.from({ length: X_.n }, (_, i) => `exam-${String(i).padStart(2, '0')}`);
const GLOVE = '#2f6fd6';
const [PX, PY, PS] = [-2, 384, 0.88]; // where the therapist's picture stands
/* what happens at each push, in seconds from its start: a visit, or the medication (-1) */
const PLAN = [
  [[0, 0]],
  [[0, -1], [1.15, 1]],
  [[0, 2], [2.35, 3]],
];
const VISIT = 2.6;
const LONG = PLAN.map((p) => p[p.length - 1][0] + VISIT);

export const depth = {
  body() {
    const ticks = [5, 10, 15, 20].map((mm) => `<path d="M${WIN} ${f1(depthY(mm))}H558" stroke="${GRID}" stroke-width="1.300"/>${mm % 10 ? '' : t(WIN + 6, f1(depthY(mm) - 5), mm > 10 ? '20 mm' : mm, { a: 'start', size: 14, c: MUTED })}`).join('');
    const cols = SPAS.map(([name, v, lo, hi], i) => {
      const x = COLS[i];
      const c = i ? BLUE : INK;
      const y = depthY(v);
      return `<g data-stop="${Math.min(2, i)}" class="tap-stop" role="button" tabindex="0" aria-label="${i ? `${name} after the medication` : 'Before the medication'}"><rect x="${x - 36}" y="${SKY}" width="72" height="${SCORE_Y + 24 - SKY}" fill="transparent"/>${t(x, 84, name, { c: INK, w: 600 })}</g>
        ${i ? `<path data-k="join${i}" pathLength="1" d="M${COLS[i - 1]} ${f1(depthY(SPAS[i - 1][1]))}L${x} ${f1(y)}" fill="none" stroke="${BLUE}" stroke-width="3.500"/>` : ''}
        <g data-k="dot${i}"><path d="M${x - 5} ${f1(depthY(lo))}h10M${x - 5} ${f1(depthY(hi))}h10M${x} ${f1(depthY(lo))}V${f1(depthY(hi))}" stroke="${c}" stroke-width="1.500"/><circle cx="${x}" cy="${f1(y)}" r="8.500" fill="${c}" stroke="#fff" stroke-width="2.500"/>${t(x, f1(y - 17), v.toFixed(1), { c, w: 700, size: 20, halo: true })}</g>
        ${i ? `<path data-k="same${i}" pathLength="1" d="M${COLS[i - 1] + 20} ${SCORE_Y}H${x - 20}" stroke="${INK}" stroke-width="3"/>` : ''}
        <g data-k="score${i}"><circle cx="${x}" cy="${SCORE_Y}" r="19" fill="#fff" stroke="${INK}" stroke-width="2.400"/><clipPath id="sc${i}"><circle cx="${x}" cy="${SCORE_Y}" r="16"/></clipPath><g clip-path="url(#sc${i})"><g data-k="reel${i}">${[3, 2, 1, 0, 4, 3, 2, 1, 0, 4, 3].map((n, j) => t(x, SCORE_Y + 7 - j * 34, n, { c: INK, w: 700, size: 21, fixed: true })).join('')}</g></g></g>`;
    }).join('');
    const say = (y, s) => t(352, y, s, { a: 'start', size: 15.5 });
    return `<defs><clipPath id="dwin"><rect x="0" y="${SKY}" width="${WIN}" height="${FLOOR_Y - SKY}" rx="16"/></clipPath></defs>
      ${t(0, 20, 'Depth where the reflex starts', { a: 'start', c: INK, w: 700, size: 20 })}${t(0, 44, 'How far the tip must press in before the muscle jumps', { a: 'start', size: 16 })}
      <rect data-k="after" x="328" y="${SKY}" width="232" height="${FLOOR_Y - SKY}" rx="14" fill="#eaf1fb"/>
      ${ticks}<path d="M${WIN} ${SKIN}H558" stroke="#b8745a" stroke-width="3"/>
      <g clip-path="url(#dwin)"><rect y="${SKY}" width="${WIN}" height="260" fill="#f3f7fd"/><g transform="translate(${WIN / 2} ${SKIN})">${big.body}</g></g><rect x="1" y="${SKY + 1}" width="${WIN - 2}" height="${FLOOR_Y - SKY - 2}" rx="15" fill="none" stroke="#c9d4e4" stroke-width="2"/>
      ${t(10, SKIN + 19, 'Skin', { a: 'start', size: 14, c: '#6b4a3c', w: 600, halo: true })}${t(10, SKIN + 82, 'Tendon', { a: 'start', size: 14, c: '#6b4a3c', w: 600, halo: true })}
      <path data-k="guide" stroke="${RED}" stroke-width="2.200" stroke-dasharray="5 5"/>
      ${cols}
      <ellipse data-k="lie" cx="328" cy="${SKIN + 1}" rx="26" ry="4" fill="#0b1b3a" fill-opacity="0.2"/><g data-k="pill">${PILL(62)}</g>
      <g data-k="dose">${t(328, 104, 'Medication', { size: 15.5, c: BLUE, w: 700, halo: true })}</g>
      ${t(556, 312, 'About 4 mm deeper: calmer', { a: 'end', size: 16, c: BLUE, w: 700, k: 'gain', halo: true })}
      ${t(0, SCORE_Y - 4, 'Clinical score,', { a: 'start', size: 16, c: INK, w: 700 })}${t(0, SCORE_Y + 17, 'judged by hand', { a: 'start', size: 16 })}${t(COLS[3] + 19, SCORE_Y + 46, 'No change, every time', { a: 'end', size: 16, c: INK, w: 700, k: 'flat' })}
      <g transform="translate(${PX} ${PY}) scale(${PS})">${EXAMS.map((n, i) => pic(n, 0, 0, X_.size[0], X_.size[1], `data-k="x${i}"${i ? ' visibility="hidden"' : ''}`)).join('')}
        <path data-k="arc" fill="none" stroke="${RED}" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="1 8"/>
        <g data-k="catch"><path data-k="hot" fill="none" stroke="${RED}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.4"/><path data-k="mark" stroke="${RED}" stroke-width="4.500" stroke-linecap="round"/></g></g>
      <text x="352" y="486" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}"><tspan font-weight="700" fill="${GLOVE}">The therapist</tspan> snaps</text>
      ${say(507, 'the arm straight, feels')}<text x="352" y="528" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}">where it <tspan data-k="say" font-weight="700" fill="${RED}">catches</tspan>, and</text>${say(549, 'gives a score: 0 to 4')}`;
  },
  init(svg) {
    const k = parts(svg);
    const [ex, ey] = X_.E;
    const [from, to] = X_.span;
    const STOP = 82; // the elbow angle at which it catches
    let shown = 0;
    /** el: how far the elbow is bent, in degrees */
    const place = (el, caught) => {
      const i = Math.round(clamp((from - el) / (from - to)) * (X_.n - 1));
      if (i !== shown) {
        k[`x${i}`].setAttribute('visibility', 'visible');
        k[`x${shown}`].setAttribute('visibility', 'hidden');
        shown = i;
      }
      const at = (n) => Math.atan2(X_.wrist[n][1] - ey, X_.wrist[n][0] - ex);
      const p = (r, q) => `${f1(ex + Math.cos(q) * r)} ${f1(ey + Math.sin(q) * r)}`;
      const start = at(0);
      const stop = at(Math.round(((from - STOP) / (from - to)) * (X_.n - 1)));
      const a = Math.min(at(i), stop);
      k.arc.setAttribute('d', a - start > 0.05 ? `M${p(X_.arc, start)}A${X_.arc} ${X_.arc} 0 0 1 ${p(X_.arc, a)}` : '');
      k.mark.setAttribute('d', `M${p(X_.arc - 13, stop)}L${p(X_.arc + 13, stop)}`);
      const b = X_.belly[i];
      k.hot.setAttribute('d', `M${b.slice(4, 14).reduce((s, v, n) => s + (n && n % 2 === 0 ? 'L' : ' ') + v, '')}`);
      show(k.catch, caught);
      k.say.style.opacity = lerp(0.4, 1, caught);
    };
    let step = -1;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /** seconds since visit i began; -1 before it, 99 long after */
    const since = (i, s) => {
      const n = PLAN.findIndex((p) => p.some(([, v]) => v === i));
      if (step !== n) return step > n ? 99 : -1;
      const u = s - PLAN[n].find(([, v]) => v === i)[0];
      return u < 0 ? -1 : u > VISIT ? 99 : u;
    };
    function render(s) {
      const pill = since(-1, s);
      const fall = pill < 0 ? 0 : lin(pill, 0.05, 0.9);
      const rest = SKIN - 21; // it lies on the skin line
      const y = fall < 0.7 ? lerp(-40, rest, (fall / 0.7) ** 2) : rest - Math.sin(((fall - 0.7) / 0.3) * Math.PI) * 16;
      k.pill.setAttribute('transform', `translate(328 ${f1(y)}) scale(${lerp(1.3, 1, fall).toFixed(2)}) rotate(${f1(-70 * (1 - Math.min(1, fall / 0.7)))})`);
      show(k.pill, fall > 0 ? 1 : 0);
      show(k.lie, fall < 0.4 ? 0 : (clamp(1 - (rest - y) / 60) * 0.9).toFixed(2));
      const eased = pill < 0 ? 0 : seg(pill, 0.7, 1.1);
      show(k.dose, eased);
      show(k.after, eased);
      const u = SPAS.map((_, i) => since(i, s));
      const live = u.findIndex((v) => v >= 0 && v < 99);
      SPAS.forEach(([, mm], i) => {
        const pop = u[i] < 0 ? 0 : seg(u[i], 1.02, 1.2);
        set(k[`dot${i}`], { transform: `translate(${COLS[i]} ${f1(depthY(mm))}) scale(${f1(0.5 + 0.5 * pop + 0.25 * Math.sin(Math.PI * clamp((u[i] - 1.02) / 0.4)))}) translate(${-COLS[i]} ${f1(-depthY(mm))})` });
        show(k[`dot${i}`], pop);
        if (i) draw(k[`join${i}`], u[i] < 0 ? 0 : seg(u[i], 1.1, 1.5));
        // the score spins like a counter, and stops at the same number
        const w = u[i] < 0 ? 0 : lin(u[i], 1.5, 2.3);
        k[`reel${i}`].setAttribute('transform', `translate(0 ${f1(340 * (1 - (1 - w) ** 3))})`);
        show(k[`score${i}`], u[i] > 1.4 ? 1 : 0.18);
        if (i) draw(k[`same${i}`], u[i] < 0 ? 0 : seg(u[i], 2.2, 2.6));
      });
      // the tip: down to the depth where the reflex fires, a jump, and out again; at rest it stays in at the last depth
      const v = live >= 0 ? live : u.reduce((a, b, i) => (b === 99 ? i : a), -1);
      const w = v < 0 ? -1 : u[v];
      const mm = v < 0 ? 0 : SPAS[v][1];
      const out = live >= 0 && v < 3 ? seg(w, 2.05, 2.5) : 0;
      const d = v < 0 ? -5 : lerp(lerp(-5, mm, lin(w, 0.05, 0.9) ** 0.9), v === 3 || w === 99 ? mm : -5, out);
      const jump = w >= 0 && w < 99 ? Math.sin(Math.PI * lin(w, 0.92, 1.7)) ** 0.8 : 0;
      big.move(k, { d, pull: 0.9 * jump, hot: jump });
      const g = w < 0 ? 0 : seg(w, 0.95, 1.12);
      k.guide.setAttribute('d', v < 0 ? '' : `M${WIN / 2 + 50} ${f1(depthY(mm))}H${f1(lerp(WIN / 2 + 50, COLS[v] - 12, g))}`);
      show(k.guide, g * (1 - out));
      show(k.gain, u[1] > 1.3 ? 1 : 0);
      show(k.flat, u[1] > 2.4 ? 1 : 0);
      // the therapist's test at this visit
      let el = from;
      let caught = 0;
      if (live >= 0) {
        if (w <= 1.05) el = from;
        else if (w <= 1.33) el = lerp(from, STOP, ((w - 1.05) / 0.28) ** 1.6);
        else if (w <= 1.95) el = STOP + 4 * Math.exp(-(w - 1.33) * 6) * Math.sin((w - 1.33) * 34);
        else el = lerp(STOP, from, seg(w, 2.0, VISIT));
        caught = w > 1.33 && w < 2.1 ? 1 : 0;
      }
      if (still) [el, caught] = [STOP, 1];
      place(el, caught);
    }
    const clip = player(render);
    render(0);
    keys(svg);
    return {
      stops: PLAN.length,
      dwell: (n) => LONG[n] - 0.6,
      step(n) {
        step = n;
        if (n < 0) clip.end(0);
        else clip.play(LONG[n]);
      },
      finish() {
        this.step(PLAN.length - 1);
        clip.end(LONG[PLAN.length - 1]);
      },
    };
  },
};
