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
import { ART } from '../data/art.js?v=20261222h';
import {
  INK, SEC, MUTED, GRID, BLUE, RED, GREEN, BRAIN, VIVID, TONE,
  clamp, seg, lin, lerp, rad, f1, esc, set, show, poly, parts, t, TYPE, mixer, line, brain, scale, flatHand, fade, along, draw,
} from './draw.js?v=20261222h';

/* ══ The movement loop on a person ═══════════════════════════════════════
   The command leaves the left side of the brain, crosses in the brainstem and
   runs down the cord and out through the real nerves to the biceps; the sense
   of the movement comes back from the hand. */
const L_ = ART.loop;
const nervous = () => {
  const [x0, y0, x1] = L_.brain;
  const k = (x1 - x0) / 137;
  return `${line(L_.trunk, TONE.nerveL, 0.9)}${line(L_.left, TONE.nerveL, 1.2)}${L_.muscles.map(([d, f]) => line(d, TONE.musL, 0.9, TONE.mus) + line(f, TONE.musL, 0.6)).join('')}${line(L_.fine, TONE.nerveL, 0.8)}
    <g data-k="bi">${line(L_.tend, TONE.tenL, 1, TONE.ten)}${line(L_.belly, TONE.biL, 1.5, TONE.bi)}${line(L_.bfib, TONE.biL, 0.9, 'none', 'stroke-opacity="0.7"')}</g>
    ${line(L_.main, TONE.nerve, 1.9)}${line(L_.roots, '#c79d38', 0.9)}${line(L_.ganglia, TONE.cordL, 0.9, '#ecd08a')}
    ${line(L_.cereb, '#93a5c0', 1, '#e9eff7')}${line(L_.cns, TONE.cordL, 1.2, TONE.cord)}${line(L_.fissure, '#cba550', 0.9)}
    ${brain(ART.brainF, `translate(${f1((x0 + L_.brain[2]) / 2)} ${f1(y0 + 57 * k)}) scale(${k.toFixed(3)})`)}`;
};
const loopArt = (id) => `<defs>${fade(`lf${id}`, 0, 560, 0, 640, [-10, -10, 1100, 660])}${fade(`lr${id}`, 770, 0, 905, 0, [-10, -10, 1100, 660])}</defs>
  <g mask="url(#lf${id})"><g mask="url(#lr${id})">${line(L_.body, TONE.line, 1.8, TONE.body)}${line(L_.jaw, TONE.line, 1.3)}${line(L_.spine, TONE.boneL, 1, TONE.bone)}${nervous()}</g></g>
  <path data-k="back" pathLength="1" d="${L_.sense}" fill="none" stroke="${GREEN}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>
  <path data-k="out" pathLength="1" d="${L_.motor}" fill="none" stroke="${BLUE}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>
  <path data-k="reflex" d="${L_.reflex}" fill="none" stroke="${RED}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10"/>
  <circle data-k="spark" cx="${L_.pts.mot0[0]}" cy="${L_.pts.mot0[1]}" r="9" fill="${BLUE}" stroke="#fff" stroke-width="2.500"/>
  <circle data-k="cord" cx="${L_.pts.cord[0]}" cy="${L_.pts.cord[1]}" r="13" fill="none" stroke="${RED}" stroke-width="3.500"/>
  <g data-k="wave" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"><path d="M228 96Q240 112 238 134"/><path d="M244 82Q262 108 257 140"/></g>
  <circle data-k="dot" r="8.500" stroke="#fff" stroke-width="3"/>`;
