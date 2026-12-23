/**
 * Moving figures. Each scene: body() returns SVG markup; init(svg) returns
 * { scroll(p), live(time, dt) }. scroll(p): scroll progress 0..1.
 * - Numbers come from the cited paper.
 * - The person is one plain model everywhere: no face, hair, skin colour or shading.
 *   Muscles, bones, cord and nerves are redrawn from a real anatomical model.
 * - The robots are solid models: figures3d.js, loaded when they come near.
 * - Colour separates movements. Red, blue and green are the colours the VR
 *   game itself uses for its three gestures.
 */
import { ART } from '../data/art.js?v=20261223d';
import { BODY } from '../data/bodies.js?v=20261223d';
import { loopWide, loopPhone } from './figures-loop.js?v=20261223d';
import {
  INK, SEC, MUTED, GRID, BLUE, RED, GREEN, VIVID, TONE,
  clamp, seg, lin, lerp, rad, f1, set, show, poly, parts, t, TYPE, wrap180, mixer, line, layers, brain, scale, fade, along, draw, player, pic, pictures, } from './draw.js?v=20261223d';

/** The belly shortens toward the shoulder and thickens */
const contract = ([[ax, ay], [bx, by]], f, thick = 0.16, short = 0.045) => {
  const a = Math.atan2(by - ay, bx - ax);
  const d = (a * 180) / Math.PI;
  return `translate(${f1(bx)} ${f1(by)}) rotate(${d.toFixed(2)}) scale(${(1 - short * f).toFixed(3)} ${(1 + thick * f).toFixed(3)}) rotate(${(-d).toFixed(2)}) translate(${f1(-bx)} ${f1(-by)})`;
};
/* ══ Measure 1. Tendon tap ═══════════════════════════════════════════════
   Setup after Bae 2025, Fig. 1 and Yang 2026, Fig. 1: seated, forearm in a cast
   that begins just past the elbow crease; a linear motor on a stage presses its
   tip on the biceps tendon in that crease, then taps. The order of events after
   Bae 2025, Fig. 2: the tap (4 ms), the muscle's electrical answer about 20 ms
   later, and only then the force that pushes the tip back. Signals are schematic.
   One push of the scroll, one depth, played to its end; the switch below the
   recordings can be pressed as well, and collects the results. */
const T_ = BODY.tap;
const TAPS = [
  [0, 0],
  [4, 0],
  [8, 0],
  [12, 0.3],
  [16, 0.62],
  [20, 1],
];
const START = 12;
const TIP = [231, 314]; // the elbow crease
const TILT = 48; // degrees above the forearm
const PUSH = [-Math.cos(rad(TILT)), Math.sin(rad(TILT))];
const PX_MM = 0.64; // drawing px per mm in the large view
const [EMGC, FORCEC] = ['#c26a00', '#7a4fc4']; // each sensor and its recording share a colour
// inside the spinal cord, seen from above: back of the body to the left
const C_IN = 'M80 172C80 158 78 150 66 146C50 142 38 134 38 122C38 112 46 108 54 106C66 103 80 104 90 108';
const C_OUT = 'M94 110C104 114 108 124 104 134C100 144 90 148 86 156L86 172';
/** Colours of the tapper's parts: body, shade, dark side, line */
const METAL = ['#ffffff', '#e4eaf2', '#cbd5e2', INK];
const STEEL = ['#eef2f8', '#d3dce8', '#b4c0d0', INK];
const TAPPER = {
  fix: { stage: METAL, micro: STEEL },
  rod: { neck: METAL, sensor: ['#a98bdc', '#8d68cd', FORCEC, INK], head: ['#59667a', '#414b5c', '#2b3341', INK] },
  mot: { carr: STEEL, flange: ['#cfdbee', '#afc0dc', '#8ea4c6', INK], stator: METAL },
};
const tapperPart = (g) => `<g data-k="${g}">${Object.entries(TAPPER[g]).map(([n, c]) => layers(ART.tapper[g][n], c)).join('')}</g>`;
/* one clip, in seconds: press in, tap, up the nerve, through the cord, back, the muscle fires, then pulls */
const BEAT = { press: [0.05, 0.6], tap: [0.75, 0.87], up: [0.87, 1.3], in: [1.3, 1.6], out: [1.6, 1.8], down: [1.8, 2.08], fire: [2.08, 2.75], pull: [2.32, 2.62], ease: [2.95, 3.6] };
const CLIP = [2.3, 3.7]; // without and with a reflex
const REC = { x0: 10, x1: 550, emg: 520, force: 604, tap: 96 }; // the two recordings
/** where the pen is on the paper, s seconds in; slow motion, so the paper runs evenly after the tap */
const penAt = (s) => (s < BEAT.tap[1] ? lerp(REC.x0, REC.tap + 10, lin(s, 0.05, BEAT.tap[1])) : lerp(REC.tap + 10, REC.x1, lin(s, BEAT.tap[1], 3.6)));
const FIRE_X = penAt(BEAT.fire[0]);
const PULL_X = penAt(BEAT.pull[0]);
const stepX = (i) => 50 + i * 92;
const STEP_Y = 700; // the switch: one place for every depth
const BAR_Y = 668; // the results stand on it
const tap = {
  body() {
    const cordBox = `<g transform="translate(212 8)"><clipPath id="cb"><rect x="1" y="1" width="164" height="168" rx="15"/></clipPath><rect width="166" height="170" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
      <g clip-path="url(#cb)">
        <path d="M112 44C140 26 176 40 176 85C176 130 140 144 112 126C104 112 104 58 112 44Z" fill="#f1f4f9" stroke="#c3cddb" stroke-width="1.500"/>
        <path d="M112 44C92 26 66 26 52 40C40 52 20 66 -6 72V98C20 104 38 116 46 128M112 126C104 134 100 138 96 140" fill="none" stroke="#c3cddb" stroke-width="7" stroke-linejoin="round"/><path d="M112 44C92 26 66 26 52 40C40 52 20 66 -6 72V98C20 104 38 116 46 128" fill="none" stroke="#f1f4f9" stroke-width="4"/>
        <path d="M84 85L98 81C101 66 92 48 72 48C52 48 42 64 42 80L47 85L42 90C42 106 52 122 72 122C92 122 101 104 98 89Z" fill="#fffaf0" stroke="${TONE.cordL}" stroke-width="2"/>
        <path d="M70 80C62 78 54 70 49 62C47 58 50 56 53 58C60 64 66 66 72 64C80 58 94 62 94 72C94 79 84 80 78 82V88C84 90 94 91 94 98C94 108 80 112 72 106C66 104 60 106 53 112C50 114 47 112 49 108C54 100 62 92 70 90Z" fill="#ead9b0" stroke="#c9a24a" stroke-width="1.300"/>
        <path d="${C_IN}" fill="none" stroke="#efdca4" stroke-width="9" stroke-linecap="round"/><path d="${C_OUT}" fill="none" stroke="#efdca4" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="47" cy="139" rx="12" ry="8" transform="rotate(24 47 139)" fill="#efdca4" stroke="${TONE.cordL}" stroke-width="1.300"/>
        <path data-k="cin" pathLength="1" d="${C_IN}" fill="none" stroke="${GREEN}" stroke-width="3.500" stroke-linecap="round"/><path data-k="cout" pathLength="1" d="${C_OUT}" fill="none" stroke="${BLUE}" stroke-width="3.500" stroke-linecap="round"/>
        <circle data-k="flash" cx="92" cy="109" r="17" fill="${RED}" opacity="0"/><circle data-k="syn" cx="92" cy="109" r="6" fill="#fff" stroke="${RED}" stroke-width="2.500"/>
        <circle data-k="csig" r="5.500" stroke="#fff" stroke-width="2"/>
      </g>${t(12, 24, 'Spinal cord', { a: 'start', size: 16, halo: true })}</g>`;
    // zoom window: skin, tendon and bone under the tip; 4.6 px per mm
    const zoom = `<g transform="translate(388 8)"><clipPath id="zc"><rect x="1" y="1" width="168" height="168" rx="15"/></clipPath><rect width="170" height="170" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
      <g clip-path="url(#zc)">
        <path data-k="flesh" fill="#f7e9e2"/><path data-k="fat" fill="none" stroke="#f0dcbf" stroke-width="7"/><path data-k="skin" fill="none" stroke="#8a6a5c" stroke-width="2.500"/>
        <path data-k="cordz" fill="none" stroke="${TONE.tenL}" stroke-width="17"/><path data-k="tendz" fill="none" stroke="${TONE.ten}" stroke-width="13.500"/><path data-k="fib1" fill="none" stroke="#d6c3a5" stroke-width="1.200"/><path data-k="fib2" fill="none" stroke="#d6c3a5" stroke-width="1.200"/>
        <path d="M-4 158C30 148 104 146 174 156V180H-4Z" fill="#fff" stroke="#8fa0b8" stroke-width="2"/>
        <path data-k="headz" d="M65 -190V-12A12 12 0 0 0 89 -12V-190Z" fill="#414b5c" stroke="${INK}" stroke-width="2"/>
      </g>
      ${TAPS.map(([m]) => `<path d="M134 ${f1(44 + m * 4.6)}H141" stroke="${SEC}" stroke-width="1.500"/>${t(145, f1(49 + m * 4.6), m, { a: 'start', size: 13.500, fixed: true })}`).join('')}
      <path data-k="ptr" d="M130 0L121 -5V5Z" fill="${INK}"/>
      ${t(12, 24, 'Skin', { a: 'start', size: 16 })}${t(12, 133, 'Tendon', { a: 'start', size: 16, halo: true })}${t(12, 166, 'Bone', { a: 'start', size: 16, halo: true })}${t(164, 24, 'mm', { a: 'end', size: 14 })}
    </g>`;
    const [cx, cy] = T_.cordpt;
    const { x0, x1, emg, force } = REC;
    const [bx, by, bx1, by1] = T_.box;
    const key = (y, c, k, a, b) => `<g data-k="${k}"><path d="M150 ${y - 5}H176" stroke="${c}" stroke-width="4" stroke-linecap="round"/><text x="186" y="${y}" font-size="${f1(15 * TYPE)}" font-weight="500" fill="${SEC}"><tspan font-weight="700" fill="${c}">${a}</tspan> ${b}</text></g>`;
    const pad = `translate(${T_.emg[0] - 1} ${T_.emg[1] + 2}) rotate(${f1((Math.atan2(T_.emgdir[1], T_.emgdir[0]) * 180) / Math.PI)})`;
    return `${pic('tap', 0, 0, 560, 470)}
      <path data-k="tendA" fill="none" stroke="${TONE.tenL}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path data-k="tendB" fill="none" stroke="${TONE.ten}" stroke-width="4.800" stroke-linecap="round" stroke-linejoin="round"/>
      <g data-k="bi">${pic('tap-bi', bx, by, bx1 - bx, by1 - by)}<path data-k="hot" d="M${T_.belly.slice(2, 8).map((q) => q.join(' ')).join('L')}" fill="none" stroke="${RED}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" opacity="0"/></g>
      <path data-k="up" pathLength="1" d="${T_.nerve}" fill="none" stroke="${GREEN}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path data-k="down" pathLength="1" d="${T_.nerve2}" fill="none" stroke="${BLUE}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle data-k="halo" cx="${T_.emg[0]}" cy="${T_.emg[1]}" r="26" fill="${EMGC}" opacity="0"/><path data-k="wireE" d="M${T_.emg[0] + 12} ${T_.emg[1] - 6}C236 226 262 232 268 246" fill="none" stroke="${EMGC}" stroke-width="2.200" stroke-linecap="round"/>
      <g transform="${pad}"><rect x="-17" y="-6" width="34" height="12" rx="5" fill="#ffd9a6" stroke="${EMGC}" stroke-width="2.200"/><circle cx="-7.500" r="2.500" fill="${EMGC}"/><circle cx="7.500" r="2.500" fill="${EMGC}"/></g>${t(274, 243, 'EMG', { a: 'start', size: 15.500, c: EMGC, w: 700, halo: true })}
      <g transform="translate(${TIP[0]} ${TIP[1]})">${tapperPart('fix')}</g>
      <circle data-k="halof" cx="${TIP[0] + 24}" cy="${TIP[1] - 27}" r="24" fill="${FORCEC}" opacity="0"/>
      <g transform="translate(${TIP[0]} ${TIP[1]})">${tapperPart('rod')}${tapperPart('mot')}</g>
      <path d="M${f1(cx + 8)} ${f1(cy)}H212" fill="none" stroke="#8a93a3" stroke-width="1.500"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="8.500" fill="none" stroke="#5b6470" stroke-width="1.800"/>
      <circle data-k="sig" r="6.500" stroke="#fff" stroke-width="2.500"/>
      ${cordBox}${zoom}
      ${t(348, 354, 'Cast', { c: '#fff', w: 600, size: 16 })}${t(400, 204, 'Linear motor', { a: 'start' })}<path d="M${TIP[0] + 32} ${TIP[1] - 22}L302 296" stroke="${FORCEC}" stroke-width="2" stroke-linecap="round"/>${t(306, 302, 'Force sensor', { a: 'start', size: 15.500, c: FORCEC, w: 700, halo: true })}
      ${t(556, 242, '', { a: 'end', size: 26, w: 700, c: INK, k: 'mm', halo: true })}${t(556, 268, '', { a: 'end', size: 18, w: 700, k: 'say', halo: true })}
      ${key(414, GREEN, 'kup', 'Stretch signal', 'up to the spinal cord')}${key(437, BLUE, 'kdown', 'Answer', 'back to the muscle')}
      ${t(x0, 478, 'EMG', { a: 'start', size: 16, c: EMGC, w: 700 })}${t(x0 + 48 * TYPE, 478, 'the muscle’s electrical signal', { a: 'start', size: 15 })}
      ${t(x0, 566, 'Force', { a: 'start', size: 16, c: FORCEC, w: 700 })}${t(x0 + 54 * TYPE, 566, 'on the tip, felt by the sensor behind it', { a: 'start', size: 15 })}
      <path d="M${x0} ${emg}H${x1}M${x0} ${force + 14}H${x1}" stroke="${GRID}" stroke-width="1.500"/>
      <g data-k="tapped"><path d="M${REC.tap} ${emg - 30}V${emg + 26}M${REC.tap} ${emg + 56}V${force + 16}" stroke="${INK}" stroke-width="1.500" stroke-dasharray="3 4"/>${t(REC.tap + 7, emg - 18, 'tap', { a: 'start', size: 15, c: INK, w: 600 })}</g>
      <path data-k="emg" fill="none" stroke="${EMGC}" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/><path data-k="frc" fill="none" stroke="${FORCEC}" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/>
      <g data-k="first">${t(556, 478, '1. The muscle fires', { a: 'end', size: 15.500, c: EMGC, w: 700, halo: true })}</g><g data-k="then">${t(556, 566, '2. Then it pulls', { a: 'end', size: 15.500, c: FORCEC, w: 700, halo: true })}</g>
      ${t(10, 654, 'Press a depth, or keep scrolling.', { a: 'start', size: 16, k: 'hint' })}
      <rect x="4" y="${STEP_Y - 24}" width="552" height="48" rx="24" fill="#e8eef7"/>
      <g data-k="thumb"><rect x="-43" y="${STEP_Y - 18}" width="86" height="40" rx="20" fill="#0b1b3a" fill-opacity="0.07"/><rect x="-43" y="${STEP_Y - 20}" width="86" height="40" rx="20" fill="#fff" stroke="#c9d4e4"/></g>
      ${TAPS.map(([mm], i) => `<g data-stop="${i}" class="tap-stop" role="button" tabindex="0" aria-label="Tap at ${mm} mm"><rect x="${stepX(i) - 46}" y="${BAR_Y - 48}" width="92" height="108" fill="transparent"/><rect data-k="be${i}" x="${stepX(i) - 14}" width="12" rx="2.500" fill="${EMGC}"/><rect data-k="bf${i}" x="${stepX(i) + 2}" width="12" rx="2.500" fill="${FORCEC}"/>${t(stepX(i), STEP_Y + 6.5, i === 5 ? `${mm} mm` : mm, { size: 18, k: `w${i}` })}</g>`).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const [upAt, downAt, cinAt, coutAt] = [along(k.up), along(k.down), along(k.cin), along(k.cout)];
    const low = T_.belly[8]; // lower end of the muscle
    const high = T_.belly[0];
    const { x0, x1, emg, force } = REC;
    /* the two recordings for each depth. EMG: quiet, a blip at the tap, a burst if the reflex fires.
       Force: it rises while the tip presses in, jumps at the tap, and swells a moment after the burst */
    const waves = TAPS.map(([mm, r], n) => {
      const [e, f] = [[], []];
      const before = n ? TAPS[n - 1][0] : 0;
      for (let x = x0; x <= x1; x += 2) {
        const hum = 1.1 * Math.sin(x * 1.7 + n) * Math.sin(x * 0.63 + 2 * n);
        const blip = 7 * Math.exp(-(((x - REC.tap - 5) / 4) ** 2)) * Math.sin((x - REC.tap) * 0.9);
        const u = (x - FIRE_X) / 26;
        const burst = u > 0 ? 31 * r ** 0.75 * u * Math.exp(1 - u) : 0;
        e.push([x, emg + hum + blip - burst * Math.sin(x * 1.05) * (0.74 + 0.26 * Math.sin(x * 0.37))]);
        const v = (x - PULL_X) / 46;
        const push = v > 0 ? 34 * r * (v * Math.exp(1 - v)) ** 1.5 : 0;
        const hold = 0.62 * lerp(before, mm, lin(x, x0 + 4, REC.tap - 26));
        f.push([x, force + 12 - hold - 17 * Math.exp(-(((x - REC.tap - 4) / 3.6) ** 2)) - push + 0.4 * Math.sin(x * 0.8 + n)]);
      }
      return [e, f];
    });
    let level = -1; // which depth is shown
    let from = 0; // the depth the tip comes from
    let now = 0; // the depth it has reached
    let slot = 0; // where the switch comes from
    const seen = new Set(); // depths tapped so far

    function render(s) {
      const [mm, r] = level < 0 ? [0, 0] : TAPS[level];
      const q = ([a, b]) => (level < 0 ? 0 : lin(s, a, b));
      const depth = lerp(from, mm, level < 0 ? 1 : seg(s, ...BEAT.press));
      now = depth;
      const hit = Math.sin(Math.PI * q(BEAT.tap)) ** 2; // the quick tap
      const [up, cin] = [q(BEAT.up), q(BEAT.in)];
      const [cout, down] = r ? [q(BEAT.out), q(BEAT.down)] : [0, 0];
      const fire = r ? Math.sin(Math.PI * q(BEAT.fire)) ** 0.7 * lerp(0.5, 1, r) : 0;
      const pull = r ? Math.sin((Math.PI / 2) * q(BEAT.pull)) * (1 - 0.9 * seg(s, ...BEAT.ease)) * r ** 0.8 : 0;
      const wait = level < 0 ? 8 : 0; // before the first tap the tip waits above the skin
      const d = depth * PX_MM + hit * 3.5 - pull * 7.5 - wait;
      const push = depth * PX_MM - wait - pull * 1.2;
      k.mot.setAttribute('transform', `translate(${f1(PUSH[0] * push)} ${f1(PUSH[1] * push)})`);
      k.rod.setAttribute('transform', `translate(${f1(PUSH[0] * d)} ${f1(PUSH[1] * d)})`);
      const end = [TIP[0] + PUSH[0] * Math.max(0, d), TIP[1] + PUSH[1] * Math.max(0, d)]; // where the skin meets the tip

      // muscle to forearm: the tendon bends around the tip
      k.bi.setAttribute('transform', contract([low, high], pull, 0.2, 0.06));
      k.hot.setAttribute('opacity', f1(fire * 0.55));
      const a = [lerp(low[0], high[0], 0.06 * pull) - 9, lerp(low[1], high[1], 0.06 * pull) - 10];
      const at = [end[0] + PUSH[0] * 3.5, end[1] + PUSH[1] * 3.5];
      const sag = clamp((d - 1) / 5);
      const mid = [lerp(236, at[0] + 2, sag), lerp(334, Math.max(334, at[1]), sag)];
      const cord = `M${f1(a[0])} ${f1(a[1])}Q${f1(mid[0] - 6)} ${f1(mid[1] - 3)} ${f1(mid[0])} ${f1(mid[1])}Q${f1(mid[0] + 7)} ${f1(mid[1] + 3)} 263 340`;
      k.tendA.setAttribute('d', cord);
      k.tendB.setAttribute('d', cord);

      draw(k.up, up);
      draw(k.down, down);
      draw(k.cin, cin);
      draw(k.cout, cout);
      const dim = r ? 1 : 1 - 0.75 * lin(s, 1.7, 2.1);
      show(k.up, up > 0 ? dim : 0);
      show(k.cin, cin > 0 ? dim : 0);
      show(k.down, down > 0 ? 1 : 0);
      show(k.cout, cout > 0 ? 1 : 0);
      const e = down > 0 ? downAt(down) : upAt(up);
      set(k.sig, { cx: f1(e.x), cy: f1(e.y), fill: down > 0 ? BLUE : GREEN });
      show(k.sig, (up > 0 && up < 1) || (down > 0 && down < 1) ? 1 : 0);
      const c = cout > 0 ? coutAt(cout) : cinAt(cin);
      set(k.csig, { cx: f1(c.x), cy: f1(c.y), fill: cout > 0 ? BLUE : GREEN });
      show(k.csig, (cin > 0 && cin < 1) || (cout > 0 && cout < 1) ? 1 : 0);
      k.syn.setAttribute('fill', r && cin >= 1 ? RED : '#fff');
      k.flash.setAttribute('opacity', f1(r ? 0.3 * Math.sin(Math.PI * lin(s, 1.52, 1.95)) : 0));
      show(k.kup, up > 0 ? 1 : 0.4);
      show(k.kdown, down > 0 ? 1 : 0.4);
      // the sensors light up when they pick something up
      k.halo.setAttribute('opacity', (0.42 * fire).toFixed(2));
      k.halof.setAttribute('opacity', (0.4 * Math.max(hit, pull)).toFixed(2));

      // Zoom window, true to scale
      const z = 44 + depth * 4.6 + hit * 5 - pull * 13 - (level < 0 ? 26 : 0);
      k.headz.setAttribute('transform', `translate(0 ${f1(z)})`);
      const zs = Math.max(44.5, z);
      const dent = (o) => {
        const m = f1(lerp(44, zs, 0.6) + o);
        return `M-6 ${44 + o}C30 ${44 + o} 54 ${44 + o} 60 ${m}C63 ${f1(zs - Math.min(5, zs - 44) + o)} 67 ${f1(zs + o)} 77 ${f1(zs + o)}S91 ${f1(zs - Math.min(5, zs - 44) + o)} 94 ${m}C100 ${44 + o} 122 ${44 + o} 176 ${44 + o}`;
      };
      k.skin.setAttribute('d', dent(0));
      k.fat.setAttribute('d', dent(5));
      k.flesh.setAttribute('d', `${dent(0)}V190H-6Z`);
      const tz = Math.max(104 - pull * 9, zs + 13);
      const run = (o) => `M-6 ${104 + o}C30 ${104 + o} 56 ${f1(tz + o)} 77 ${f1(tz + o)}S124 ${104 + o} 176 ${104 + o}`;
      k.cordz.setAttribute('d', run(0));
      k.tendz.setAttribute('d', run(0));
      k.fib1.setAttribute('d', run(-2.5));
      k.fib2.setAttribute('d', run(2.5));
      k.ptr.setAttribute('transform', `translate(0 ${f1(44 + depth * 4.6)})`);

      k.mm.textContent = `${depth.toFixed(0)} mm deep`;
      const quiet = level >= 0 && !r && s > 1.75;
      const fired = r && s > BEAT.fire[0] + 0.05;
      k.say.textContent = fired ? (mm === START ? 'The reflex starts' : 'A stronger reflex') : quiet ? 'No reflex' : '';
      k.say.setAttribute('fill', fired ? RED : MUTED);

      // The pens run from the tap on
      const x = level < 0 ? 0 : r ? penAt(s) : lerp(x0, x1, s < BEAT.tap[1] ? (penAt(s) - x0) / (x1 - x0) : lin(s, BEAT.tap[1] - 0.17, 2.3));
      const n = Math.max(0, Math.round((x - x0) / 2));
      const [we, wf] = waves[Math.max(0, level)];
      k.emg.setAttribute('d', n > 1 ? poly(we.slice(0, n + 1)) : '');
      k.frc.setAttribute('d', n > 1 ? poly(wf.slice(0, n + 1)) : '');
      show(k.tapped, x > REC.tap ? 1 : 0);
      show(k.first, fired ? 1 : 0);
      show(k.then, r && s > BEAT.pull[0] + 0.15 ? 1 : 0);
      k.thumb.setAttribute('transform', `translate(${f1(stepX(lerp(slot, Math.max(0, level), seg(s, 0, 0.45))))} 0)`);
      show(k.thumb, level < 0 ? 0 : 1);
      show(k.hint, [3, 4, 5].some((j) => seen.has(j)) ? 0 : 1);
      TAPS.forEach(([, v], j) => {
        const here = j === level;
        const old = seen.has(j);
        // a depth without a reflex leaves a flat line
        [['be', BEAT.fire], ['bf', [BEAT.pull[0], BEAT.pull[1] + 0.2]]].forEach(([id, [a, b]]) => {
          const g = old ? 1 : here ? seg(s, a, b) : 0;
          const h = old || here ? Math.max(2.5 * (old ? 1 : lin(s, 1.7, 1.8)), 40 * v * g) : 0;
          set(k[id + j], { y: f1(BAR_Y - h), height: f1(h) });
        });
        set(k[`w${j}`], { fill: here ? INK : SEC, 'font-weight': here ? 700 : 500 });
      });
      if (level >= 0 && s >= CLIP[r ? 1 : 0] - 0.05) seen.add(level);
    }
    const clip = player(render);
    render(0);
    svg.querySelectorAll('.tap-stop').forEach((g) =>
      g.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      })
    );
    return {
      stops: TAPS.length,
      dwell: (n) => (TAPS[n][1] ? 2.9 : 1.95),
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
      clip: (s) => clip.end(s),
    };
  },
};

/* ══ Measure 2. Reflex depth — Bae 2025, Table 1, participant S1 ═════════
   Each bar is the tip pressing in until the reflex fires. Below: the clinical
   test, where a therapist snaps the arm straight and feels for the catch. Both
   are done at every visit: the depth moves, the score does not. */
const SPAS = [
  ['Before', 13.78, 13.55, 14.18, 3],
  ['2 h', 17.76, 17.58, 17.93, 3],
  ['4 h', 17.57, 17.33, 17.76, 3],
  ['6 h', 17.74, 17.12, 18.44, 3],
];
const COLS = [160, 322, 412, 502];
const SCORE_Y = 374;
const depthY = (mm) => 106 + mm * 8.9;
const X_ = BODY.exam;
const EXAMS = Array.from({ length: X_.n }, (_, i) => `exam-${String(i).padStart(2, '0')}`);
const GLOVE = '#2f5ba6';
/* what happens at each step of the scroll: a visit, or the medication; seconds */
const VISITS = [0, -1, 1, 2, 3];
const VISIT = 2.9;
const depth = {
  body() {
    let b = '';
    [4, 8, 12, 16, 20].forEach((mm) => {
      b += `<path d="M96 ${f1(depthY(mm))}H556" stroke="${GRID}" stroke-width="1.300"/>${t(86, f1(depthY(mm) + 6), mm === 20 ? '20 mm' : mm, { a: 'end' })}`;
    });
    SPAS.forEach(([name, v, lo, hi], i) => {
      const x = COLS[i];
      const c = i ? BLUE : INK;
      b += `${t(x, 84, name, { c: INK, w: 600 })}
        <g clip-path="url(#dc)"><path data-k="tip${i}" d="M${x - 6.5} -260V-6.500A6.500 6.500 0 0 0 ${x + 6.5} -6.500V-260Z" fill="${c}" fill-opacity="${i ? 0.85 : 0.8}"/></g>
        <g data-k="hit${i}"><path d="M${x - 15} ${f1(depthY(v) + 7)}L${x - 21} ${f1(depthY(v) + 13)}M${x} ${f1(depthY(v) + 9)}V${f1(depthY(v) + 18)}M${x + 15} ${f1(depthY(v) + 7)}L${x + 21} ${f1(depthY(v) + 13)}" stroke="${RED}" stroke-width="2.600" stroke-linecap="round"/>
          <path d="M${x + 19} ${f1(depthY(lo) - 1)}h8M${x + 19} ${f1(depthY(hi) - 1)}h8M${x + 23} ${f1(depthY(lo) - 1)}V${f1(depthY(hi) - 1)}" stroke="${c}" stroke-width="1.400"/>
          ${t(x - 13, f1(depthY(v) - 6), v.toFixed(1), { a: 'end', c, w: 700, size: 19, halo: i ? 0 : 1 })}</g>
        ${i ? `<path data-k="same${i}" pathLength="1" d="M${COLS[i - 1] + 20} ${SCORE_Y}H${x - 20}" stroke="${INK}" stroke-width="3"/>` : ''}
        <g data-k="score${i}"><circle cx="${x}" cy="${SCORE_Y}" r="19" fill="#fff" stroke="${INK}" stroke-width="2.400"/><clipPath id="sc${i}"><circle cx="${x}" cy="${SCORE_Y}" r="16"/></clipPath><g clip-path="url(#sc${i})"><g data-k="reel${i}">${[3, 2, 1, 0, 4, 3, 2, 1, 0, 4, 3].map((n, j) => t(x, SCORE_Y + 7 - j * 34, n, { c: INK, w: 700, size: 21, fixed: true })).join('')}</g></g></g>`;
    });
    return `<defs><clipPath id="dc"><rect x="90" y="92" width="470" height="220"/></clipPath></defs>
      ${t(0, 20, 'Depth where the reflex starts', { a: 'start', c: INK, w: 700, size: 20 })}${t(0, 46, 'How far the tip must press in before the muscle reacts', { a: 'start', size: 16 })}
      <rect data-k="after" x="262" y="60" width="298" height="252" rx="14" fill="#eaf1fb"/>
      ${t(86, 112, 'Skin', { a: 'end' })}<path d="M96 106H556" stroke="${INK}" stroke-width="2.200"/>${b}
      <g data-k="pill"><g transform="rotate(-32)"><path d="M0 -13H-18A13 13 0 0 0 -18 13H0Z" fill="#3f7ad0" stroke="#12397a" stroke-width="2"/><path d="M0 -13H18A13 13 0 0 1 18 13H0Z" fill="#fff" stroke="#12397a" stroke-width="2"/></g></g>
      <g data-k="dose">${t(230, 206, 'Medication', { size: 16, c: BLUE, w: 700, halo: true })}${t(230, 225, '4 mg', { size: 15, c: BLUE, w: 600, halo: true })}</g>
      ${t(560, 334, 'About 4 mm deeper: a calmer muscle', { a: 'end', size: 16, c: BLUE, w: 700, k: 'gain' })}
      ${t(0, SCORE_Y - 4, 'Clinical score,', { a: 'start', size: 15, c: INK, w: 600 })}${t(0, SCORE_Y + 16, 'judged by hand', { a: 'start', size: 15, c: INK, w: 600 })}${t(COLS[3] + 19, SCORE_Y + 46, 'No change, every time', { a: 'end', size: 16, c: INK, w: 700, k: 'flat' })}
      <g transform="translate(-6 392) scale(0.88)">${EXAMS.map((n, i) => pic(n, 0, 0, X_.size[0], X_.size[1], `data-k="x${i}"${i ? ' visibility="hidden"' : ''}`)).join('')}
        <path data-k="arc" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>
        <g data-k="catch"><path data-k="hot" fill="none" stroke="${RED}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.4"/><path data-k="mark" stroke="${RED}" stroke-width="4" stroke-linecap="round"/><text data-k="word" font-size="${f1(19 * TYPE)}" font-weight="700" fill="${RED}" paint-order="stroke" stroke="#fff" stroke-width="5">catch</text></g></g>
      <text x="336" y="470" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}"><tspan font-weight="700" fill="${GLOVE}">The therapist</tspan> holds the</text>
      ${t(336, 491, 'elbow and snaps the arm', { a: 'start', size: 15.5 })}<text x="336" y="512" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}">straight until it <tspan data-k="say" font-weight="700" fill="${RED}">catches</tspan>,</text>${t(336, 533, 'then gives a score: 0 to 4', { a: 'start', size: 15.5 })}`;
  },
  init(svg) {
    const k = parts(svg);
    const [ex, ey] = X_.E;
    const [from, to] = X_.span;
    const STOP = 82; // the elbow angle at which it catches
    let shown = 0;
    /** el: how far the elbow is bent, in degrees */
    const place = (el, caught) => {
      const x = clamp((from - el) / (from - to)) * (X_.n - 1);
      const i = Math.round(x);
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
      k.arc.setAttribute('d', a - start > 0.05 ? `M${p(178, start)}A178 178 0 0 1 ${p(178, a)}` : '');
      k.mark.setAttribute('d', `M${p(166, stop)}L${p(190, stop)}`);
      const [wx, wy] = p(196, stop - 0.13).split(' ');
      set(k.word, { x: wx, y: wy });
      const b = X_.belly[i];
      k.hot.setAttribute('d', `M${b.slice(4, 14).reduce((s, v, n) => s + (n && n % 2 === 0 ? 'L' : ' ') + v, '')}`);
      show(k.catch, caught);
      k.say.style.opacity = lerp(0.35, 1, caught);
    };
    let step = -1;
    /** the state after n visits, with visit v at s seconds */
    function render(s) {
      const v = step < 0 ? -9 : VISITS[step];
      const drop = v === -1 ? lin(s, 0.1, 1) : step > 1 ? 1 : 0;
      const y = drop < 0.7 ? lerp(-40, 158, (drop / 0.7) ** 2) : 158 - Math.sin(((drop - 0.7) / 0.3) * Math.PI) * 16;
      k.pill.setAttribute('transform', `translate(230 ${f1(y)}) scale(${lerp(1.5, 1.2, drop).toFixed(2)})`);
      show(k.pill, drop > 0 ? 1 : 0);
      const eased = v === -1 ? seg(s, 0.8, 1.3) : step > 1 ? 1 : 0;
      show(k.dose, eased);
      show(k.after, eased);
      SPAS.forEach(([, mm], i) => {
        const done = step >= 0 && i < (v === -1 ? 1 : v);
        const q = done ? 1 : i === v ? lin(s, 0.05, 0.85) : 0;
        k[`tip${i}`].setAttribute('transform', `translate(0 ${f1(lerp(94, depthY(mm), q))})`);
        show(k[`tip${i}`], q > 0 ? 1 : 0);
        show(k[`hit${i}`], q >= 1 ? 1 : 0);
        // the score spins like a counter, and stops at the same number
        const w = done ? 1 : i === v ? lin(s, 1.5, 2.45) : 0;
        k[`reel${i}`].setAttribute('transform', `translate(0 ${f1(340 * (1 - (1 - w) ** 3))})`);
        show(k[`score${i}`], done || (i === v && s > 1.35) ? 1 : 0.18);
        if (i) draw(k[`same${i}`], done ? 1 : i === v ? seg(s, 2.3, 2.8) : 0);
      });
      show(k.gain, step > 2 || (v === 1 && s > 1) ? 1 : 0);
      show(k.flat, step > 2 || (v === 1 && s > 2.5) ? 1 : 0);
      // the therapist's test at this visit
      let el = from;
      let caught = 0;
      if (v >= 0) {
        if (s <= 0.85) el = from;
        else if (s <= 1.15) el = lerp(from, STOP, ((s - 0.85) / 0.3) ** 1.6);
        else if (s <= 1.9) el = STOP + 4 * Math.exp(-(s - 1.15) * 6) * Math.sin((s - 1.15) * 34);
        else el = lerp(STOP, from, seg(s, 2.1, VISIT));
        caught = s > 1.15 && s < 2.15 ? 1 : 0;
        if (still) [el, caught] = [STOP, 1];
      }
      place(el, caught);
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clip = player(render);
    render(0);
    return {
      scroll(p) {
        const next = p <= 0.004 ? -1 : Math.min(VISITS.length - 1, Math.floor(p * VISITS.length * 0.9999));
        if (next === step) return;
        step = next;
        if (step < 0) clip.end(0);
        else clip.play(VISITS[step] < 0 ? 1.4 : VISIT);
      },
    };
  },
};