/** The belly shortens toward the shoulder and thickens */
const contract = ([[ax, ay], [bx, by]], f, thick = 0.16, short = 0.045) => {
  const a = Math.atan2(by - ay, bx - ax);
  const d = (a * 180) / Math.PI;
  return `translate(${f1(bx)} ${f1(by)}) rotate(${d.toFixed(2)}) scale(${(1 - short * f).toFixed(3)} ${(1 + thick * f).toFixed(3)}) rotate(${(-d).toFixed(2)}) translate(${f1(-bx)} ${f1(-by)})`;
};
function initLoopArt(svg) {
  const k = parts(svg);
  const outAt = along(k.out);
  const backAt = along(k.back);
  return {
    scroll(p) {
      const go = seg(p, 0.03, 0.36);
      const flex = seg(p, 0.34, 0.46);
      const ret = seg(p, 0.48, 0.8);
      const reflex = seg(p, 0.85, 0.94);
      draw(k.out, go);
      draw(k.back, ret);
      const calm = 1 - 0.75 * reflex;
      k.out.setAttribute('stroke-opacity', calm.toFixed(2));
      k.back.setAttribute('stroke-opacity', calm.toFixed(2));
      show(k.wave, flex);
      show(k.spark, p > 0.01 ? 1 : 0.35);
      show(k.reflex, reflex);
      k.reflex.setAttribute('stroke-dashoffset', f1(-p * 420));
      show(k.cord, reflex);
      if (k.rl) show(k.rl, reflex);
      k.bi.setAttribute('transform', contract(L_.bax, flex - 0.5 * seg(p, 0.6, 0.75) + 0.5 * reflex));
      const q = ret > 0 ? backAt(ret) : outAt(go);
      set(k.dot, { cx: f1(q.x), cy: f1(q.y), fill: ret > 0 ? GREEN : BLUE });
      show(k.dot, p > 0.02 && ret < 1 ? 1 : 0);
      // each place lights up as the signal gets there
      const on = { brain: p > 0.01, cord: go > 0.42, nerve: go > 0.6, muscle: flex > 0.3, move: flex > 0.8, sense: ret > 0.05 };
      Object.entries(on).forEach(([n, v]) => k[`n-${n}`]?.classList.toggle('is-on', v));
    },
  };
}
const loopWide = {
  body(nodes) {
    // name position, text side, leader line from the body to the label
    const L = {
      brain: [790, 54, 'start', [676, 66, 778, 48]],
      cord: [790, 150, 'start', [628, 206, 778, 146]],
      nerve: [388, 186, 'middle', [508, 316, 430, 228]],
      muscle: [352, 566, 'middle', [322, 398, 346, 540]],
      move: [282, 66, 'start', null],
      sense: [4, 396, 'start', [160, 272, 74, 370]],
    };
    const label = (n) => {
      const [x, y, a, l] = L[n.at];
      return `<g data-k="n-${n.at}" class="bl-tag">${l ? `<path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}" stroke="#aeb8c7" stroke-width="1.500"/><circle cx="${l[0]}" cy="${l[1]}" r="3.500" fill="#6b7280"/>` : ''}
        <text x="${x}" y="${y}" text-anchor="${a}" class="bl-name">${esc(n.name)}</text>${n.acts
          .map(
            (c, i) =>
              `<a href="#${c.id}" data-jump="${c.id}"><text x="${x}" y="${y + 30 + i * 27}" text-anchor="${a}" class="bl-act"><tspan class="bl-verb">${esc(
                c.verb
              )}</tspan> ${esc(c.what)}</text></a>`
          )
          .join('')}</g>`;
    };
    return `${loopArt('w')}${t(486, 402, 'Stretch reflex', { c: RED, w: 600, halo: true, k: 'rl' })}${nodes.map(label).join('')}`;
  },
  init: initLoopArt,
};
const loopPhone = {
  body(nodes) {
    const L = {
      brain: [284, 34, 'start'],
      cord: [342, 112, 'end'],
      nerve: [136, 104, 'middle'],
      muscle: [150, 280, 'middle'],
      move: [76, 34, 'start'],
      sense: [0, 280, 'start'],
    };
    return `<g transform="translate(-43 8) scale(0.45)">${loopArt('p')}</g><path d="M150 112L186 148M148 264L104 190M26 264L30 134M286 38L262 38" stroke="#aeb8c7" stroke-width="1.200" fill="none"/>${nodes
      .map(
        (n) =>
          `<text data-k="n-${n.at}" x="${L[n.at][0]}" y="${L[n.at][1]}" text-anchor="${L[n.at][2]}" class="bl-name bl-tag" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">${esc(n.name)}</text>`
      )
      .join('')}`;
  },
  init: initLoopArt,
};

/* ══ Measure 1. Tendon tap ═══════════════════════════════════════════════
   Setup after Bae 2025, Fig. 1 and Yang 2026, Fig. 1: seated, forearm in a cast
   that begins just past the elbow crease; the tip presses on the biceps tendon
   in that crease. Reflex size follows the participant in Bae 2025, Fig. 3: none
   until 13.8 mm, then growing with depth. Traces are schematic. */
const T_ = ART.tap;
const TAPS = [
  [3, 0],
  [6, 0],
  [9, 0],
  [12, 0],
  [14, 0.12],
  [16, 0.36],
  [18, 0.68],
  [20, 1],
];
const START = 13.8;
const TIP = [224, 327]; // the elbow crease
const TILT = 47; // degrees above the forearm
const PUSH = [-Math.cos(rad(TILT)), Math.sin(rad(TILT))];
const PX_MM = 0.64; // drawing px per mm in the large view
const mannequin = (o, id, y0, y1) => {
  const [a, b, c, d] = o.earbox;
  const [w, h] = [c - a, d - b];
  const e = (u, v) => `${f1(a + w * u)} ${f1(b + h * v)}`;
  return `<g mask="url(#${id})">${line(o.torso, TONE.line, 1.6, TONE.body)}${line(`M${e(0.9, 0.42)}C${e(1.05, -0.05)} ${e(0.05, -0.12)} ${e(0, 0.38)}C${e(0, 0.66)} ${e(0.3, 1.02)} ${e(0.62, 1)}C${e(0.86, 0.97)} ${e(0.74, 0.72)} ${e(0.88, 0.6)}`, TONE.line, 1.3)}`;
};
// inside the spinal cord, seen from above: back of the body to the left
const C_IN = 'M80 172C80 158 78 150 66 146C50 142 38 134 38 122C38 112 46 108 54 106C66 103 80 104 90 108';
const C_OUT = 'M94 110C104 114 108 124 104 134C100 144 90 148 86 156L86 172';
/** The tapper, tip at 0,0 and body along +x; drawn after Bae 2025, Fig. 1A */
const TAPPER = `<g stroke="${INK}" stroke-width="1.500" stroke-linejoin="round">
    <rect x="54" y="17" width="126" height="8" rx="2" fill="#fff"/><rect x="74" y="11" width="28" height="8" fill="#e6ebf2"/><rect x="180" y="12" width="9" height="18" rx="2" fill="#dfe6ef"/><rect x="189" y="17" width="9" height="8" rx="2" fill="#414b5c"/>
    <rect x="110" y="-7.500" width="78" height="15" rx="3" fill="#eef2f8"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${f1(63 + i * 6.2)}" y="-15" width="3.400" height="30" rx="1" fill="#fff"/>`).join('')}<rect x="60" y="-10" width="54" height="20" rx="2" fill="#fff"/>
    <rect x="44" y="-2.800" width="17" height="5.600" fill="#e6ebf2"/><rect x="33" y="-6" width="13" height="12" rx="2" fill="#8ecfc3"/>
    <path d="M3.500 -3.500H34V3.500H3.500A3.500 3.500 0 0 1 3.500 -3.500Z" fill="#414b5c"/></g>`;
const tap = {
  body() {
    const cordBox = `<g transform="translate(206 8)"><clipPath id="cb"><rect x="1" y="1" width="164" height="168" rx="15"/></clipPath><rect width="166" height="170" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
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
    const zoom = `<g transform="translate(384 8)"><clipPath id="zc"><rect x="1" y="1" width="168" height="168" rx="15"/></clipPath><rect width="170" height="170" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
      <g clip-path="url(#zc)">
        <path data-k="flesh" fill="#f7e9e2"/><path data-k="fat" fill="none" stroke="#f0dcbf" stroke-width="7"/><path data-k="skin" fill="none" stroke="#8a6a5c" stroke-width="2.500"/>
        <path data-k="cordz" fill="none" stroke="${TONE.tenL}" stroke-width="17"/><path data-k="tendz" fill="none" stroke="${TONE.ten}" stroke-width="13.500"/><path data-k="fib1" fill="none" stroke="#d6c3a5" stroke-width="1.200"/><path data-k="fib2" fill="none" stroke="#d6c3a5" stroke-width="1.200"/>
        <path d="M-4 158C30 148 104 146 174 156V180H-4Z" fill="#fff" stroke="#8fa0b8" stroke-width="2"/>
        <path data-k="headz" d="M65 -190V-12A12 12 0 0 0 89 -12V-190Z" fill="#414b5c" stroke="${INK}" stroke-width="2"/>
      </g>
      <path d="M118 ${f1(44 + START * 4.6)}H168" stroke="${RED}" stroke-width="1.500" stroke-dasharray="3 3"/>
      ${[0, 5, 10, 15, 20].map((m) => `<path d="M134 ${f1(44 + m * 4.6)}H${m % 10 ? 139 : 142}" stroke="${SEC}" stroke-width="1.500"/>${m % 10 ? '' : t(147, f1(49 + m * 4.6), m, { a: 'start', size: 14 })}`).join('')}
      <path data-k="ptr" d="M130 0L121 -5V5Z" fill="${INK}"/>
      ${t(12, 24, 'Skin', { a: 'start', size: 16 })}${t(12, 133, 'Tendon', { a: 'start', size: 16, halo: true })}${t(12, 166, 'Bone', { a: 'start', size: 16, halo: true })}${t(164, 24, 'mm', { a: 'end', size: 14 })}
    </g>`;
    const wx = (i) => 74 + i * 59.5;
    const [cx, cy] = T_.cordpt;
    return `<defs>${fade('tf', 0, 396, 0, 466, [-10, -10, 580, 520])}</defs>
      ${mannequin(T_, 'tf')}${line(T_.arm, 'none', 0, TONE.body)}${line(T_.spine, TONE.boneL, 1, TONE.bone)}${line(T_.cns, TONE.cordL, 1.1, TONE.cord)}</g>
      <rect x="305" y="262" width="9" height="130" fill="#fff" stroke="${INK}" stroke-width="1.500"/>
      ${line(T_.armline, TONE.line, 1.6)}<path data-k="dent" fill="#fff"/><path data-k="dentl" fill="none" stroke="${TONE.line}" stroke-width="1.600" stroke-linecap="round"/>
      ${line(T_.bones, TONE.boneL, 1, TONE.bone)}${T_.muscles.map(([d, f]) => line(d, TONE.musL, 0.9, TONE.mus) + line(f, TONE.musL, 0.6)).join('')}${line(T_.main, TONE.nerve, 1.5)}
      ${line(T_.tprox, TONE.tenL, 1.1, TONE.ten)}<path data-k="tendA" fill="none" stroke="${TONE.tenL}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path data-k="tendB" fill="none" stroke="${TONE.ten}" stroke-width="4.800" stroke-linecap="round" stroke-linejoin="round"/>
      <g data-k="bi">${line(T_.belly, TONE.biL, 1.5, TONE.bi)}${line(T_.bfib, TONE.biL, 0.9, 'none', 'stroke-opacity="0.7"')}</g>
      <path data-k="up" pathLength="1" d="${T_.nerve}" fill="none" stroke="${GREEN}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path data-k="down" pathLength="1" d="${T_.nerve2}" fill="none" stroke="${BLUE}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="#dff3e6" stroke="${GREEN}" stroke-width="1.800"><rect x="-6" y="-4" width="12" height="7" rx="2.500" transform="translate(188 259) rotate(60)"/><rect x="-6" y="-4" width="12" height="7" rx="2.500" transform="translate(197 275) rotate(62)"/></g>
      ${line(T_.cast, '#1f3f7a', 1.6, '#5f8bd8')}${line(T_.rims, '#8fa0b8', 1.3, '#fff')}
      <g stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"><rect x="222" y="386" width="262" height="8" rx="2" fill="#fff"/><rect x="346" y="312" width="17" height="75" rx="5" fill="#8ecfc3"/><rect x="348" y="303" width="13" height="10" rx="2.500" fill="#414b5c"/></g>
      <g data-k="dev"><g transform="translate(${TIP[0]} ${TIP[1]}) rotate(${-TILT})">${TAPPER}</g></g>
      <path d="M${f1(cx + 8)} ${f1(cy)}H206" fill="none" stroke="#8a93a3" stroke-width="1.500"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="8.500" fill="none" stroke="#5b6470" stroke-width="1.800"/>
      <circle data-k="sig" r="6" stroke="#fff" stroke-width="2.500"/>
      ${cordBox}${zoom}
      ${t(294, 358, 'Cast', { c: '#fff', w: 600, size: 16 })}${t(376, 212, 'Tapper', { a: 'start' })}
      ${t(552, 254, '', { a: 'end', size: 27, w: 700, c: INK, k: 'mm' })}${t(552, 281, '', { a: 'end', size: 18, w: 700, k: 'say' })}${t(552, 303, '', { a: 'end', size: 18, w: 700, k: 'say2' })}
      <path d="M8 496h5l3.500 -13l3.500 13h5" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${t(32, 499, 'Tap, from the device', { a: 'start', size: 16, c: INK })}
      <g transform="translate(${TYPE > 1 ? 24 : 0} 0)"><path d="M206 498C214 498 216 482 222 482S230 498 238 498Z" fill="${RED}" fill-opacity="0.25" stroke="${RED}" stroke-width="2"/>${t(246, 499, 'Reflex, from the muscle', { a: 'start', size: 16, c: RED, w: 600 })}</g>
      ${t(4, 572, 'Force', { a: 'start' })}${t(4, 612, 'EMG', { a: 'start' })}
      <path d="M70 568H552M70 606H552" stroke="${GRID}" stroke-width="1.500"/>
      <path data-k="refl" fill="${RED}" fill-opacity="0.22" stroke="${RED}" stroke-width="2.200" stroke-linejoin="round"/>
      <path data-k="force" fill="none" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>
      <path data-k="emg" fill="none" stroke="${RED}" stroke-width="1.800" stroke-linejoin="round" stroke-linecap="round"/>
      ${TAPS.map(([mm], i) => t(f1(wx(i) + 26), 637, i === TAPS.length - 1 ? `${mm} mm` : mm, { size: 15, k: `w${i}` })).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const [upAt, downAt, cinAt, coutAt] = [along(k.up), along(k.down), along(k.cin), along(k.cout)];
    const W = 59.5;
    // One recording: eight windows, each a tap and, if the reflex fired, its answer
    const base = [];
    const emg = [];
    const humps = [];
    TAPS.forEach(([, r], i) => {
      const x0 = 74 + i * W;
      const hump = [];
      for (let n = 0; n <= 58; n++) {
        const tapF = 13 * Math.exp(-(((n - 10) / 1.7) ** 2));
        const refF = 46 * r * Math.exp(-(((n - 36) / 7.5) ** 2));
        base.push([x0 + n, 568 - tapF]);
        if (r && n >= 18) hump.push([x0 + n, 568 - refF]);
        const env = 15 * Math.sqrt(r) * Math.exp(-(((n - 30) / 5.5) ** 2));
        emg.push([x0 + n, 606 + env * Math.sin(n * 2.3) * (0.7 + 0.3 * Math.sin(n * 0.9))]);
      }
      humps.push(hump);
    });
    const [, low] = T_.bax; // lower end of the belly
    return {
      scroll(p) {
        const n = TAPS.length;
        const i = Math.min(n - 1, Math.floor(p * n * 0.9999));
        const q = clamp(p * n - i);
        const [mm, r] = TAPS[i];
        const depth = lerp(i ? TAPS[i - 1][0] : 0, mm, seg(q, 0, 0.2));
        const hit = Math.sin(Math.PI * lin(q, 0.24, 0.33)) ** 2; // the quick tap
        const up = lin(q, 0.32, 0.46);
        const cin = lin(q, 0.46, 0.58);
        const cout = r ? lin(q, 0.6, 0.68) : 0;
        const down = r ? lin(q, 0.68, 0.76) : 0;
        const pull = r ? Math.sin((Math.PI / 2) * lin(q, 0.75, 0.84)) * (1 - seg(q, 0.92, 1)) * lerp(0.5, 1, r) : 0;
        const d = depth * PX_MM + hit * 2.5 - pull * 5;
        k.dev.setAttribute('transform', `translate(${f1(PUSH[0] * d)} ${f1(PUSH[1] * d)})`);
        const end = [TIP[0] + PUSH[0] * d, TIP[1] + PUSH[1] * d]; // the tip

        // the skin gives way under the tip
        const dl = `M213 324Q${f1(lerp(214, end[0] - 4, 0.7))} ${f1(end[1] - 3)} ${f1(end[0])} ${f1(end[1])}Q${f1(end[0] + 7)} ${f1(end[1] - 1)} 241 325`;
        k.dentl.setAttribute('d', dl);
        k.dent.setAttribute('d', `${dl}L241 314L212 312Z`);

        // muscle to forearm: the tendon bends around the tip
        k.bi.setAttribute('transform', contract([low, T_.bax[0]], pull, 0.15, 0.05));
        const from = [lerp(low[0], T_.bax[0][0], 0.05 * pull) - 2, lerp(low[1], T_.bax[0][1], 0.05 * pull) - 3];
        const at = [end[0] + PUSH[0] * 3.5, end[1] + PUSH[1] * 3.5];
        const sag = Math.max(0, Math.min(1, (d - 1) / 5));
        const mid = [lerp(226, at[0], sag), lerp(340, Math.max(340, at[1]), sag)];
        const line_ = `M${f1(from[0])} ${f1(from[1])}Q${f1(mid[0] - 3)} ${f1(mid[1] - 2)} ${f1(mid[0])} ${f1(mid[1])}Q${f1(mid[0] + 5)} ${f1(mid[1] + 3)} 256 354`;
        k.tendA.setAttribute('d', line_);
        k.tendB.setAttribute('d', line_);

        draw(k.up, up);
        draw(k.down, down);
        draw(k.cin, cin);
        draw(k.cout, cout);
        const dim = r ? 1 : 1 - 0.75 * lin(q, 0.66, 0.9);
        show(k.up, up > 0 ? dim : 0);
        show(k.cin, cin > 0 ? dim : 0);
        show(k.down, down > 0 ? 1 : 0);
        show(k.cout, cout > 0 ? 1 : 0);
        const s = down > 0 ? downAt(down) : upAt(up);
        set(k.sig, { cx: f1(s.x), cy: f1(s.y), fill: down > 0 ? BLUE : GREEN });
        show(k.sig, (up > 0 && up < 1) || (down > 0 && down < 1) ? 1 : 0);
        const c = cout > 0 ? coutAt(cout) : cinAt(cin);
        set(k.csig, { cx: f1(c.x), cy: f1(c.y), fill: cout > 0 ? BLUE : GREEN });
        show(k.csig, (cin > 0 && cin < 1) || (cout > 0 && cout < 1) ? 1 : 0);
        k.syn.setAttribute('fill', r && cin >= 1 ? RED : '#fff');
        k.flash.setAttribute('opacity', f1(r ? 0.3 * Math.sin(Math.PI * lin(q, 0.57, 0.7)) : 0));

        // Zoom window, true to scale
        const z = 44 + depth * 4.6 + hit * 5 - pull * 9;
        k.headz.setAttribute('transform', `translate(0 ${f1(z)})`);
        const dent = (o) => {
          const m = f1(lerp(44, z, 0.6) + o);
          return `M-6 ${44 + o}C30 ${44 + o} 54 ${44 + o} 60 ${m}C63 ${f1(z - 5 + o)} 67 ${f1(z + o)} 77 ${f1(z + o)}S91 ${f1(z - 5 + o)} 94 ${m}C100 ${44 + o} 122 ${44 + o} 176 ${44 + o}`;
        };
        k.skin.setAttribute('d', dent(0));
        k.fat.setAttribute('d', dent(5));
        k.flesh.setAttribute('d', `${dent(0)}V190H-6Z`);
        const tz = Math.max(104 - pull * 7, z + 13);
        const run = (o) => `M-6 ${104 + o}C30 ${104 + o} 56 ${f1(tz + o)} 77 ${f1(tz + o)}S124 ${104 + o} 176 ${104 + o}`;
        k.cordz.setAttribute('d', run(0));
        k.tendz.setAttribute('d', run(0));
        k.fib1.setAttribute('d', run(-2.5));
        k.fib2.setAttribute('d', run(2.5));
        k.ptr.setAttribute('transform', `translate(0 ${f1(44 + depth * 4.6)})`);

        k.mm.textContent = `${depth.toFixed(0)} mm deep`;
        const fired = r && q > 0.75;
        const quiet = !r && q > 0.6;
        k.say.textContent = fired ? 'Reflex: the arm' : quiet ? 'No reflex' : '';
        k.say2.textContent = fired ? 'pushes back' : '';
        [k.say, k.say2].forEach((e) => e.setAttribute('fill', fired ? RED : MUTED));

        // The recording grows with the event
        const x = q < 0.22 ? 0 : q < 0.36 ? lin(q, 0.22, 0.36) * 18 : q < 0.74 ? 18 : 18 + lin(q, 0.74, 1) * 40;
        const m = i * 59 + Math.round(x);
        k.force.setAttribute('d', m > 0 ? poly(base.slice(0, m + 1)) : '');
        k.emg.setAttribute('d', m > 0 ? poly(emg.slice(0, m + 1)) : '');
        k.refl.setAttribute(
          'd',
          humps
            .map((h, j) => {
              const cut = j < i ? h.length : j > i ? 0 : Math.max(0, Math.round(x) - 17);
              return h.length && cut > 1 ? `${poly(h.slice(0, cut))}L${f1(h[cut - 1][0])} 568L${f1(h[0][0])} 568Z` : '';
            })
            .join('')
        );
        TAPS.forEach((_, j) => set(k[`w${j}`], { fill: j === i ? INK : j < i ? SEC : '#aab2bf', 'font-weight': j === i ? 700 : 500 }));
      },
    };
  },
};

/* ══ Measure 2. Reflex depth — Bae 2025, Table 1, participant S1 ═════════
   Each bar is the tip pressing in until the reflex fires. Below: the clinical
   test, where a clinician snaps the arm straight and feels for the catch. */
const SPAS = [
  ['Before', 13.78, 13.55, 14.18, 3],
  ['2 h', 17.76, 17.58, 17.93, 3],
  ['4 h', 17.57, 17.33, 17.76, 3],
  ['6 h', 17.74, 17.12, 18.44, 3],
];
const COLS = [160, 322, 412, 502];
const depthY = (mm) => 106 + mm * 8.9;
const X_ = ART.exam;
const GLOVE = ['#a9c4ee', '#1b2c55'];
/** A gloved hand around a limb that runs along x; the hand comes from below */
const GRIP = `<g fill="${GLOVE[0]}" stroke="${GLOVE[1]}" stroke-width="1.700" stroke-linejoin="round"><path d="M-22 10C-25 24 -19 36 -11 44H11C19 36 25 24 22 10Z"/>${[-16.5, -5.5, 5.5, 16.5]
  .map((x, i) => `<path d="M${x - 5.3} 18V${[-10, -14, -14, -11][i]}A5.300 5.300 0 0 1 ${x + 5.3} ${[-10, -14, -14, -11][i]}V18"/>`)
  .join('')}<path d="M-20.500 17.500H20.500" stroke="${GLOVE[0]}" stroke-width="3"/></g>`;
const depth = {
  body() {
    let b = '';
    [5, 10, 15, 20].forEach((mm) => {
      b += `<path d="M96 ${f1(depthY(mm))}H556" stroke="${GRID}" stroke-width="1.300"/>${t(86, f1(depthY(mm) + 6), mm === 20 ? '20 mm' : mm, { a: 'end' })}`;
    });
    SPAS.forEach(([name, v, lo, hi, score], i) => {
      const x = COLS[i];
      const c = i ? BLUE : INK;
      b += `${t(x, 84, name, { c: INK, w: 600 })}
        <g clip-path="url(#dc)"><path data-k="tip${i}" d="M${x - 6.5} -260V-6.500A6.500 6.500 0 0 0 ${x + 6.5} -6.500V-260Z" fill="${c}" fill-opacity="${i ? 0.85 : 0.8}"/></g>
        <g data-k="hit${i}"><path d="M${x - 15} ${f1(depthY(v) + 7)}L${x - 21} ${f1(depthY(v) + 13)}M${x} ${f1(depthY(v) + 9)}V${f1(depthY(v) + 18)}M${x + 15} ${f1(depthY(v) + 7)}L${x + 21} ${f1(depthY(v) + 13)}" stroke="${RED}" stroke-width="2.600" stroke-linecap="round"/>
          <path d="M${x + 19} ${f1(depthY(lo) - 1)}h8M${x + 19} ${f1(depthY(hi) - 1)}h8M${x + 23} ${f1(depthY(lo) - 1)}V${f1(depthY(hi) - 1)}" stroke="${c}" stroke-width="1.400"/>
          ${t(x - 13, f1(depthY(v) - 6), v.toFixed(1), { a: 'end', c, w: 700, size: 19, halo: i ? 0 : 1 })}</g>
        <g data-k="score${i}"><circle cx="${x}" cy="372" r="18" fill="#fff" stroke="${SEC}" stroke-width="2"/>${t(x, 379, score, { c: INK, w: 700, size: 20 })}</g>`;
    });
    return `<defs><clipPath id="dc"><rect x="90" y="92" width="470" height="220"/></clipPath></defs>
      ${t(0, 20, 'Depth where the reflex starts', { a: 'start', c: INK, w: 700, size: 20 })}${t(0, 46, 'How far the tip must press in before the muscle reacts', { a: 'start', size: 16 })}
      <rect data-k="after" x="262" y="60" width="298" height="252" rx="14" fill="#eaf1fb"/>
      ${t(86, 112, 'Skin', { a: 'end' })}<path d="M96 106H556" stroke="${INK}" stroke-width="2.200"/>${b}
      <g data-k="pill"><g transform="rotate(-32)"><path d="M0 -13H-18A13 13 0 0 0 -18 13H0Z" fill="#3f7ad0" stroke="#12397a" stroke-width="2"/><path d="M0 -13H18A13 13 0 0 1 18 13H0Z" fill="#fff" stroke="#12397a" stroke-width="2"/></g></g>
      <g data-k="dose">${t(230, 206, 'Medication', { size: 16, c: BLUE, w: 700, halo: true })}${t(230, 225, '4 mg', { size: 15, c: BLUE, w: 600, halo: true })}</g>
      ${t(560, 334, 'About 4 mm deeper: a calmer muscle', { a: 'end', size: 16, c: BLUE, w: 700, k: 'gain' })}
      ${t(0, 368, 'Clinical score,', { a: 'start', size: 16, c: INK, w: 600 })}${t(0, 388, 'judged by hand', { a: 'start', size: 16, c: INK, w: 600 })}
      <g transform="translate(56 394) scale(0.8)" mask="url(#sl)"><defs>${fade('ex', 0, 74, 0, 22, [-20, -20, 360, 300])}${fade('sl', 0, 168, 0, 212, [-60, -60, 480, 320])}</defs>
        <path data-k="cl1" fill="none" stroke="${GLOVE[1]}" stroke-width="25" stroke-linecap="round"/><path data-k="cl1b" fill="none" stroke="#fff" stroke-width="21.500" stroke-linecap="round"/>
        <g mask="url(#ex)"><path data-k="arm" fill="${TONE.body}" stroke="${TONE.line}" stroke-width="2" stroke-linejoin="round"/><path data-k="belly" fill="${TONE.bi}" stroke="${TONE.biL}" stroke-width="1.600"/></g>
        <path d="M66 236C58 214 72 184 92 166" fill="none" stroke="${GLOVE[1]}" stroke-width="25" stroke-linecap="round"/><path d="M66 236C58 214 72 184 92 166" fill="none" stroke="#fff" stroke-width="21.500" stroke-linecap="round"/>
        <g transform="translate(${f1(X_.E[0] - 7)} ${f1(X_.E[1] - 14)}) rotate(68)">${GRIP}</g>
        <g data-k="hold">${GRIP}</g>
        <path data-k="arc" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>
        <g data-k="catch"><path data-k="mark" stroke="${RED}" stroke-width="4" stroke-linecap="round"/><text data-k="word" font-size="${f1(19 * TYPE)}" font-weight="700" fill="${RED}">catch</text></g></g>
      ${t(338, 462, 'One hand holds the elbow,', { a: 'start', size: 15.5 })}${t(338, 483, 'the other snaps the arm', { a: 'start', size: 15.5 })}<text x="338" y="504" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}">straight until it <tspan data-k="say" font-weight="700" fill="${RED}">catches</tspan></text>
      ${t(338, 540, '', { a: 'start', size: 17, w: 700, c: INK, k: 'note' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const when = [0.02, 0.36, 0.5, 0.64];
    const E = X_.E;
    let last = -1;
    /** el: how far the elbow is bent, in degrees */
    const place = (el, caught) => {
      const x = clamp((128 - el) / 5, 0, X_.arm.length - 1);
      const i = Math.round(x);
      if (i !== last) {
        last = i;
        k.arm.setAttribute('d', X_.arm[i]);
        k.belly.setAttribute('d', X_.belly[i]);
      }
      const j = Math.min(X_.wrist.length - 2, Math.floor(x));
      const w = [0, 1].map((n) => lerp(X_.wrist[j][n], X_.wrist[j + 1][n], x - j));
      const a = Math.atan2(w[1] - E[1], w[0] - E[0]);
      k.hold.setAttribute('transform', `translate(${f1(w[0])} ${f1(w[1])}) rotate(${f1((a * 180) / Math.PI)})`);
      const h = [w[0] - Math.sin(a) * 40, w[1] + Math.cos(a) * 40];
      const sleeve = `M${f1(h[0])} ${f1(h[1])}Q${f1(h[0] - Math.sin(a) * 46)} ${f1(h[1] + Math.cos(a) * 46)} 306 246`;
      k.cl1.setAttribute('d', sleeve);
      k.cl1b.setAttribute('d', sleeve);
      const at = (r, q) => `${f1(E[0] + Math.cos(q) * r)} ${f1(E[1] + Math.sin(q) * r)}`;
      const from = Math.atan2(X_.wrist[0][1] - E[1], X_.wrist[0][0] - E[0]);
      k.arc.setAttribute('d', a - from > 0.05 ? `M${at(118, from)}A118 118 0 0 1 ${at(118, Math.min(a, from + rad(62)))}` : '');
      k.mark.setAttribute('d', `M${at(108, from + rad(58))}L${at(130, from + rad(58))}`);
      const [wx, wy] = at(138, from + rad(52)).split(' ');
      set(k.word, { x: wx, y: wy });
      show(k.catch, caught);
      k.say.style.opacity = lerp(0.35, 1, caught);
      k.belly.setAttribute('fill', caught > 0.5 ? '#d9584c' : TONE.bi);
    };
    place(128, 0);
    let moving = false;
    return {
      // the test over and over: bent, snapped straight until it catches, eased out, back
      live(time) {
        moving = true;
        const s = time % 3.6;
        const stop = 70;
        let el = 128;
        if (s > 0.4 && s <= 0.72) el = lerp(128, stop, ((s - 0.4) / 0.32) ** 1.7);
        else if (s > 0.72 && s <= 1.5) el = stop + 5 * Math.exp(-(s - 0.72) * 6) * Math.sin((s - 0.72) * 34);
        else if (s > 1.5 && s <= 2.3) el = lerp(stop, 52, seg(s, 1.5, 2.3));
        else if (s > 2.3) el = lerp(52, 128, seg(s, 2.3, 3.4));
        place(el, s > 0.72 && s < 1.6 ? 1 : 0);
      },
      scroll(p) {
        const drop = lin(p, 0.2, 0.34);
        const y = drop < 0.7 ? lerp(-40, 158, (drop / 0.7) ** 2) : 158 - Math.sin(((drop - 0.7) / 0.3) * Math.PI) * 16;
        k.pill.setAttribute('transform', `translate(230 ${f1(y)}) scale(${lerp(1.5, 1.2, drop).toFixed(2)})`);
        show(k.pill, drop > 0 ? 1 : 0);
        show(k.dose, seg(p, 0.32, 0.38));
        show(k.after, seg(p, 0.32, 0.4));
        SPAS.forEach(([, v], i) => {
          const q = lin(p, when[i], when[i] + 0.17);
          k[`tip${i}`].setAttribute('transform', `translate(0 ${f1(lerp(94, depthY(v), q))})`);
          show(k[`tip${i}`], q > 0 ? 1 : 0);
          show(k[`hit${i}`], q >= 1 ? 1 : 0);
          show(k[`score${i}`], q >= 1 ? 1 : 0.25);
        });
        show(k.gain, seg(p, 0.82, 0.88));
        k.note.textContent = p > 0.9 ? 'Same score every time' : '';
        if (p >= 1 && !moving) place(70, 1); // without motion: the moment it catches
      },
    };
  },
};

/* ══ Measure 3. Force direction — Bae 2026 (JNER), Fig. 4 ════════════════ */
const ERR = [8.8, 7.6, 17.8, 24.5, 46.6, 21.8, 24.3, 11.8];
const [CX, CY, CR] = [198, 262, 122];
// Example pushes; their mean distance from the target equals the measured error
const TRIES = { 0: [-12, 10.5, -7, 8, -9, 6.3], 4: [-61, 52, -34, 58, -45, 40, -49, 33.8] };
const pol = (deg, r) => [CX + r * Math.cos(rad(deg)), CY - r * Math.sin(rad(deg))];
const fan = (d, e, r = CR) => {
  const [a, b] = [pol(d + e, r), pol(d - e, r)];
  return `M${CX} ${CY}L${f1(a[0])} ${f1(a[1])}A${r} ${r} 0 0 1 ${f1(b[0])} ${f1(b[1])}Z`;
};
const arrow = (d, r, c, w = 7) => {
  const s = pol(d, 34);
  const e = pol(d, r - 14);
  const tip = pol(d, r);
  const n = [Math.sin(rad(d)), Math.cos(rad(d))].map((v) => v * w * 1.35);
  const h = pol(d, r - w * 2.4);
  return `<path d="M${f1(s[0])} ${f1(s[1])}L${f1(e[0])} ${f1(e[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M${f1(tip[0])} ${f1(tip[1])}L${f1(h[0] + n[0])} ${f1(h[1] + n[1])}L${f1(h[0] - n[0])} ${f1(h[1] - n[1])}Z" fill="${c}"/>`;
};
/** A right fist seen from the front; the row of fingers lies on y = 0 */
const digit = (a, b, top, low, lean) => {
  const w = b - a;
  const [r, s] = [w * 0.52, w * 0.36];
  return `M${a} ${f1(top + r)}C${a} ${f1(top + r * 0.25)} ${f1(a + w * 0.2)} ${top} ${f1(a + w * 0.5)} ${top}C${f1(b - w * 0.2)} ${top} ${b} ${f1(top + r * 0.25)} ${b} ${f1(top + r)}L${b + lean} ${f1(low - s)}C${b + lean} ${f1(low - s * 0.2)} ${f1(b + lean - w * 0.22)} ${low} ${f1(a + lean + w * 0.5)} ${low}C${f1(a + lean + w * 0.22)} ${low} ${a + lean} ${f1(low - s * 0.2)} ${a + lean} ${f1(low - s)}Z`;
};
const FIST = `<g fill="#fbfcfe" stroke="#3f4d66" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-51 -4C-49 -22 -32 -33 -6 -35C20 -36.500 43 -32 52 -18C59 -6 62 10 57 24C52 40 34 50 8 49C-20 48 -44 36 -50 18Z"/>
    <path d="${digit(-52, -28.5, -19, 20, 1.5)}"/><path d="${digit(-28.5, -2.5, -27, 26, 0.8)}"/><path d="${digit(-2.5, 24.5, -30.5, 28, -0.4)}"/><path d="${digit(24.5, 51, -26, 24, -2)}"/>
    <path d="M50 -8C60 -4 66 8 63 22C59 40 42 53 20 55C6 56 -7 53 -10 45C-13 36 -4 30 8 29C22 28 32 24 38 14C42 7 44 0 50 -8Z"/><path d="M-6 44C-5 37 4 34.500 14 34.500C16 40 14 47 9 50.500C1 51 -5 49 -6 44Z" stroke-width="1.400"/>
    <path d="M36 25C41 28 45 33 47 39M-46 -5C-43 -8 -38 -8 -35 -6M-21 -12C-17 -15 -12 -15 -9 -13M5 -15C9 -18 14 -18 18 -16M32 -11C36 -14 41 -14 44 -12" fill="none" stroke-width="1.400" stroke-opacity="0.5"/></g>`;
const direction = {
  body() {
    const order = [4, 0, 1, 2, 3, 5, 6, 7];
    const fans = order.map((i) => `<path data-k="fan${i}" fill="${i === 4 ? RED : i ? SEC : BLUE}" fill-opacity="${i === 4 ? 0.3 : i ? 0.16 : 0.3}"/>`).join('');
    const goals = ERR.map((e, i) => {
      const [x, y] = pol(i * 45, CR);
      return `<g data-k="goal${i}"><path d="M${f1(pol(i * 45, 44)[0])} ${f1(pol(i * 45, 44)[1])}L${f1(x)} ${f1(y)}" stroke="${INK}" stroke-width="1.600" stroke-dasharray="4 4"/><circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="${f1(x)}" cy="${f1(y)}" r="2.500" fill="${INK}"/></g>`;
    }).join('');
    const vals = ERR.map((e, i) => {
      if (i === 0 || i === 4) return '';
      const [x, y] = pol(i * 45, CR + 20);
      return t(f1(x), f1(y + (i === 6 ? 2 : 6)), `${e.toFixed(0)}°`, { k: `val${i}`, halo: true, w: 600, size: 16 });
    }).join('');
    return `<defs>${fade('df', 0, 380, 0, 466, [-20, -20, 520, 520])}${fade('dr', 440, 0, 486, 0, [-20, -20, 520, 520])}</defs>
      <g mask="url(#dr)"><g mask="url(#df)">${line(ART.dir.torso, TONE.line, 1.7, TONE.body)}${line(ART.dir.jaw, TONE.line, 1.5)}</g></g>
      <circle cx="${CX}" cy="${CY}" r="${CR}" fill="#fff" fill-opacity="0.5" stroke="#b9c3d1" stroke-width="1.500"/>
      ${fans}${goals}<g data-k="tries0" opacity="0.5"/><g data-k="tries4" opacity="0.5"/><g data-k="now"/>${vals}
      <g transform="translate(${CX - 3} ${CY}) scale(0.84)">${FIST}</g>
      ${t(70, 250, 'Outward', { a: 'end', c: INK, halo: true, w: 600, size: 16, k: 'lo' })}${t(332, 250, 'Inward', { a: 'start', c: INK, halo: true, w: 600, size: 16 })}
      ${t(CX, 106, 'Up', { c: INK, halo: true })}${t(CX, 432, 'Down', { c: INK, halo: true })}
      ${t(0, 24, '', { a: 'start', size: 19, w: 600, c: INK, k: 'ask', halo: true })}${t(0, 70, '', { a: 'start', size: 44, w: 700, k: 'got' })}
      ${t(480, 442, '', { a: 'end', size: 19, w: 700, c: RED, k: 'end1', halo: true })}${t(480, 464, '', { a: 'end', size: 16, k: 'end2', halo: true })}`;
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
          k.now.innerHTML = q > 0.1 && x < all.length ? arrow(live * 45 + all[i], lerp(52, CR - 2, Math.sin((Math.PI / 2) * clamp(u * 1.600))), live ? RED : BLUE) : '';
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

/* ══ Build 3. VR game and the brain — Bae & Park 2023 ════════════════════
   Fig. 1: headset with an fNIRS cap, buzzers on the wrists; targets fly from
   the generator to the player's hands. A matching gesture takes the target's
   colour and the target bursts into cubes; any other gesture does nothing.
   Fig. 4a: where oxygen-rich blood rose, group mean of the healthy group. */
const GEST = ['Open hand', 'Medium wrap', 'Lateral pinch'];
const CUBES = Array.from({ length: 16 }, (_, i) => [((i * 137.5) % 360) - 90, 26 + ((i * 29) % 46), 7 + ((i * 7) % 8)]);
const IDLE = ['#a9c8f5', '#5f8fd6']; // the player's hands in the game
/* hand, target, does the gesture match */
const ROUNDS = [
  [1, 2, false],
  [1, 0, true],
  [0, 1, true],
  [1, 2, true],
];
const HANDS = [
  [286, 214, -1],
  [476, 214, 1],
];
const GEN = [
  [360, 46],
  [402, 46],
];
const V_ = ART.vrp;
const headset = () => {
  const [ex, ey] = V_.pts.eye;
  const [tx, ty] = V_.pts.top;
  const [ox, oy] = V_.pts.occ;
  const [wx, wy] = V_.pts.W;
  return `<g mask="url(#vf)">${line(V_.torso, TONE.line, 1.7, TONE.body)}</g>${line(V_.arm, 'none', 0, TONE.body)}${line(V_.armline, TONE.line, 1.7)}
    <path d="M${ex - 6} ${ey - 24}C${tx + 26} ${ty - 6} ${tx - 24} ${ty - 8} ${ox - 1} ${oy - 4}L${ox + 1} ${oy + 9}C${ox + 14} ${oy + 2} ${ex - 34} ${ey - 10} ${ex - 6} ${ey - 10}Z" fill="#414b5c"/>
    ${[[-30, -29], [-16, -36], [-1, -38], [14, -35], [-36, -14], [-20, -22], [-4, -25], [11, -23]].map(([a, b]) => `<rect x="${f1(tx + a - 1)}" y="${f1(ty + 33 + b - 4)}" width="7" height="9" rx="2" fill="#2b3341" stroke="#7b8494" stroke-width="1"/>`).join('')}
    <path d="M${ox + 2} ${oy + 12}Q${ex - 34} ${ey - 2} ${ex - 4} ${ey - 5}" fill="none" stroke="${INK}" stroke-width="5"/><rect x="${ex - 7}" y="${ey - 15}" width="29" height="26" rx="8" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M${ex + 15} ${ey - 9}v14" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    <rect x="-7" y="-9" width="14" height="18" rx="4" transform="translate(${wx - 4} ${wy}) rotate(4)" fill="#414b5c"/>
    <g data-k="buzz" fill="none" stroke="${RED}" stroke-width="2.600" stroke-linecap="round"><path d="M${wx - 16} ${wy - 17}q12 -7 24 0M${wx - 20} ${wy - 25}q16 -9 32 0M${wx - 16} ${wy + 17}q12 7 24 0M${wx - 20} ${wy + 25}q16 9 32 0"/></g>`;
};
const activity = (name, w, h, k) => `<image data-k="${k}" href="assets/figures/map-${name}.webp" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/>`;
const gestures = {
  body() {
    const floor = [218, 262, 306, 350, 392, 434, 478, 522, 556].map((x) => `M${f1(381 + (x - 381) * 0.36)} 118L${x} 262`).join('');
    const rows = [128, 142, 162, 190, 230].map((y) => {
      const k = lerp(0.36, 1.05, (y - 118) / 144);
      return `M${f1(381 - 178 * k)} ${y}H${f1(381 + 178 * k)}`;
    }).join('');
    const hand = (i) => `<g data-k="p${i}">${flatHand(ART.vr[0][0], `ph${i}`, IDLE)}</g>`;
    return `<defs><clipPath id="vw"><rect x="206" y="6" width="350" height="258" rx="20"/></clipPath>${fade('vf', 0, 168, 0, 252, [-20, -20, 300, 300])}</defs>
      <path d="M96 68L212 12V258L96 78Z" fill="${BLUE}" fill-opacity="0.08"/>
      <g transform="translate(-6 26) scale(0.92)">${headset()}</g>
      <g clip-path="url(#vw)"><rect x="206" y="6" width="350" height="258" fill="#1a2130"/><path d="M317 20H445V118H317Z" fill="#222b3d"/><path d="M206 6L317 20M556 6L445 20M206 200L317 118M556 200L445 118M317 20H445V118H317Z" fill="none" stroke="#35415a" stroke-width="1.500"/>
        <path d="${floor}${rows}" fill="none" stroke="#2e394f" stroke-width="1.300"/>
        <circle cx="${GEN[0][0]}" cy="${GEN[0][1]}" r="13" fill="${VIVID[1][0]}" fill-opacity="0.55"/><circle cx="${GEN[1][0]}" cy="${GEN[1][1]}" r="13" fill="${VIVID[0][0]}" fill-opacity="0.55"/>
        ${hand(0)}${hand(1)}
        <g data-k="tg">${flatHand(ART.vr[0][9], 'tgh', VIVID[0])}</g><g data-k="cubes">${CUBES.map(() => '<rect/>').join('')}</g></g>
      <rect x="206" y="6" width="350" height="258" rx="20" fill="none" stroke="${INK}" stroke-width="3"/>
      ${t(556, 292, 'What the player sees in the headset', { a: 'end', size: 15 })}
      ${t(0, 326, '', { a: 'start', size: 19, w: 700, c: INK, k: 'say' })}
      <path d="M0 346H556" stroke="${GRID}" stroke-width="1.500"/>
      ${t(0, 378, TYPE > 1 ? 'Brain activity' : 'Brain activity while playing', { a: 'start', c: INK, w: 600 })}
      ${scale(556, 378, 112, 'cb2')}
      <g transform="translate(92 474) scale(0.9)">${brain(ART.brainL, '', activity('left', 200, 150, 'm0'))}</g><g transform="translate(278 474) scale(0.9)">${brain(ART.brainT, '', activity('top', 170, 200, 'm1'))}</g><g transform="translate(464 474) scale(0.9)">${brain(ART.brainR, '', activity('right', 200, 150, 'm2'))}</g>
      ${t(92, 584, 'Left')}${t(278, 584, 'Top')}${t(464, 584, 'Right')}
      ${t(278, 616, 'Movement, touch and attention areas work together', { c: '#a3341f', w: 600, k: 'tags' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const cubes = [...k.cubes.children];
    const mixes = VIVID.map((v) => [mixer(IDLE[0], v[0]), mixer(IDLE[1], v[2])]);
    const last = {};
    const N = ROUNDS.length;
    const shape = (el, p, colour) => {
      if (last[el] !== p) {
        last[el] = p;
        k[`${el}-f`].setAttribute('d', p[0]);
        k[`${el}-l`].setAttribute('d', p[2]);
      }
      if (colour) {
        k[`${el}-f`].setAttribute('fill', colour[0]);
        k[`${el}-l`].setAttribute('fill', colour[1]);
      }
    };
    return {
      scroll(p) {
        const i = Math.min(N - 1, Math.floor((p / 0.92) * N * 0.9999));
        const q = clamp((p / 0.92) * N - i);
        const [side, want, match] = ROUNDS[i];
        const fr = ART.vr[want];
        const known = match ? seg(q, 0.34, 0.46) : 0;
        const burst = match ? lin(q, 0.72, 1) : 0;
        [0, 1].forEach((h) => {
          const [x, y, m] = HANDS[h];
          const mine = h === side;
          // a wrong gesture: the hand opens while the target is a pinch
          const pose = !mine ? ART.vr[0][2] : match ? fr[Math.round(lin(q, 0.1, 0.42) * (1 - seg(q, 0.94, 1) * 0.5) * (fr.length - 1))] : ART.vr[0][Math.round(lerp(2, 9, lin(q, 0.15, 0.5)))];
          shape(`ph${h}`, pose, mine && known > 0 ? mixes[want].map((f) => f(known)) : IDLE);
          k[`p${h}`].setAttribute('transform', `translate(${x} ${f1(y - (mine && match ? 8 * Math.sin(Math.PI * lin(q, 0.6, 0.86)) : 0))}) scale(${0.78 * m} 0.78)`);
        });
        const [x, y, m] = HANDS[side];
        const fly = match ? lin(q, 0.04, 0.72) : lin(q, 0.04, 0.95);
        const e = fly ** 1.9;
        const past = match ? 1 : 1.5; // a miss sails on past the hand
        const [gx, gy] = GEN[side];
        shape('tgh', fr[fr.length - 1], [VIVID[want][0], '#fff']);
        const s = lerp(0.1, 0.52, e * past);
        k.tg.setAttribute('transform', `translate(${f1(lerp(gx, x + (match ? 0 : 58), e * past))} ${f1(lerp(gy, y - 58, e * past))}) scale(${(s * m).toFixed(3)} ${s.toFixed(3)})`);
        show(k.tg, q > 0.04 && burst === 0 ? (match ? 1 : 1 - seg(q, 0.86, 0.98)) : 0);
        const g = 1 - (1 - burst) ** 2;
        cubes.forEach((r, n) => {
          const [a, far, size] = CUBES[n];
          const [cx, cy] = [x + Math.cos(rad(a)) * far * (0.3 + g), y - 52 + Math.sin(rad(a)) * far * (0.3 + g)];
          set(r, { x: f1(cx - size / 2), y: f1(cy - size / 2), width: size, height: size, fill: n % 3 ? VIVID[want][0] : '#fff', transform: `rotate(${f1(a + g * 120)} ${f1(cx)} ${f1(cy)})` });
          r.style.opacity = burst > 0 ? 1 - burst ** 2 : 0;
        });
        show(k.buzz, burst > 0 && burst < 0.85 ? 1 : 0);
        k.buzz.setAttribute('transform', `translate(${f1(burst > 0 ? Math.sin(burst * 60) * 1.5 : 0)} 0)`);
        const hitNow = match && q > 0.7;
        k.say.textContent = p >= 0.99 ? 'Match the gesture and the target bursts' : match ? (hitNow ? 'It bursts, and the wrist buzzes' : `Matching gesture: ${GEST[want].toLowerCase()}`) : q > 0.5 ? 'Wrong gesture: nothing happens' : 'The target asks for a lateral pinch';
        k.say.setAttribute('fill', hitNow ? VIVID[want][1] : INK);
        const done = i + (match ? seg(q, 0.7, 0.95) : 0) - 1;
        ['m0', 'm1', 'm2'].forEach((n) => show(k[n], clamp(0.06 + done * 0.34)));
        show(k.tags, seg(p, 0.92, 0.98));
      },
    };
  },
};

/* ══ Journey: a small walker crosses the map ═════════════════════════════
   On foot within a country, by plane over the sea. */
const STOPS = [
  ['Kusatsu', 'Ritsumeikan University', '2011'],
  ['Osaka', 'Osaka University', '2013'],
  ['Daegu', 'DGIST', '2015'],
  ['Daejeon', 'KAIST', '2021'],
  ['Chicago', 'Northwestern University', '2023'],
];
const FLY = [false, true, false, true];
const MAPS = {
  wide: { asia: [1.12, 6, 34], us: [1, 606, 40], mid: [560, -46], size: [18, 15], box: [1080, 392], fades: [[452, 0, 526, 0, 0], [646, 0, 712, 0, 1]], me: 1.5 },
  phone: { asia: [0.727, 0, 6], us: [0.6, 62, 246], mid: [20, 300], size: [14.5, 12.5], box: [342, 446], fades: null, me: 1.1 },
};
/* name offsets: x, y, side */
const NAMES = {
  wide: [[22, -24, 'start'], [-4, 32, 'middle'], [18, 12, 'start'], [16, -22, 'start'], [0, 34, 'middle']],
  phone: [[72, -60, 'end'], [-6, 28, 'middle'], [13, 8, 'start'], [12, -18, 'start'], [0, 30, 'middle']],
};
const LANDS = {
  wide: [['South Korea', 8, 356], ['Japan', 330, 356], ['United States', 716, 196]],
  phone: [['South Korea', 2, 214], ['Japan', 206, 214], ['United States', 122, 408]],
};
/* the walker, feet at 0,0 */
const WALKER = `<g data-k="me"><g data-k="man" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g stroke="#fff" stroke-width="9"><path data-k="w0"/><circle cy="-29" r="3.500" fill="#fff"/></g>
    <g stroke="${BLUE}" stroke-width="4.600"><path data-k="w1"/></g><path d="M0 -20V-12" stroke="${BLUE}" stroke-width="8.500"/><circle cy="-29" r="5.600" fill="${BLUE}"/></g>
    <path data-k="plane" d="M17 0C17 -2.600 13 -3.400 9 -3.400H4.500L-4 -15.500H-8L-3.600 -3.400H-10L-13.500 -7.500H-16.500L-14.600 0L-16.500 7.500H-13.500L-10 3.400H-3.600L-8 15.500H-4L4.500 3.400H9C13 3.400 17 2.600 17 0Z" fill="${BLUE}" stroke="#fff" stroke-width="2.500" paint-order="stroke" stroke-linejoin="round"/></g>`;
const stride = (a) => {
  const [s, c] = [Math.sin(a) * 6.5, Math.cos(a)];
  const lift = (v) => Math.max(0, v) * 2.6;
  return `M0 -12L${f1(s)} ${f1(-lift(c))}M0 -12L${f1(-s)} ${f1(-lift(-c))}M0 -20L${f1(-s * 0.9)} -12.500M0 -20L${f1(s * 0.9)} -12.500`;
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
      return `${defs}<g mask="url(#ma-${kind})">${land(ART.map.asia, M.asia)}</g><g mask="url(#mu-${kind})">${land(ART.map.us, M.us)}</g>
        ${LANDS[kind].map(([name, x, y]) => t(x, y, name, { a: 'start', size: s1 + 1, w: 600, c: '#7a8ca6', halo: name !== 'United States', fixed: true })).join('')}
        ${legs.map((d, i) => `<path data-k="leg${i}" pathLength="1" d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.500" stroke-linecap="round"/>`).join('')}
        ${pts.map(([x, y], i) => `<circle data-k="stop${i}" cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#fff" stroke="${BLUE}" stroke-width="3"/>`).join('')}${WALKER}
        ${pts
          .map(([x, y], i) => {
            const [dx, dy, a] = NAMES[kind][i];
            const style = `text-anchor="${a}" paint-order="stroke" stroke="#fff" stroke-width="4.500" stroke-linejoin="round"`;
            return `<g data-k="name${i}"><text x="${f1(x + dx)}" y="${f1(y + dy)}" font-size="${s1}" font-weight="700" fill="${INK}" ${style}>${STOPS[i][0]} <tspan fill="${BLUE}" font-weight="600">${STOPS[i][2]}</tspan></text><text x="${f1(x + dx)}" y="${f1(y + dy + s1 * 1.12)}" font-size="${s2}" font-weight="500" fill="${SEC}" ${style}>${STOPS[i][1]}</text></g>`;
          })
          .join('')}`;
    },
    init(svg) {
      const k = parts(svg);
      const at_ = legs.map((_, i) => along(k[`leg${i}`]));
      const long = legs.map((_, i) => k[`leg${i}`].getTotalLength());
      return {
        scroll(p) {
          // time for each leg: a walk, a flight, a walk, the long flight
          const cut = [0.06, 0.24, 0.48, 0.66, 0.96];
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
          show(k.man, 1 - air);
          k.man.setAttribute('transform', `translate(0 -4) scale(${face * lerp(1, 0.5, air)} ${lerp(1, 0.5, air)})`);
          const d = stride(steps ? steps : 0.35);
          k.w0.setAttribute('d', d);
          k.w1.setAttribute('d', d);
          show(k.plane, air);
          k.plane.setAttribute('transform', `rotate(${f1(turn)}) scale(${lerp(0.6, 1.25, air).toFixed(2)})`);
          pts.forEach((_, i) => {
            const v = i === 0 ? 1 : 0.3 + 0.7 * seg(p, cut[i] - 0.05, cut[i]);
            show(k[`stop${i}`], v);
            show(k[`name${i}`], v);
          });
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
      import('./figures3d.js?v=20261222h')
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
  speed: solid('speed', true),
  mapWide: mapScene('wide'),
  mapPhone: mapScene('phone'),
};