/* ══ Measure 3. Force direction — Bae 2026 (JNER), Fig. 4 ════════════════ */
const ERR = [8.8, 7.6, 17.8, 24.5, 46.6, 21.8, 24.3, 11.8];
const [CX, CY, CR] = [203, 362, 110]; // around the hand
// Example pushes; their mean distance from the target equals the measured error
const TRIES = { 0: [-12, 10.5, -7, 8, -9, 6.3], 4: [-61, 52, -34, 58, -45, 40, -49, 33.8] };
const pol = (deg, r) => [CX + r * Math.cos(rad(deg)), CY - r * Math.sin(rad(deg))];
const fan = (d, e, r = CR) => {
  const [a, b] = [pol(d + e, r), pol(d - e, r)];
  return `M${CX} ${CY}L${f1(a[0])} ${f1(a[1])}A${r} ${r} 0 0 1 ${f1(b[0])} ${f1(b[1])}Z`;
};
const arrow = (d, r, c, w = 7) => {
  const s = pol(d, 46);
  const e = pol(d, r - 14);
  const tip = pol(d, r);
  const n = [Math.sin(rad(d)), Math.cos(rad(d))].map((v) => v * w * 1.35);
  const h = pol(d, r - w * 2.4);
  return `<path d="M${f1(s[0])} ${f1(s[1])}L${f1(e[0])} ${f1(e[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M${f1(tip[0])} ${f1(tip[1])}L${f1(h[0] + n[0])} ${f1(h[1] + n[1])}L${f1(h[0] - n[0])} ${f1(h[1] - n[1])}Z" fill="${c}"/>`;
};
const direction = {
  body() {
    const order = [4, 0, 1, 2, 3, 5, 6, 7];
    const fans = order.map((i) => `<path data-k="fan${i}" fill="${i === 4 ? RED : i ? SEC : BLUE}" fill-opacity="${i === 4 ? 0.3 : i ? 0.16 : 0.3}"/>`).join('');
    const goals = ERR.map((e, i) => {
      const [x, y] = pol(i * 45, CR);
      return `<g data-k="goal${i}"><path d="M${f1(pol(i * 45, 48)[0])} ${f1(pol(i * 45, 48)[1])}L${f1(x)} ${f1(y)}" stroke="${INK}" stroke-width="1.600" stroke-dasharray="4 4"/><circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.500" fill="${INK}"/></g>`;
    }).join('');
    const vals = ERR.map((e, i) => {
      if (i === 0 || i === 4) return '';
      const [x, y] = pol(i * 45, CR + 20);
      return t(f1(x), f1(y + (i === 6 ? 2 : 6)), `${e.toFixed(0)}°`, { k: `val${i}`, halo: true, w: 600, size: 16 });
    }).join('');
    const near = (x, y, s, o) => t(x, y, s, { c: INK, halo: true, w: 600, size: 16, ...o });
    return `${pic('seated', 0, 0, 560, 455)}<circle cx="${CX}" cy="${CY}" r="${CR}" fill="#fff" fill-opacity="0.62" stroke="#b9c3d1" stroke-width="1.500"/>
      ${fans}${goals}<g data-k="tries0" opacity="0.5"/><g data-k="tries4" opacity="0.5"/>${pic('seated-hand', 164, 309, 73, 93)}<g data-k="now"/>${vals}
      ${near(CX - CR - 11, CY + 6, 'Outward', { a: 'end', k: 'lo' })}${near(CX + CR + 11, CY + 6, 'Inward', { a: 'start' })}
      ${near(CX, CY - CR - 36, 'Up', { w: 500 })}${near(CX, CY + CR + 46, 'Down', { w: 500 })}
      ${t(0, 24, '', { a: 'start', size: 19, w: 600, c: INK, k: 'ask', halo: true })}${t(0, 70, '', { a: 'start', size: 44, w: 700, k: 'got', halo: true })}
      ${t(556, 486, '', { a: 'end', size: 19, w: 700, c: RED, k: 'end1', halo: true })}${t(556, 508, '', { a: 'end', size: 16, k: 'end2', halo: true })}`;
  },
  init(svg) {
    const k = parts(svg);
    const seen = {};
    const tries = (i, n) => {
      if (seen[i] === n) return;
      seen[i] = n;
      k[`tries${i}`].innerHTML = TRIES[i].slice(0, n).map((e) => arrow(i * 45 + e, CR - 6, i ? RED : BLUE, 3.500)).join('');
    };
    return {
      scroll(p) {
        const inn = lin(p, 0.02, 0.28);
        const out = lin(p, 0.32, 0.72);
        const rest = [1, 2, 3, 5, 6, 7];
        ERR.forEach((e, i) => {
          const o = rest.indexOf(i);
          const q = i === 0 ? inn : i === 4 ? out : lin(p, 0.74 + o * 0.022, 0.84 + o * 0.022);
          const open = i === 0 || i === 4 ? seg(q, 0.55, 0.95) : seg(q, 0.3, 1);
          show(k[`goal${i}`], q > 0 ? 1 : 0);
          k[`fan${i}`].setAttribute('d', open > 0.005 ? fan(i * 45, e * open) : '');
          if (o >= 0) show(k[`val${i}`], open > 0.6 ? 1 : 0);
        });
        // The pushes come one after another; each leaves a trace
        const live = p < 0.3 ? 0 : p < 0.73 ? 4 : -1;
        const step = (i, q) => Math.min(TRIES[i].length, Math.floor(lin(q, 0.1, 0.86) * TRIES[i].length + 0.0001));
        tries(0, step(0, inn));
        tries(4, step(4, out));
        if (live >= 0) {
          const q = live ? out : inn;
          const all = TRIES[live];
          const x = lin(q, 0.1, 0.86) * all.length;
          const i = Math.min(all.length - 1, Math.floor(x));
          const u = clamp(x - i);
          k.now.innerHTML = q > 0.1 && x < all.length ? arrow(live * 45 + all[i], lerp(62, CR - 2, Math.sin((Math.PI / 2) * clamp(u * 1.600))), live ? RED : BLUE) : '';
        } else k.now.innerHTML = '';
        const calm = 0.5 - 0.32 * seg(p, 0.74, 0.86);
        [k.tries0, k.tries4].forEach((g) => g.setAttribute('opacity', calm.toFixed(2)));
        k.fan4.setAttribute('fill-opacity', (0.3 + 0.16 * seg(p, 0.74, 0.9)).toFixed(2));
        const q = live === 4 || p >= 0.73 ? out : inn;
        const i = p < 0.3 ? 0 : 4;
        k.ask.textContent = p >= 0.73 ? 'Off target when pushing outward' : i ? 'Asked to push outward' : 'Asked to push inward';
        const n = ERR[i] * seg(q, 0.12, 0.95);
        k.got.textContent = n > 0.5 ? `${n.toFixed(0)}° off` : '';
        k.got.setAttribute('fill', i ? RED : BLUE);
        k.got.setAttribute('font-size', i ? f1(lerp(44, 62, seg(out, 0.2, 0.95))) : 44);
        k.got.setAttribute('y', i ? f1(lerp(70, 84, seg(out, 0.2, 0.95))) : 70);
        const end = p > 0.9;
        k.end1.textContent = end ? 'Outward is the hardest' : '';
        k.end2.textContent = end ? 'Five times farther off than inward' : '';
        set(k.lo, { fill: p >= 0.32 ? RED : INK, 'font-weight': p >= 0.32 ? 700 : 600 });
      },
    };
  },
};

/* ══ Build 3. VR rhythm game and the brain — Bae & Park 2023 ═════════════
   Fig. 1: headset with an fNIRS cap, a buzzer under a band on each wrist. Hand
   shapes come down two lanes on the beat; a ring marks where the player's hand
   waits. A matching gesture in time takes the target's colour: it bursts, it
   sounds and the wrist buzzes. Any other gesture does nothing.
   Fig. 4a: where the brain was activated, group mean of the healthy group. */
const GEST = ['open hand', 'wrap', 'pinch'];
const BEATS = 96; // per minute
const BEAT_S = 60 / BEATS;
const FLIGHT = BEAT_S * 4; // a target is under way for four beats
/* the song: hand (0 left, 1 right), target, does the player match it; one every second beat */
const SONG = [
  [1, 0, true],
  [0, 1, true],
  [1, 2, true],
  [0, 0, true],
  [1, 1, false],
  [0, 2, true],
  [1, 0, true],
  [0, 1, true],
];
const EVERY = BEAT_S * 2;
const LOOP_S = SONG.length * EVERY;
const YELLOW = '#ffd84d';
const CUBES = Array.from({ length: 16 }, (_, i) => [((i * 137.5) % 360) - 90, 26 + ((i * 29) % 46), 7 + ((i * 7) % 8)]);
const ROOM = [228, 6, 328, 286];
const MIDX = ROOM[0] + ROOM[2] / 2;
const RINGS = [
  [MIDX - 84, 212],
  [MIDX + 84, 212],
];
const FAR = [
  [MIDX - 24, 42],
  [MIDX + 24, 42],
];
/* hands.webp: 4 x 4 pictures of a right hand, 150 x 170 each */
const CELL = [150, 170];
const POSE = { idle: 0, 0: [1, 2, 3, 4], 1: [5, 6, 7, 8], 2: [9, 10, 11, 12], done: [13, 14, 15] };
const sprite = (k) => `<svg data-k="${k}" x="-75" y="-85" width="150" height="170" viewBox="0 0 150 170" overflow="hidden">${pic('hands', 0, 0, CELL[0] * 4, CELL[1] * 4, `data-k="${k}-i"`)}</svg>`;
const turnTo = (el, n) => {
  if (el.dataset.n === String(n)) return;
  el.dataset.n = n;
  set(el, { x: -CELL[0] * (n % 4), y: -CELL[1] * Math.floor(n / 4) });
};
/* the player's own hands: one strip each — waiting, then open, wrap and pinch, half and full */
const P_ = BODY.play;
const mine = (n) => {
  const [x0, y0, x1, y1] = P_[n];
  return `<svg data-k="my${n}" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" viewBox="0 0 ${x1 - x0} ${y1 - y0}" overflow="hidden">${pic(`play-${n}`, 0, 0, (x1 - x0) * 7, y1 - y0, `data-k="my${n}-i"`)}</svg>`;
};
const activity = (name, w, h, k) => `<image data-k="${k}" href="assets/figures/map-${name}.webp" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/>`;
const NOTE = 'M0 0V-19L13 -22.500V-4M0 0A4.600 3.700 -20 1 1 -1 -2.500M13 -3.500A4.600 3.700 -20 1 1 12 -6';
/* what the player gets back */
const BACK = [
  ['see', 'Sees it burst', 'M-15 -7Q-15 -10 -12 -10H12Q15 -10 15 -7V5Q15 8 12 8H5L1.500 3.500H-1.500L-5 8H-12Q-15 8 -15 5Z'],
  ['hear', 'Hears a note', NOTE],
  ['feel', 'Feels a buzz', 'M-5 -11H5Q8 -11 8 -8V8Q8 11 5 11H-5Q-8 11 -8 8V-8Q-8 -11 -5 -11ZM-13 -6Q-15.500 0 -13 6M13 -6Q15.500 0 13 6'],
];
const gestures = {
  body() {
    const [rx, ry, rw, rh] = ROOM;
    const X = (u) => f1(MIDX + u * rw); // across the room, -0.5 … 0.5
    const lane = (i) => {
      const [[a, b], [c, d]] = [FAR[i], RINGS[i]];
      return `<path d="M${a - 7} ${b}L${c - 40} ${d + 46}H${c + 40}L${a + 7} ${b}Z" fill="url(#lg)"/><path d="M${a - 7} ${b}L${c - 40} ${d + 46}M${a + 7} ${b}L${c + 40} ${d + 46}" stroke="${YELLOW}" stroke-opacity="0.4" stroke-width="1.300" fill="none"/>`;
    };
    const [ex, ey] = P_.pts.eye;
    const K = 0.76; // the player's size
    const arcs = (n, k) => { const [x, y] = P_.pts[n]; return `<g data-k="${k}" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" transform="translate(${f1(x + 2)} ${f1(y - 20)})"><path d="M-10 -4q10 -8 20 0M-17 -12q17 -13 34 0M-24 -20q24 -18 48 0"/></g>`; };
    return `<defs><clipPath id="vw"><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="20"/></clipPath><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${YELLOW}" stop-opacity="0.02"/><stop offset="1" stop-color="${YELLOW}" stop-opacity="0.3"/></linearGradient></defs>
      <path d="M${f1(ex * K + 38)} ${f1(ey * K + 22)}L${rx + 4} 16V280L${f1(ex * K + 38)} ${f1(ey * K + 40)}Z" fill="${BLUE}" fill-opacity="0.08"/>
      <g transform="translate(-10 22) scale(${K})">${pic('play', 0, 0, P_.W, P_.H)}<g data-k="mvL">${mine('L')}</g><g data-k="mvR">${mine('R')}</g>${arcs('.R', 'buzz1')}${arcs('.L', 'buzz0')}
        <g data-k="ear" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" transform="translate(${f1(ex - 48)} ${f1(ey + 8)})"><path d="M-14 -9q-7 9 0 18M-23 -16q-12 16 0 32"/></g></g>
      <g clip-path="url(#vw)"><g data-k="room"><rect x="${rx - 12}" y="${ry - 12}" width="${rw + 24}" height="${rh + 24}" fill="#141b2a"/><path d="M${X(-0.2)} 22H${X(0.2)}V96H${X(-0.2)}Z" fill="#1c2538"/><path d="M${rx} 6L${X(-0.2)} 22M${rx + rw} 6L${X(0.2)} 22M${rx} 218L${X(-0.2)} 96M${rx + rw} 218L${X(0.2)} 96M${X(-0.2)} 22H${X(0.2)}V96H${X(-0.2)}Z" fill="none" stroke="#33405a" stroke-width="1.500"/>
        ${lane(0)}${lane(1)}<path data-k="bars" fill="none" stroke="${YELLOW}" stroke-width="2.200" stroke-linecap="round"/>
        ${RINGS.map(([x, y], i) => `<g transform="translate(${x} ${y})"><circle data-k="glow${i}" r="58" fill="#fff" opacity="0"/><circle data-k="ring${i}" r="52" fill="none" stroke="#fff3b8" stroke-width="3" stroke-dasharray="9 7"/><circle data-k="wave${i}" r="52" fill="none" stroke-width="4" opacity="0"/><g data-k="p${i}"><g transform="scale(${i ? 0.62 : -0.62} 0.62)">${sprite(`ph${i}`)}</g></g></g>`).join('')}
        ${[0, 1, 2].map((n) => `<g data-k="tg${n}"><g data-k="tf${n}">${sprite(`th${n}`)}</g></g><text data-k="tn${n}" text-anchor="middle" font-size="15" font-weight="700" fill="${YELLOW}" stroke="#141b2a" stroke-width="4" paint-order="stroke"></text>`).join('')}
        <g data-k="cubes">${CUBES.map(() => '<rect/>').join('')}</g>${[0, 1, 2].map((n) => `<g data-k="note${n}"><path d="${NOTE}" fill="${YELLOW}" stroke="${YELLOW}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round" fill-rule="nonzero"/></g>`).join('')}
        ${t(MIDX, 152, '', { size: 17, w: 700, c: '#fff', k: 'word', fixed: true })}</g></g>
      <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="20" fill="none" stroke="${INK}" stroke-width="3"/>
      ${t(556, 314, 'What the player sees in the headset', { a: 'end', size: 15 })}
      ${BACK.map(([k, s, d], i) => `<g data-k="b-${k}" transform="translate(${[22, 206, 384][i]} 350)"><circle r="22" fill="#fff" stroke="#c3cddb" stroke-width="2.200" data-k="bc-${k}"/><path d="${d}" transform="translate(${k === 'hear' ? '-5 10' : '0 0'}) scale(0.86)" fill="none" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>${t(32, 6, s, { a: 'start', size: 16, c: INK, w: 600 })}</g>`).join('')}
      <path d="M0 390H556" stroke="${GRID}" stroke-width="1.500"/>
      ${t(0, 422, TYPE > 1 ? 'Brain activity' : 'Brain activity while playing', { a: 'start', c: INK, w: 600 })}
      ${scale(556, 422, 112, 'cb2')}
      <g transform="translate(92 518) scale(0.9)">${brain(ART.brainL, '', activity('left', 200, 150, 'm0'))}</g><g transform="translate(278 518) scale(0.9)">${brain(ART.brainT, '', activity('top', 170, 200, 'm1'))}</g><g transform="translate(464 518) scale(0.9)">${brain(ART.brainR, '', activity('right', 200, 150, 'm2'))}</g>
      ${t(92, 628, 'Left')}${t(278, 628, 'Top')}${t(464, 628, 'Right')}
      ${t(278, 660, 'Movement, touch and attention areas work together', { c: '#a3341f', w: 600, k: 'tags' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const cubes = [...k.cubes.children];
    const strip = { R: P_.R[2] - P_.R[0], L: P_.L[2] - P_.L[0] };
    const place = (n, m) => k[`my${n}-i`].setAttribute('x', -strip[n] * m);
    let p = 0;
    let song = -1; // seconds since the song began
    /** What the player does with one hand at time s: the gesture on its way, and the one before */
    const events = (s) => {
      const list = [];
      const n = Math.floor(s / EVERY);
      for (let i = n - 1; i <= n + 3; i++) {
        const [side, want, match] = SONG[((i % SONG.length) + SONG.length) % SONG.length];
        list.push({ i, side, want, match, at: i * EVERY + FLIGHT });
      }
      return list;
    };
    function pose(s) {
      const list = events(s - FLIGHT + EVERY);
      // bars roll down the lanes on every beat
      let bars = '';
      for (let i = 0; i < 6; i++) {
        const u = (((s / BEAT_S) % 1) + i) / 5;
        if (u > 1.12) continue;
        const e = u ** 1.9;
        [0, 1].forEach((h) => {
          const [x, y, w] = [lerp(FAR[h][0], RINGS[h][0], e), lerp(FAR[h][1], RINGS[h][1], e), lerp(7, 36, e)];
          bars += `M${f1(x - w)} ${f1(y)}H${f1(x + w)}`;
        });
      }
      k.bars.setAttribute('d', bars);
      const beat = Math.exp(-((s / BEAT_S) % 1) * 5);
      [0, 1].forEach((h) => {
        k[`ring${h}`].setAttribute('stroke-width', f1(3 + 2.2 * beat));
        k[`ring${h}`].setAttribute('stroke-dashoffset', f1(-s * 14));
      });
      let hit = null;
      const hand = [null, null];
      let slot = 0;
      list.forEach((e) => {
        const since = s - e.at;
        if (since > -0.85 && since < 0.55) hand[e.side] = { ...e, since };
        if (since >= 0 && since < 0.9) hit = { ...e, since };
        // the target on its way
        const fly = lin(since, -FLIGHT, 0);
        const past = e.match ? 0 : clamp(since / 0.5);
        const seen = since > -FLIGHT && (e.match ? since < 0 : since < 0.5);
        if (!seen || slot > 2) return;
        const n = slot++;
        const u = fly ** 1.9 + past * 0.5;
        const [a, b] = [FAR[e.side], RINGS[e.side]];
        const [tx, ty, big] = [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(0.08, 0.6, u)];
        k[`tg${n}`].setAttribute('transform', `translate(${f1(tx)} ${f1(ty)}) scale(${big.toFixed(3)})`);
        k[`tf${n}`].setAttribute('transform', `scale(${e.side ? 1 : -1} 1)`);
        turnTo(k[`th${n}-i`], POSE.done[e.want]);
        k[`tn${n}`].textContent = GEST[e.want];
        set(k[`tn${n}`], { x: f1(tx), y: f1(ty - 82 * big - 5) });
        show(k[`tn${n}`], fly > 0.42 && fly < 0.9 ? 1 : 0);
        show(k[`tg${n}`], (fly < 0.08 ? fly / 0.08 : 1) * (1 - past));
      });
      for (; slot < 3; slot++) [k[`tg${slot}`], k[`tn${slot}`]].forEach((n) => show(n, 0));
      // the hands, in the game and in the room
      const shaken = hit?.match ? Math.exp(-hit.since * 7) : 0;
      k.room.setAttribute('transform', `translate(${f1(5 * shaken * Math.sin(s * 74))} ${f1(4 * shaken * Math.sin(s * 91))})`);
      [0, 1].forEach((h) => {
        const e = hand[h];
        const close = e ? seg(e.since, -0.75, -0.3) * (1 - seg(e.since, 0.3, 0.55)) : 0;
        const does = e ? (e.match ? e.want : (e.want + 1) % 3) : 0; // a wrong gesture when it does not match
        const m = Math.round(close * 4);
        const own = e?.match && e.since >= -0.03 && close > 0.9;
        turnTo(k[`ph${h}-i`], own ? POSE.done[does] : m ? POSE[does][m - 1] : POSE.idle);
        const buzz = own ? Math.exp(-Math.max(0, e.since) * 5) : 0;
        k[`p${h}`].setAttribute('transform', `translate(${f1(3.4 * buzz * Math.sin(s * 120))} ${f1(-7 * buzz)}) scale(${(1 + 0.12 * buzz).toFixed(3)})`);
        const n = h ? 'R' : 'L';
        place(n, close > 0.75 ? 2 + does * 2 : close > 0.25 ? 1 + does * 2 : 0);
        k[`mv${n}`].setAttribute('transform', `translate(${f1(2.6 * buzz * Math.sin(s * 120))} ${f1(1.8 * buzz * Math.sin(s * 97))})`);
        show(k[`buzz${h}`], buzz > 0.12 ? 1 : 0);
        const flash = e?.match && e.since >= 0 ? Math.exp(-e.since * 6) : 0;
        k[`glow${h}`].setAttribute('opacity', (0.5 * flash).toFixed(2));
        k[`glow${h}`].setAttribute('fill', VIVID[e?.want || 0][0]);
        const wave = e?.match && e.since >= 0 ? lin(e.since, 0, 0.5) : 0;
        set(k[`wave${h}`], { r: f1(52 + 46 * wave), stroke: VIVID[e?.want || 0][0], opacity: (wave > 0 ? 1 - wave : 0).toFixed(2) });
      });
      // what comes back: burst, note, buzz — or nothing
      const [good, late] = [hit?.match, hit?.since || 0];
      const g = 1 - (1 - clamp(late / 0.7)) ** 2;
      const [x, y] = hit ? RINGS[hit.side] : [0, 0];
      cubes.forEach((r, n) => {
        if (!good) return void (r.style.opacity = 0);
        const [a, far, size] = CUBES[n];
        const [cx, cy] = [x + Math.cos(rad(a)) * far * (0.3 + 1.15 * g), y - 20 + Math.sin(rad(a)) * far * (0.3 + 1.15 * g)];
        set(r, { x: f1(cx - size / 2), y: f1(cy - size / 2), width: size, height: size, fill: n % 3 ? VIVID[hit.want][0] : '#fff', transform: `rotate(${f1(a + g * 120)} ${f1(cx)} ${f1(cy)})` });
        r.style.opacity = 1 - g ** 2;
      });
      [0, 1, 2].forEach((n) => {
        const u = good ? lin(late, n * 0.09, 0.7 + n * 0.09) : 0;
        show(k[`note${n}`], u > 0 && u < 1 ? 1 - u ** 3 : 0);
        k[`note${n}`].setAttribute('transform', `translate(${f1(x + (n - 1) * 34 + 8 * Math.sin(u * 7 + n))} ${f1(y - 52 - u * 62)}) scale(${(0.7 + 0.35 * u).toFixed(2)}) rotate(${f1(10 * Math.sin(u * 8 + n))})`);
      });
      show(k.ear, good && late < 0.45 ? 1 : 0);
      k.word.textContent = hit && late < 0.75 ? (good ? 'Match!' : 'Miss') : '';
      k.word.setAttribute('fill', good ? '#fff' : '#8f9cb4');
      BACK.forEach(([n]) => {
        const v = good ? 1 - seg(late, 0.45, 0.9) : 0;
        set(k[`bc-${n}`], { fill: v > 0.02 ? mixer('#ffffff', '#ffe489')(v) : '#fff', stroke: v > 0.3 ? '#d9a400' : '#c3cddb' });
        k[`b-${n}`].style.opacity = hit && !good && late < 0.75 ? 0.35 : 1;
      });
      return hit;
    }
    /* sound: only when the reader asks for it */
    let audio = null;
    let last = -1;
    const TUNE = [523.25, 587.33, 659.25, 783.99, 0, 880, 783.99, 659.25];
    const pluck = (hz, v, long, type = 'triangle') => {
      const [o, gain, at] = [audio.createOscillator(), audio.createGain(), audio.currentTime];
      o.type = type;
      o.frequency.value = hz;
      gain.gain.setValueAtTime(v, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
      o.connect(gain).connect(audio.destination);
      o.start(at);
      o.stop(at + long);
    };
    const listen = (was, s) => {
      if (Math.floor(was / BEAT_S) !== Math.floor(s / BEAT_S)) pluck(Math.floor(s / BEAT_S) % 2 ? 196 : 147, 0.05, 0.09, 'square');
      const n = Math.floor((s - FLIGHT) / EVERY);
      if (n === last || n < 0) return;
      last = n;
      const i = n % SONG.length;
      if (SONG[i][2]) [1, 1.5, 2].forEach((m, j) => pluck(TUNE[i] * m, 0.16 / (j + 1), 0.7));
    };
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    pose(FLIGHT + 0.14);
    return {
      scroll(v) {
        p = v;
        ['m0', 'm1', 'm2'].forEach((n) => show(k[n], clamp(0.05 + 0.95 * seg(p, 0.12, 0.72)).toFixed(3)));
        show(k.tags, seg(p, 0.74, 0.86));
      },
      live(time, dt) {
        if (calm) return;
        const was = song < 0 ? FLIGHT - 0.4 : song;
        song = was + Math.min(dt, 0.1);
        if (audio) listen(was, song);
        if (song > LOOP_S * 40) song -= LOOP_S * 40;
        pose(song);
      },
      /** the button under the figure */
      sound(on) {
        if (on && !audio) audio = new (window.AudioContext || window.webkitAudioContext)();
        else if (!on && audio) {
          audio.close();
          audio = null;
        }
      },
    };
  },
};

/* ══ Test 1. Acute intermittent hypoxia ══════════════════════════════════
   The protocol of the pilot study: 15 short bouts of air with 9 % oxygen,
   room air in between, breathed through a mask. Then how it may work, and
   what is measured, and when. No results are shown. */
const BOUTS = 15;
const SEG = 48; // length of one stretch of air in the hose
const HOSE = [214, 100, 346, 30]; // x, y, width, height
const NEURON = [
  ['M356 296C338 284 324 272 304 266M318 270C312 278 302 280 294 280', 8],
  ['M356 296C334 296 318 297 298 294M320 296C312 304 302 306 294 308', 8],
  ['M356 296C338 310 326 322 306 328', 7],
  ['M356 296C352 278 348 264 354 250M351 266C344 260 340 254 338 248', 7],
  ['M356 296C354 314 350 326 356 342M353 326C346 332 342 338 340 344', 7],
];
const WHEN = [
  [70, 'Before', ''],
  [350, '30 min', 'after'],
  [500, '90 min', 'after'],
];
const aih = {
  body() {
    const [hx, hy, hw, hh] = HOSE;
    const air = Array.from({ length: BOUTS * 2 + 9 }, (_, i) => {
      const low = i % 2 === 1 && i < BOUTS * 2;
      return `<g><rect x="${hx + i * SEG}" y="${hy}" width="${SEG + 0.5}" height="${hh}" fill="${low ? '#efa8a2' : '#dbe8fa'}"/>${t(hx + (i + 0.5) * SEG, hy + 20, low ? '9%' : '21%', { size: 14, c: low ? '#8c2222' : '#3b5f97', w: 700, fixed: true })}</g>`;
    }).join('');
    const nerve = (w, c) => NEURON.map(([d, k]) => `<path d="${d}" stroke-width="${k + w}" stroke="${c}"/>`).join('');
    const gauge = (c) => `<path d="M-13 7A15 15 0 0 1 13 7" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M0 7L7 -5" stroke="${c}" stroke-width="3" stroke-linecap="round"/><circle cy="7" r="2.500" fill="${c}"/>`;
    const tapMark = (c) => `<path d="M-14 6H-5L-1 -9L4 11L7 2H14" fill="none" stroke="${c}" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"/>`;
    const badge = (x, k, c, icon) => `<g data-k="${k}" transform="translate(${x} 470)"><circle r="21" fill="#fff" stroke="${c}" stroke-width="2.500"/>${icon(c)}</g>`;
    return `<defs><clipPath id="hc"><rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="6"/></clipPath></defs>
      <g transform="translate(-28 -8)">${pic('aih', 0, 0, 250, 400)}<path data-k="glow" d="${BODY.aih.cns}" fill="${BLUE}" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round"/></g>
      <g fill="none" stroke="#5b6b84" stroke-width="4" stroke-linecap="round"><path d="M154 92C118 82 74 80 34 92"/><path d="M146 138C116 134 78 126 44 122"/></g>
      <path d="M160 82C172 80 182 88 190 98C198 104 202 112 201 122C200 136 186 146 160 151C150 150 144 142 145 132C147 116 150 96 160 82Z" fill="#dff1ed" fill-opacity="0.94" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M163 92C158 106 154 122 154 138" fill="none" stroke="#8fbfb5" stroke-width="2" stroke-linecap="round"/><circle cx="176" cy="130" r="6.500" fill="#fff" stroke="${INK}" stroke-width="1.800"/>
      <g clip-path="url(#hc)"><rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" fill="#fff"/><g data-k="air">${air}</g></g>
      <rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="6" fill="none" stroke="${INK}" stroke-width="2"/><rect x="196" y="103" width="20" height="24" rx="4" fill="#414b5c" stroke="${INK}" stroke-width="1.500"/>
      ${t(556, 34, '', { a: 'end', size: 27, w: 700, k: 'now' })}${t(556, 62, '', { a: 'end', size: 16, k: 'kind' })}<path d="M205 74V95" stroke="#8a93a3" stroke-width="1.500"/>${t(214, 84, 'Breathing in', { a: 'start', size: 15 })}
      ${Array.from({ length: BOUTS }, (_, i) => `<circle data-k="b${i}" cx="${f1(222 + i * 23.2)}" cy="156" r="6.500" stroke="#c98a86" stroke-width="1.800"/>`).join('')}
      ${t(214, 186, '15 short bouts, about 30 minutes', { a: 'start', size: 16, c: INK, w: 600 })}
      <path d="M214 296H288" stroke="${TONE.nerve}" stroke-width="3" stroke-linecap="round"/><path d="M376 296H498" stroke="${TONE.nerve}" stroke-width="3" stroke-linecap="round"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">${nerve(0, TONE.cordL)}</g><circle cx="356" cy="296" r="20" fill="${TONE.cordL}"/><g data-k="cell" fill="none" stroke-linecap="round">${nerve(-3.6, 'currentColor')}<circle cx="356" cy="296" r="18" fill="currentColor"/></g>
      <circle cx="356" cy="296" r="6" fill="#fff" fill-opacity="0.75" stroke="${TONE.cordL}" stroke-width="1.300"/><circle data-k="halo" cx="356" cy="296" r="44" fill="${BLUE}"/>
      <g transform="translate(524 296)"><g data-k="mus"><path d="M-28 0C-18 -15 14 -17 32 -2C34 0 34 2 32 3C14 17 -18 15 -28 0Z" fill="${TONE.bi}" stroke="${TONE.biL}" stroke-width="1.800"/><path d="M-18 -4C-4 -9 12 -9 24 -3M-18 4C-4 9 12 9 24 4M-20 0H26" fill="none" stroke="${TONE.biL}" stroke-width="1" stroke-opacity="0.6"/></g></g>
      ${[0, 1, 2].map((i) => `<circle data-k="in${i}" cy="296" r="5" fill="${BLUE}" stroke="#fff" stroke-width="1.500"/><circle data-k="out${i}" cy="296" r="5" fill="${BLUE}" stroke="#fff" stroke-width="1.500"/>`).join('')}
      ${t(214, 218, 'How it may work', { a: 'start', size: 15 })}${t(214, 241, '', { a: 'start', size: 18, w: 700, c: INK, k: 'say' })}${t(214, 285, 'From', { a: 'start', size: 14 })}${t(214, 318, 'the brain', { a: 'start', size: 14 })}${t(356, 368, 'Motor neuron', { size: 15 })}${t(524, 334, 'Muscle', { size: 15 })}
      <path d="M0 390H556" stroke="${GRID}" stroke-width="1.500"/>
      ${t(0, 420, 'Measured before and after', { a: 'start', c: INK, w: 700, size: 18 })}
      <path d="M36 518H530" stroke="${GRID}" stroke-width="3" stroke-linecap="round"/>
      <g>${Array.from({ length: BOUTS }, (_, i) => `<rect x="${f1(150 + i * 8)}" y="502" width="4.600" height="32" rx="1.500" fill="#e58b84"/>`).join('')}</g>${t(209, 558, 'Low oxygen', { size: 15 })}
      ${WHEN.map(([x, a, b], i) => `<circle data-k="p${i}" cx="${x}" cy="518" r="7" stroke="${INK}" stroke-width="2.500"/>${badge(x - 24, `s${i}`, BLUE, gauge)}${badge(x + 24, `r${i}`, RED, tapMark)}${t(x, 554, a, { c: INK, w: 600, size: 16 })}${b ? t(x, 574, b, { size: 15 }) : ''}`).join('')}
      <g transform="translate(14 606) scale(0.85)">${gauge(BLUE)}</g>${t(36, 612, 'Elbow strength: does it grow?', { a: 'start', size: 16, c: BLUE, w: 600 })}<g transform="translate(14 634) scale(0.85)">${tapMark(RED)}</g>${t(36, 639, 'Stretch reflex: does it change?', { a: 'start', size: 16, c: RED, w: 600 })}`;
  },
  init(svg) {
    const k = parts(svg);
    const tint = mixer(TONE.cord, '#8db4ee');
    let p = 0;
    let clock = 1.1;
    const pose = () => {
      const b = lin(p, 0.04, 0.6) * BOUTS; // bouts breathed so far
      k.air.setAttribute('transform', `translate(${f1(-b * 2 * SEG)} 0)`);
      const low = b % 1 >= 0.5 && b % 1 < 0.96; // what reaches the mask
      k.now.textContent = low ? '9% oxygen' : '21% oxygen';
      k.now.setAttribute('fill', low ? RED : INK);
      k.kind.textContent = low ? 'low-oxygen air' : 'room air';
      for (let i = 0; i < BOUTS; i++) k[`b${i}`].setAttribute('fill', b >= i + 0.98 ? '#e58b84' : '#fff');
      // how it may work: the same signals from the brain, more of them passed on
      const wake = b / BOUTS;
      k.glow.style.opacity = f1(0.55 * wake);
      k.cell.setAttribute('color', tint(wake));
      show(k.halo, (0.16 * wake).toFixed(3));
      const passed = 1 + Math.round(wake * 2);
      let twitch = 0;
      for (let i = 0; i < 3; i++) {
        const u = (((clock / 2.4 + i / 3) % 1) + 1) % 1;
        const inn = lin(u, 0, 0.34);
        const out = lin(u, 0.4, 0.86);
        const on = [0, 2, 1][i] < passed; // the first always gets through
        k[`in${i}`].setAttribute('cx', f1(lerp(216, 336, inn)));
        show(k[`in${i}`], inn > 0 && inn < 1 ? 1 : 0);
        k[`out${i}`].setAttribute('cx', f1(lerp(376, 496, out)));
        show(k[`out${i}`], on && out > 0 && out < 1 ? 1 : 0);
        if (on) twitch = Math.max(twitch, Math.sin(Math.PI * lin(u, 0.84, 0.99)));
      }
      k.mus.setAttribute('transform', `scale(${(1 - 0.1 * twitch).toFixed(3)} ${(1 + 0.26 * twitch).toFixed(3)})`);
      k.say.textContent = wake < 0.3 ? 'Few signals get through' : wake < 1 ? 'The spinal cord may wake up' : 'More may get through afterwards';
      WHEN.forEach((_, i) => {
        const v = i ? seg(p, 0.62 + i * 0.12, 0.7 + i * 0.12) : 1;
        [`s${i}`, `r${i}`].forEach((n) => show(k[n], 0.22 + 0.78 * v));
        k[`p${i}`].setAttribute('fill', v > 0.5 ? INK : '#fff');
      });
    };
    return {
      scroll(v) {
        p = v;
        pose();
      },
      live(time, dt) {
        clock += dt;
        pose();
      },
    };
  },
};

/* ══ Journey: a small walker crosses the map ═════════════════════════════
   On foot within a country, by plane over the sea. */
const STOPS = [
  ['Shiga', 'Ritsumeikan University', '2011'],
  ['Osaka', 'Osaka University', '2013'],
  ['Daegu', 'DGIST', '2015'],
  ['Daejeon', 'KAIST', '2021'],
  ['Chicago', 'Northwestern University', '2023'],
];
const FLY = [false, true, false, true];
const MAPS = {
  wide: { asia: [1.12, 6, 34], us: [1, 606, 40], mid: [560, -46], size: [18, 15], box: [1080, 498], bag: [456, 26, (i) => [30, 204, 420, 634, 848][i]], fades: [[452, 0, 526, 0, 0], [646, 0, 712, 0, 1]], me: 1.1 },
  phone: { asia: [0.727, 0, 6], us: [0.6, 62, 246], mid: [20, 300], size: [14.5, 12.5], box: [342, 562], bag: [496, 23, (i) => 34 + i * 68.500], fades: null, me: 0.76 },
};
/* name offsets: x, y, side */
const NAMES = {
  wide: [[22, -24, 'start'], [-4, 32, 'middle'], [18, 12, 'start'], [16, -22, 'start'], [0, 34, 'middle']],
  phone: [[72, -60, 'end'], [-6, 28, 'middle'], [13, 8, 'start'], [12, -18, 'start'], [0, 30, 'middle']],
};
const LANDS = {
  wide: [['South Korea', 8, 356], ['Japan', 330, 356], ['United States', 686, 226]],
  phone: [['South Korea', 2, 214], ['Japan', 206, 214], ['United States', 122, 408]],
};
/* a landmark for every stop, feet at 0,0: where it stands, and how large */
const SIGHTS = {
  wide: [[474, 178, 1], [308, 290, 1], [102, 234, 0.95], [58, 180, 0.95], [846, 197, 1.05]],
  phone: [[318, 52, 0.8], [180, 181, 0.72], [61, 141, 0.72], [33, 98, 0.72], [200, 343, 0.8]],
};
const thin = `stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"`;
const LANDMARK = [
  // the gate standing in Lake Biwa
  `<path d="M-23 0q5.750 -3.500 11.500 0t11.500 0t11.500 0t11.500 0" fill="none" stroke="#6fa3e3" stroke-width="2.400" stroke-linecap="round"/><path d="M-13 -1L-10.500 -31H-6.500L-9 -1ZM13 -1L10.500 -31H6.500L9 -1Z" fill="#e0604c" ${thin}/><path d="M-15 -26.500H15V-22.500H-15Z" fill="#e0604c" ${thin}/><path d="M-22 -39Q0 -33.500 22 -39L20 -32.500Q0 -28.500 -20 -32.500Z" fill="#e0604c" ${thin}/>`,
  // Osaka Castle
  `<path d="M-19 0L-14.500 -9H14.500L19 0Z" fill="#c3ccd9" ${thin}/><path d="M-11 -9V-17H11V-9ZM-8 -21V-28H8V-21ZM-5 -32V-38H5V-32Z" fill="#fff" ${thin}/><path d="M-18 -15Q-11 -17.500 -9.500 -22H9.500Q11 -17.500 18 -15ZM-14 -26.500Q-8 -29 -6.500 -33H6.500Q8 -29 14 -26.500ZM-10 -36.500Q-4 -39 0 -45.500Q4 -39 10 -36.500Z" fill="#58a896" ${thin}/><circle cy="-46" r="1.800" fill="#e2b04a" stroke="${INK}"/><path d="M-5 -12.500h3M2 -12.500h3M-3.500 -24.500h7" stroke="${INK}" stroke-width="1.500"/>`,
  // the tower over Daegu
  `<path d="M-13 0V-6Q0 -10 13 -6V0Z" fill="#c3ccd9" ${thin}/><path d="M-4 -7.500L-2.400 -31H2.400L4 -7.500Z" fill="#fff" ${thin}/><path d="M-8.500 -36L-5 -30H5L8.500 -36Z" fill="${BLUE}" ${thin}/><path d="M-8.500 -36Q0 -41.500 8.500 -36Z" fill="#cfe0f8" ${thin}/><path d="M0 -39V-51" ${thin}/>`,
  // the Expo bridge in Daejeon: two arches that cross
  `<path d="M-27 0q6.750 -3.500 13.500 0t13.500 0t13.500 0t13.500 0" fill="none" stroke="#6fa3e3" stroke-width="2.400" stroke-linecap="round"/><path d="M-15 -8V-20M-8 -8V-26M0 -8V-22M8 -8V-26M15 -8V-20" stroke="#8a97aa" stroke-width="1.200"/><path d="M-25 -7C-17 -37 5 -37 13 -7" fill="none" stroke="${INK}" stroke-width="5.600"/><path d="M-25 -7C-17 -37 5 -37 13 -7" fill="none" stroke="#e0604c" stroke-width="3"/><path d="M-13 -7C-5 -37 17 -37 25 -7" fill="none" stroke="${INK}" stroke-width="5.600"/><path d="M-13 -7C-5 -37 17 -37 25 -7" fill="none" stroke="#3f7ad0" stroke-width="3"/><path d="M-29 -8.500H29V-4.500H-29Z" fill="#fff" ${thin}/>`,
  // Chicago from the lake
  `<path d="M-23 0V-15L-17.500 -21L-12 -15V0Z" fill="#a9bad2" ${thin}/><path d="M9 0L11.500 -30H18.500L21 0Z" fill="#7f94b4" ${thin}/><path d="M10 -11L20.500 -21M20.500 -11L10.500 -21M13 -30V-36M17 -30V-36" ${thin} fill="none"/><path d="M-10 0V-27H-6V-37H4V-20H8V0Z" fill="#33425e" ${thin}/><path d="M-3.500 -37V-47M1.500 -37V-47" ${thin}/><path d="M-6 -22h3M-6 -16h3M-6 -10h3M1 -28h0.500M1 -16h3M1 -10h3" stroke="#ffe08a" stroke-width="1.800" stroke-linecap="round"/><path d="M-27 1q6.750 -3.500 13.500 0t13.500 0t13.500 0t13.500 0" fill="none" stroke="#6fa3e3" stroke-width="2.400" stroke-linecap="round"/>`,
];
/* what each place added, picked up on arrival; icons about 26 across */
const PACK = [
  ['Robots', '', `<path d="M-11 12H1M-5 12V6L-9 -4L3 -10L9 -2" fill="none"/><path d="M5 1L9 -2L14 0M9 -2L12 -7" fill="none"/><circle cx="-9" cy="-4" r="2.600" fill="#fff"/><circle cx="3" cy="-10" r="2.600" fill="#fff"/>`],
  ['Muscle', 'signals', `<path d="M-14 0H-9L-7 -4L-5 5L-2.500 -12L0.500 12L3 -7L5 4L7 0H14" fill="none"/>`],
  ['Brain', 'imaging', null],
  ['Virtual', 'reality', `<path d="M-13 -6Q-13 -9 -10 -9H10Q13 -9 13 -6V6Q13 9 10 9H5L2 4.500H-2L-5 9H-10Q-13 9 -13 6Z" fill="none"/><path d="M-7 -2H7" fill="none"/>`],
  ['Stroke', 'rehabilitation', `<circle cy="-9" r="4" fill="none"/><path d="M-11 -11L-5 -2.500H5L11 -11M-5 -2.500V4M5 -2.500V4M-5 13L-3.500 4H3.500L5 13" fill="none"/>`],
];
/* The traveller, feet at 0,0, facing right: walks on land, flies a small plane over the sea,
   and wears the cap after the Ph.D. */
const HEAD = `<circle r="12" fill="#fff" stroke="${INK}" stroke-width="1.800"/><ellipse cx="1.500" cy="4" rx="2.400" ry="1.500" fill="#f2b1aa"/><ellipse cx="10" cy="4" rx="1.700" ry="1.500" fill="#f2b1aa"/><circle cx="3" cy="-0.500" r="1.700" fill="${INK}"/><circle cx="9" cy="-0.500" r="1.600" fill="${INK}"/><path d="M4.600 4.200q1.700 1.900 3.400 0" fill="none" stroke="${INK}" stroke-width="1.400" stroke-linecap="round"/>`;
const CAP = (n) => `<g data-k="cap${n}"><path d="M-7.500 -9.500V-14H7.500V-9.500C4 -7.600 -4 -7.600 -7.500 -9.500Z" fill="#22324f"/><path d="M-14 -14.500L0 -19.500L14 -14.500L0 -9.800Z" fill="#33425e" stroke="${INK}" stroke-width="1.400" stroke-linejoin="round"/><path d="M0 -14.600L-10.500 -12V-6.500" fill="none" stroke="#e2b04a" stroke-width="1.600" stroke-linecap="round"/><circle cx="-10.500" cy="-6" r="1.700" fill="#e2b04a"/></g>`;
const WALKER = `<g data-k="me"><g data-k="man"><ellipse cy="0.500" rx="11" ry="2.500" fill="${INK}" fill-opacity="0.13"/><g data-k="hop" stroke-linecap="round" stroke-linejoin="round">
      <path data-k="lg0" fill="none" stroke="#1b2a45" stroke-width="5.400"/><path data-k="arm0" fill="none" stroke="#174a96" stroke-width="4.400"/>
      <rect x="-15.500" y="-26" width="11" height="16.500" rx="4.500" fill="#e2b04a" stroke="${INK}" stroke-width="1.600"/><path d="M-15 -19H-6" stroke="${INK}" stroke-width="1.200"/>
      <path data-k="lg1" fill="none" stroke="#33425e" stroke-width="5.400"/><path d="M-7 -21C-7 -25.500 7 -25.500 7 -21L8 -11.500C8 -7.500 -8 -7.500 -8 -11.500Z" fill="${BLUE}" stroke="${INK}" stroke-width="1.600"/><path d="M-3.500 -23.500C-5.500 -19 -5.500 -15 -5 -11" fill="none" stroke="#e2b04a" stroke-width="2.600"/>
      <g transform="translate(1 -33)">${HEAD}${CAP(0)}</g><path data-k="arm1" fill="none" stroke="#3f7ad0" stroke-width="4.400"/></g></g>
    <g data-k="plane" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(3 -15) scale(0.86)">${HEAD}${CAP(1)}</g>
      <path d="M-24 -6L-34 -21H-27L-15 -8Z" fill="${BLUE}" stroke="${INK}" stroke-width="1.700"/><path d="M-31 -5C-26 -11 -14 -12.500 6 -12.500C20 -12.500 29 -8 30 -1C30 6 20 10 4 10C-12 10 -26 4 -31 -5Z" fill="#fff" stroke="${INK}" stroke-width="1.800"/><path d="M-29 -2.500C-20 3.500 8 5 29.500 1.500C28 7 18 10 4 10C-10 10 -23 5 -29 -2.500Z" fill="#cfe0f8"/>
      <path d="M-8 -1H9L-3 15H-13Z" fill="${BLUE}" stroke="${INK}" stroke-width="1.700"/><circle cx="18" cy="-4" r="2.700" fill="#9dc0f0" stroke="${INK}" stroke-width="1.300"/><circle cx="24.500" cy="-3" r="1.800" fill="#9dc0f0" stroke="${INK}" stroke-width="1.200"/></g></g>`;
/** One moment of the walk: legs and arms swing, the body hops */
const stride = (k, a, go) => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const leg = (x, v, up) => `M${x} -10L${f1(x + v * 5.500)} ${f1(-2.500 - Math.max(0, up) * 4)}h1.500`;
  k.lg0.setAttribute('d', leg(-2.500, -s * go, -c * go));
  k.lg1.setAttribute('d', leg(2.500, s * go, c * go));
  k.arm0.setAttribute('d', `M3 -20L${f1(6 + s * 4.500 * go)} -13`);
  k.arm1.setAttribute('d', `M1 -20L${f1(3 - s * 5.500 * go)} -12.500`);
  const up = Math.abs(c) * go;
  k.hop.setAttribute('transform', `translate(0 ${f1(-up * 3.200)}) rotate(${f1(s * 2.500 * go)}) scale(${(1 - up * 0.03).toFixed(3)} ${(1 + up * 0.03).toFixed(3)})`);
};
const mapScene = (kind) => {
  const M = MAPS[kind];
  const on = ([k, dx, dy], [x, y]) => [x * k + dx, y * k + dy];
  const at = ([k, dx, dy]) => `translate(${dx} ${dy}) scale(${k})`;
  const pts = [...ART.map.asia.pts.map((q) => on(M.asia, q.at)), on(M.us, ART.map.us.pts[0].at)];
  const legs = pts.slice(1).map((b, i) => {
    const a = pts[i];
    if (i === 3) return `M${f1(a[0])} ${f1(a[1])}Q${M.mid.join(' ')} ${f1(b[0])} ${f1(b[1])}`;
    const lift = FLY[i] ? 0.3 : 0.1;
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * lift];
    return `M${f1(a[0])} ${f1(a[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`;
  });
  return {
    body() {
      const land = (m, g) => `<g transform="${at(g)}"><path d="${m.land}" fill="#e3e9f1"/><path d="${m.border}" fill="none" stroke="#fff" stroke-width="1.500"/></g>`;
      const f = M.fades;
      const [bw, bh] = M.box;
      const area = [-10, -10, bw + 20, bh + 20];
      const defs = f
        ? `<defs>${fade(`ma-${kind}`, f[0][0], 0, f[0][2], 0, area)}${fade(`mu-${kind}`, f[1][2], 0, f[1][0], 0, area)}</defs>`
        : `<defs>${fade(`ma-${kind}`, 0, 196, 0, 228, area)}${fade(`mu-${kind}`, 0, 282, 0, 246, area)}</defs>`;
      const [s1, s2] = M.size;
      const [by, br, bx] = M.bag;
      const wide = kind === 'wide';
      const icon = (i) => (PACK[i][2] ? `<g transform="scale(${wide ? 1 : 0.88})" stroke="${INK}" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round">${PACK[i][2]}</g>` : `<g transform="scale(${wide ? 0.21 : 0.18})" fill="#fff" stroke="${INK}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"><path d="${ART.brainL[0]}"/><circle cx="6" cy="-34" r="16" fill="#e0604c" stroke="none"/><path d="M-62 -6C-40 -14 -34 6 -14 -2S14 12 34 -4M-46 24C-30 16 -16 30 2 22M-34 -34C-26 -24 -14 -24 -12 -40M34 -40C30 -28 44 -20 56 -26" fill="none" stroke-width="7.500"/></g>`);
      const bag = `<text x="${wide ? 4 : 0}" y="${by - br - 13}" font-size="${wide ? 16 : 14}" font-weight="600" fill="${SEC}">Picked up on the way</text><path data-k="belt" pathLength="1" d="M${bx(0)} ${by}H${bx(4)}" stroke="${BLUE}" stroke-width="2.500"/>
        ${PACK.map(([one, two], i) => `<circle cx="${f1(bx(i))}" cy="${by}" r="${br}" fill="#fff" stroke="#c3cddb" stroke-width="2" stroke-dasharray="4 5"/><g data-k="word${i}">${wide ? `<text x="${f1(bx(i) + br + 9)}" y="${by + 6}" font-size="16.500" font-weight="600" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="9">${one} ${two}</text>` : `<text x="${f1(bx(i))}" y="${by + br + 17}" text-anchor="middle" font-size="11.800" font-weight="600" fill="${INK}">${one}<tspan x="${f1(bx(i))}" dy="13.500">${two === 'rehabilitation' ? 'rehab' : two}</tspan></text>`}</g>`).join('')}
        ${PACK.map((_, i) => `<g data-k="pack${i}"><circle r="${br}" fill="#fff" stroke="${BLUE}" stroke-width="2.500"/>${icon(i)}</g>`).join('')}`;
      return `${defs}<g mask="url(#ma-${kind})">${land(ART.map.asia, M.asia)}</g><g mask="url(#mu-${kind})">${land(ART.map.us, M.us)}</g>
        ${LANDS[kind].map(([name, x, y]) => t(x, y, name, { a: 'start', size: s1 + 1, w: 600, c: '#7a8ca6', halo: name !== 'United States', fixed: true })).join('')}
        ${legs.map((d, i) => `<path data-k="leg${i}" pathLength="1" d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.500" stroke-linecap="round"/>`).join('')}
        ${SIGHTS[kind].map(([x, y], i) => `<g transform="translate(${x} ${y})"><g data-k="sight${i}">${LANDMARK[i]}</g></g>`).join('')}
        ${pts.map(([x, y], i) => `<circle data-k="stop${i}" cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#fff" stroke="${BLUE}" stroke-width="3"/>`).join('')}
        ${pts
          .map(([x, y], i) => {
            const [dx, dy, a] = NAMES[kind][i];
            const style = `text-anchor="${a}" paint-order="stroke" stroke="#fff" stroke-width="4.500" stroke-linejoin="round"`;
            return `<g data-k="name${i}"><text x="${f1(x + dx)}" y="${f1(y + dy)}" font-size="${s1}" font-weight="700" fill="${INK}" ${style}>${STOPS[i][0]} <tspan fill="${BLUE}" font-weight="600">${STOPS[i][2]}</tspan></text><text x="${f1(x + dx)}" y="${f1(y + dy + s1 * 1.12)}" font-size="${s2}" font-weight="500" fill="${SEC}" ${style}>${STOPS[i][1]}</text></g>`;
          })
          .join('')}${WALKER}${bag}`;
    },
    init(svg) {
      const k = parts(svg);
      const at_ = legs.map((_, i) => along(k[`leg${i}`]));
      const long = legs.map((_, i) => k[`leg${i}`].getTotalLength());
      return {
        scroll(p) {
          // time for each leg: a walk, a flight, a walk, the long flight
          const cut = [0.18, 0.34, 0.54, 0.7, 0.96];
          let me = pts[0];
          let turn = 0;
          let air = 0;
          let steps = 0;
          let face = -1;
          legs.forEach((_, i) => {
            const q = seg(p, cut[i], cut[i + 1] - 0.035);
            draw(k[`leg${i}`], q);
            if (q > 0) {
              const v = at_[i](q);
              const w = at_[i](Math.min(1, q + 0.01));
              const u = at_[i](Math.max(0, q - 0.01));
              me = [v.x, v.y];
              face = w.x - u.x < 0 ? -1 : 1;
              turn = (Math.atan2(w.y - u.y, w.x - u.x) * 180) / Math.PI;
              air = FLY[i] && q < 1 ? Math.min(1, Math.min(q, 1 - q) * 9) : 0;
              steps = FLY[i] ? 0 : q < 1 ? (q * long[i]) / 3.4 : 0;
            }
          });
          k.me.setAttribute('transform', `translate(${f1(me[0])} ${f1(me[1])}) scale(${M.me})`);
          show(k.man, air > 0.5 ? 0 : 1);
          k.man.setAttribute('transform', `translate(0 -3) scale(${f1(face)} 1)`);
          stride(k, steps, steps ? 1 : 0);
          show(k.plane, air > 0.5 ? 1 : 0);
          // the plane never flies upside down: flying left, it is mirrored first
          const nose = face < 0 ? wrap180(180 - turn) : turn;
          k.plane.setAttribute('transform', `translate(0 ${f1(-14 * air)}) scale(${(face * lerp(0.7, 1.12, air)).toFixed(2)} ${lerp(0.7, 1.12, air).toFixed(2)}) rotate(${f1(nose * 0.8)})`);
          const doctor = p > cut[2] ? 1 : 0; // from the Ph.D. in Daegu on
          show(k.cap0, doctor);
          show(k.cap1, doctor);
          pts.forEach((_, i) => {
            const v = i === 0 ? 1 : 0.3 + 0.7 * seg(p, cut[i] - 0.05, cut[i]);
            show(k[`stop${i}`], v);
            show(k[`name${i}`], v);
            // the landmark springs up on arrival …
            const u = i === 0 ? 1 : lin(p, cut[i] - 0.045, cut[i] + 0.035);
            const grow = u >= 1 ? 1 : 1 - Math.exp(-5.5 * u) * Math.cos(9 * u);
            const big = SIGHTS[kind][i][2];
            show(k[`sight${i}`], u > 0 ? 1 : 0);
            k[`sight${i}`].setAttribute('transform', `scale(${(big * (0.6 + 0.4 * grow)).toFixed(3)} ${(big * Math.max(0.02, grow)).toFixed(3)})`);
            // … and what was learned there flies into the row below
            const go = i === 0 ? lin(p, 0.09, 0.17) : lin(p, cut[i] - 0.035, cut[i] + (i === 4 ? 0.02 : 0.035));
            const e = go * go * (3 - 2 * go);
            const [by, , bx] = M.bag;
            const pop = 1 + 0.22 * Math.sin(Math.PI * lin(go, 0.8, 1));
            show(k[`pack${i}`], go > 0 ? Math.min(1, go * 6) : 0);
            k[`pack${i}`].setAttribute('transform', `translate(${f1(lerp(pts[i][0], bx(i), e))} ${f1(lerp(pts[i][1] - 46, by, e * e))}) scale(${(lerp(0.45, 1, e) * pop).toFixed(3)})`);
            show(k[`word${i}`], 0.42 + 0.58 * seg(go, 0.8, 1));
          });
          draw(k.belt, [1, 2, 3, 4].reduce((s, i) => s + 0.25 * lin(p, cut[i] + 0.004, cut[i] + 0.018), 0));
        },
      };
    },
  };
};

/* ══ Robots: solid models, loaded when the reader comes near ═════════════ */
const solid = (name, live) => ({
  body: () => '',
  init(svg) {
    let api = null;
    let p = 0;
    const load = () =>
      import('./figures3d.js?v=20261223d')
        .then((m) => {
          api = m[name](svg);
          api.scroll(p);
          svg.dataset.ready = '1';
        })
        .catch(() => {
          // no WebGL2: a still picture
          const { width: w, height: h } = svg.viewBox.baseVal;
          svg.innerHTML = `<image href="assets/figures/${name}.webp" width="${w}" height="${h}"/>`;
          svg.dataset.ready = 'still';
        });
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        load();
      },
      { rootMargin: '1400px 0px' }
    );
    io.observe(svg);
    const out = {
      scroll(v) {
        p = v;
        api?.scroll(v);
      },
    };
    if (live) out.live = (time, dt) => api?.live(time, dt);
    return out;
  },
});

export const SCENES = {
  loopWide,
  loopPhone,
  tap,
  depth,
  direction,
  hand: solid('hand', true),
  shoulder: solid('shoulder', true),
  gestures,
  aih,
  speed: solid('speed', true),
  mapWide: mapScene('wide'),
  mapPhone: mapScene('phone'),
};

/* ══ Publications: one still sketch each, 320 × 180 ══════════════════════ */
const small = (x, y, s, o = {}) => t(x, y, s, { size: 12.5, fixed: true, ...o });
const PILL = (x, y, k) => `<g transform="translate(${x} ${y}) rotate(-32) scale(${k})"><path d="M0 -13H-18A13 13 0 0 0 -18 13H0Z" fill="#3f7ad0" stroke="#12397a" stroke-width="2"/><path d="M0 -13H18A13 13 0 0 1 18 13H0Z" fill="#fff" stroke="#12397a" stroke-width="2"/></g>`;
const head = (x, y, a, s = 7) => `<path d="M0 0L${-s * 1.7} ${s * 0.8}V${-s * 0.8}Z" transform="translate(${x} ${y}) rotate(${a})"`;
/** three speeds, three brains; the one that answered most glows and stands highest */
const paces = (best, low) =>
  [['0.25 Hz', 'slow'], ['0.5 Hz', 'medium'], ['0.75 Hz', 'fast']]
    .map(([hz, name], i) => {
      const x = 62 + i * 98;
      const h = i === best ? 44 : low[i];
      const c = i === best ? BLUE : '#a9b5c7';
      return `<rect x="${x - 17}" y="${142 - h}" width="34" height="${h}" rx="3" fill="${c}"/><g transform="translate(${x} ${112 - h}) scale(0.47)">${brain(ART.brainL, '', `<image href="assets/figures/map-wrist.webp" x="-100" y="-75" width="200" height="150" opacity="${i === best ? 1 : low[i] / 60}"/>`)}</g>${small(x, 158, name, { c: i === best ? BLUE : INK, w: 700, size: 13 })}${small(x, 172, hz, { size: 11 })}`;
    })
    .join('') + `<path d="M26 142H294" stroke="${INK}" stroke-width="1.500"/>`;
export const THUMBS = {
  direction() {
    const [cx, cy, r] = [160, 94, 74];
    const at = (d, q) => [cx + q * Math.cos(rad(d)), cy - q * Math.sin(rad(d))];
    const wedge = (d, e, c, o) => {
      const [a, b] = [at(d + e, r), at(d - e, r)];
      return `<path d="M${cx} ${cy}L${f1(a[0])} ${f1(a[1])}A${r} ${r} 0 0 1 ${f1(b[0])} ${f1(b[1])}Z" fill="${c}" fill-opacity="${o}"/>`;
    };
    const goal = (d) => {
      const [x, y] = at(d, r);
      return `<path d="M${cx} ${cy}L${f1(x)} ${f1(y)}" stroke="${INK}" stroke-width="1.400" stroke-dasharray="4 4"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5.500" fill="#fff" stroke="${INK}" stroke-width="1.800"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2" fill="${INK}"/>`;
    };
    const mark = (d, c) => {
      const [[a, b], [x, y]] = [at(d, 40), at(d, r - 7)];
      return `<path d="M${f1(a)} ${f1(b)}L${f1(x)} ${f1(y)}" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-opacity="0.55"/>`;
    };
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#c3cddb" stroke-width="1.500"/>${wedge(180, 46.6, RED, 0.32)}${wedge(0, 8.8, BLUE, 0.36)}${[-41, 38, -27, 30].map((e) => mark(180 + e, RED)).join('')}${[-7, 6].map((e) => mark(e, BLUE)).join('')}${goal(180)}${goal(0)}
      ${pic('hand-front', cx - 42, cy - 42, 84, 77.5)}
      ${small(72, 100, '47°', { a: 'end', size: 25, w: 700, c: RED })}${small(248, 100, '9°', { a: 'start', size: 25, w: 700, c: BLUE })}${small(72, 119, 'outward', { a: 'end' })}${small(248, 119, 'inward', { a: 'start' })}`;
  },
  ultrasound() {
    // an ultrasound picture of the elbow: the tendon at rest and as it jumps
    const speck = Array.from({ length: 150 }, (_, i) => `M${f1(104 + ((i * 67.3) % 190))} ${f1(34 + ((i * 41.7) % 130))}h${f1(3 + (i % 5) * 1.6)}`).join('');
    return `<rect width="320" height="180" fill="#101828"/><clipPath id="us"><path d="M112 20H286L306 180H92Z"/></clipPath><g clip-path="url(#us)"><rect width="320" height="180" fill="#1b2536"/><path d="${speck}" stroke="#7f92b3" stroke-opacity="0.35" stroke-width="1.600" stroke-linecap="round"/><path d="M90 40C150 36 250 36 310 42" stroke="#c7d3e8" stroke-width="3" fill="none" stroke-opacity="0.7"/>
      <path d="M90 116C150 112 250 112 310 118" stroke="#93a4c2" stroke-width="13" stroke-opacity="0.45" fill="none" stroke-dasharray="7 5"/><path d="M90 104C140 100 170 74 200 72S270 100 310 104" stroke="#f3f7ff" stroke-width="13" fill="none"/><path d="M90 101C140 97 170 71 200 69S270 97 310 101M90 107C140 103 170 77 200 75S270 103 310 107" stroke="#8fa2c4" stroke-width="1.200" fill="none"/>
      <path d="M86 156C150 146 250 146 314 158" stroke="#fff" stroke-width="5" fill="none"/></g>
      <path d="M200 84V143" stroke="${'#ffd84d'}" stroke-width="3"/>${head(200, 80, -90, 6)} fill="#ffd84d"/>${head(200, 147, 90, 6)} fill="#ffd84d"/>
      <path d="M164 0H234V12Q234 20 226 20H172Q164 20 164 12Z" fill="#8d68cd" stroke="#fff" stroke-width="1.500"/>${small(86, 78, 'Tendon', { a: 'end', c: '#fff', w: 600, size: 14 })}${small(86, 160, 'Bone', { a: 'end', c: '#fff', w: 600, size: 14 })}${small(210, 135, 'the gap', { a: 'start', c: '#ffd84d', w: 700, size: 14, halo: false })}`;
  },
  depth() {
    const y = (mm) => 38 + mm * 5.9;
    const tip = (x, mm, c, name) =>
      `<path d="M${x - 8} 14V${f1(y(mm) - 8)}A8 8 0 0 0 ${x + 8} ${f1(y(mm) - 8)}V14Z" fill="${c}"/><path d="M${x - 17} ${f1(y(mm) + 6)}l-6 6M${x} ${f1(y(mm) + 8)}v9M${x + 17} ${f1(y(mm) + 6)}l6 6" stroke="${RED}" stroke-width="2.400" stroke-linecap="round"/>${small(x + 20, f1(y(mm) - 7), `${mm} mm`, { a: 'start', size: 19, w: 700, c })}${small(x + 20, f1(y(mm) - 27), name, { a: 'start' })}`;
    return `${[4, 8, 12, 16, 20].map((m) => `<path d="M20 ${f1(y(m))}H300" stroke="#dde4ee" stroke-width="1.200"/>`).join('')}<path d="M20 38H300" stroke="${INK}" stroke-width="2"/>${small(20, 30, 'Skin', { a: 'start' })}
      ${tip(82, 13.8, '#33383f', 'Before')}${tip(210, 17.8, BLUE, '2 h after')}${PILL(150, 62, 0.72)}`;
  },
  forces() {
    const one = (x, tilt, ok) => {
      const c = ok ? BLUE : RED;
      return `<g transform="translate(${x} 0)"><ellipse cy="128" rx="62" ry="17" fill="#f7e9e2" stroke="#d8b9aa" stroke-width="1.500"/><path d="M-58 128C-30 118 30 118 58 128" stroke="${TONE.tenL}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M-58 128C-30 118 30 118 58 128" stroke="${TONE.ten}" stroke-width="11.500" fill="none" stroke-linecap="round"/>
        <g transform="translate(${ok ? 0 : 21} ${ok ? 114 : 121}) rotate(${tilt})"><path d="M-8 -92V-8A8 8 0 0 0 8 -8V-92Z" fill="#414b5c" stroke="${INK}" stroke-width="1.500"/><rect x="-11" y="-66" width="22" height="20" rx="3" fill="#8d68cd" stroke="${INK}" stroke-width="1.500"/></g>
        <g transform="translate(${ok ? -44 : -44} 66)" stroke="${c}" stroke-width="3.600" stroke-linecap="round" fill="none"><path d="M0 0V${ok ? 34 : 18}M0 0H${ok ? 10 : 30}M0 0L${ok ? -6 : -17} ${ok ? 5 : 14}"/></g>${head(-44, ok ? 105 : 89, 90, 5.5)} fill="${c}"/>${head(ok ? -30 : -9, 66, 0, 5.5)} fill="${c}"/>
        ${small(0, 168, ok ? 'On the tendon' : 'Slipping off', { c, w: 700, size: 14 })}</g>`;
    };
    return `${one(86, 0, true)}${one(234, 13, false)}<path d="M160 24V156" stroke="#d5dbe4" stroke-width="1.500"/>`;
  },
  game() {
    const [w, h] = [P_.W, P_.H];
    const [x0, y0, x1, y1] = P_.R;
    const [a0, b0, a1, b1] = P_.L;
    const strip2 = (n, x, y, W, H, m) => `<svg x="${x}" y="${y}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="hidden">${pic(`play-${n}`, -W * m, 0, W * 7, H)}</svg>`;
    const c = VIVID[1];
    const bits = CUBES.slice(0, 13).map(([a, far, size], n) => {
      const [x, y] = [222 + Math.cos(rad(a)) * far * 0.95, 66 + Math.sin(rad(a)) * far * 0.72];
      return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(size * 0.8)}" height="${f1(size * 0.8)}" fill="${n % 3 ? c[0] : '#fff'}" fill-opacity="0.9" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"/>`;
    }).join('');
    return `<rect x="170" width="150" height="180" fill="#141b2a"/><path d="M238 0L190 180M252 0L300 180" stroke="#ffd84d" stroke-opacity="0.5" stroke-width="1.500"/><circle cx="245" cy="112" r="44" fill="none" stroke="#fff3b8" stroke-width="2.600" stroke-dasharray="8 6"/>${bits}<g transform="translate(245 116) scale(0.56)"><svg x="-75" y="-85" width="150" height="170" viewBox="0 0 150 170" overflow="hidden">${pic('hands', -300, -510, 600, 680)}</svg></g><g transform="translate(276 36) scale(0.9)"><path d="${NOTE}" fill="#ffd84d" stroke="#ffd84d" stroke-width="2.600" stroke-linejoin="round"/></g>
      <g transform="translate(-8 3) scale(0.6)">${pic('play', 0, 0, w, h)}${strip2('L', a0, b0, a1 - a0, b1 - b0, 0)}${strip2('R', x0, y0, x1 - x0, y1 - y0, 4)}</g>`;
  },
  sessions() {
    // the same movement, a different picture each time
    const SPOTS = [[[-34, -8, 20], [30, 16, 13]], [[38, -30, 19]], [[-14, 46, 17], [-44, 22, 12]], [[12, -52, 15], [42, 26, 20]]];
    return `<radialGradient id="sp"><stop offset="0" stop-color="#b3221a"/><stop offset="0.45" stop-color="#f08a2c" stop-opacity="0.85"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>${SPOTS.map((s, i) => `<g transform="translate(${46 + i * 76} 84) scale(0.42)">${brain(ART.brainT, '', s.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="url(#sp)"/>`).join(''))}</g>${small(46 + i * 76, 152, `Session ${i + 1}`, { c: INK, w: 600, size: 13 })}`).join('')}${small(160, 24, 'Same robot, same movement', { size: 13.5, w: 600 })}`;
  },
  shoulder: () => '<image data-src="assets/figures/card-shoulder.webp" width="320" height="180"/>',
  hand: () => '<image data-src="assets/figures/card-hand.webp" width="320" height="180"/>',
  speed: () => paces(1, [4, 0, 9]),
  speedStroke: () =>
    [['slow', '0.25 Hz', 0.3], ['medium', '0.5 Hz', 0], ['fast', '0.75 Hz', 1]]
      .map(([name, hz, v], i) => {
        const x = 58 + i * 102;
        return `<g transform="translate(${x} 86) scale(${i === 2 ? 0.56 : 0.5})">${brain(ART.brainL, '', `<image href="assets/figures/map-wrist.webp" x="-100" y="-75" width="200" height="150" opacity="${v}"/>${i === 2 ? '<circle cx="5" cy="-38" r="36" fill="none" stroke="#d8432b" stroke-width="4" stroke-opacity="0.5"/>' : ''}`)}</g>${small(x, 148, name, { c: i === 2 ? BLUE : INK, w: 700, size: 13.5 })}${small(x, 163, hz, { size: 11.5 })}`;
      })
      .join('') + small(16, 26, 'After a stroke', { a: 'start', w: 600, size: 13.5 }),
  exo() {
    const bar = (y, v, name, c) => `${small(196, y - 9, name, { a: 'start', size: 13 })}<rect x="196" y="${y}" width="${f1(v * 6.4)}" height="15" rx="3" fill="${c}"/>`;
    return `${pic('exo', 0, 4, 186, 176)}${bar(56, 6.7, 'Slightly stiff arm', '#8fa3c0')}${bar(110, 14.2, 'Stiffer arm', RED)}${small(196, 146, 'twice the push back', { a: 'start', size: 12.5, c: RED, w: 600 })}`;
  },
};
