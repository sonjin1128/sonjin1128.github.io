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
import { ART } from '../data/art.js?v=20261223c';
import {
  INK, SEC, MUTED, GRID, BLUE, RED, GREEN, BRAIN, VIVID, TONE,
  clamp, seg, lin, lerp, rad, f1, esc, set, show, poly, parts, t, TYPE, wrap180, mixer, line, layers, brain, scale, fade, along, draw, player,
} from './draw.js?v=20261223c';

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
const loopArt = (id) => `<defs>${fade(`lf${id}`, 0, 560, 0, 640, [-10, -10, 1100, 660])}${fade(`lr${id}`, id === 'w' ? 680 : 770, 0, id === 'w' ? 800 : 905, 0, [-10, -10, 1100, 660])}</defs>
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
  const keys = Object.fromEntries([...(svg.parentElement?.querySelectorAll('.loop-key li') || [])].map((li) => [li.dataset.line, li]));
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
      // the key beside the picture lights up line by line
      Object.entries({ out: go > 0.02, back: ret > 0.02, reflex: reflex > 0.1 }).forEach(([n, v]) => keys[n]?.classList.toggle('is-on', v));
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
   that begins just past the elbow crease; a linear motor on a stage presses its
   tip on the biceps tendon in that crease, then taps. No reflex until 13.8 mm,
   as in Bae 2025, Fig. 3. The signals are schematic. Scrolling picks the depth;
   each depth then plays as one short clip. */
const T_ = ART.tap;
const TAPS = [
  [0, 0],
  [4, 0],
  [8, 0],
  [12, 0],
  [16, 0.55],
  [20, 1],
];
const START = 13.8;
const TIP = [224, 327]; // the elbow crease
const TILT = 48; // degrees above the forearm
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
/** Colours of the tapper's parts: body, shade, dark side, line */
const METAL = ['#ffffff', '#e4eaf2', '#cbd5e2', INK];
const STEEL = ['#eef2f8', '#d3dce8', '#b4c0d0', INK];
const TAPPER = {
  fix: { stage: METAL, micro: STEEL },
  rod: { neck: METAL, sensor: ['#a5ddd3', '#8ecfc3', '#6fb8aa', INK], head: ['#59667a', '#414b5c', '#2b3341', INK] },
  mot: { carr: STEEL, flange: ['#cfdbee', '#afc0dc', '#8ea4c6', INK], stator: METAL },
};
const tapperPart = (g) => `<g data-k="${g}">${Object.entries(TAPPER[g]).map(([n, c]) => layers(ART.tapper[g][n], c)).join('')}</g>`;
/* one clip, in seconds: press in, tap, up the nerve, through the cord, back, contract */
const BEAT = { press: [0.05, 0.6], tap: [0.75, 0.87], up: [0.87, 1.3], in: [1.3, 1.62], out: [1.62, 1.82], down: [1.82, 2.1], pull: [2.1, 2.35], ease: [2.75, 3.3] };
const CLIP = [2.3, 3.4]; // without and with a reflex
const EMG = [10, 550, 538]; // left, right, baseline of the recording
const EMG_TAP = 96;
const EMG_REF = 372;
const stepX = (i) => 40 + i * 94;
const STEP_Y = 625; // the row of depths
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
      ${TAPS.map(([m]) => `<path d="M134 ${f1(44 + m * 4.6)}H141" stroke="${SEC}" stroke-width="1.500"/>${t(145, f1(49 + m * 4.6), m, { a: 'start', size: 13.500, fixed: true })}`).join('')}
      <path data-k="ptr" d="M130 0L121 -5V5Z" fill="${INK}"/>
      ${t(12, 24, 'Skin', { a: 'start', size: 16 })}${t(12, 133, 'Tendon', { a: 'start', size: 16, halo: true })}${t(12, 166, 'Bone', { a: 'start', size: 16, halo: true })}${t(164, 24, 'mm', { a: 'end', size: 14 })}
    </g>`;
    const [cx, cy] = T_.cordpt;
    const [x0, x1, y0] = EMG;
    const key = (y, c, k, a, b) => `<g data-k="${k}"><path d="M8 ${y - 5}H34" stroke="${c}" stroke-width="4" stroke-linecap="round"/><text x="44" y="${y}" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}"><tspan font-weight="700" fill="${c}">${a}</tspan> ${b}</text></g>`;
    return `<defs>${fade('tf', 0, 372, 0, 424, [-10, -10, 580, 520])}</defs>
      ${mannequin(T_, 'tf')}${line(T_.arm, 'none', 0, TONE.body)}${line(T_.spine, TONE.boneL, 1, TONE.bone)}${line(T_.cns, TONE.cordL, 1.1, TONE.cord)}</g>
      <rect x="336" y="262" width="10" height="128" fill="#fff" stroke="${INK}" stroke-width="1.500"/><rect x="329" y="256" width="24" height="16" rx="4" fill="#414b5c" stroke="${INK}" stroke-width="1.500"/>
      ${line(T_.armline, TONE.line, 1.6)}<path data-k="dent" fill="#fff"/><path data-k="dentl" fill="none" stroke="${TONE.line}" stroke-width="1.600" stroke-linecap="round"/>
      ${line(T_.bones, TONE.boneL, 1, TONE.bone)}${T_.muscles.map(([d, f]) => line(d, TONE.musL, 0.9, TONE.mus) + line(f, TONE.musL, 0.6)).join('')}${line(T_.main, TONE.nerve, 1.5)}
      ${line(T_.tprox, TONE.tenL, 1.1, TONE.ten)}<path data-k="tendA" fill="none" stroke="${TONE.tenL}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path data-k="tendB" fill="none" stroke="${TONE.ten}" stroke-width="4.800" stroke-linecap="round" stroke-linejoin="round"/>
      <g data-k="bi">${line(T_.belly, TONE.biL, 1.5, TONE.bi)}${line(T_.bfib, TONE.biL, 0.9, 'none', 'stroke-opacity="0.7"')}</g>
      <path data-k="up" pathLength="1" d="${T_.nerve}" fill="none" stroke="${GREEN}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><path data-k="down" pathLength="1" d="${T_.nerve2}" fill="none" stroke="${BLUE}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="#dff3e6" stroke="${GREEN}" stroke-width="1.800"><rect x="-6" y="-4" width="12" height="7" rx="2.500" transform="translate(188 259) rotate(60)"/><rect x="-6" y="-4" width="12" height="7" rx="2.500" transform="translate(197 275) rotate(62)"/></g>
      <g transform="translate(${TIP[0]} ${TIP[1]})">${tapperPart('fix')}</g>
      ${line(T_.cast, '#1f3f7a', 1.6, '#5f8bd8')}${line(T_.rims, '#8fa0b8', 1.3, '#fff')}
      <g stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"><rect x="222" y="386" width="262" height="8" rx="2" fill="#fff"/><rect x="376" y="312" width="17" height="75" rx="5" fill="#8ecfc3"/><rect x="378" y="303" width="13" height="10" rx="2.500" fill="#414b5c"/></g>
      <g transform="translate(${TIP[0]} ${TIP[1]})">${tapperPart('rod')}${tapperPart('mot')}</g>
      <path d="M${f1(cx + 8)} ${f1(cy)}H206" fill="none" stroke="#8a93a3" stroke-width="1.500"/><circle cx="${f1(cx)}" cy="${f1(cy)}" r="8.500" fill="none" stroke="#5b6470" stroke-width="1.800"/>
      <circle data-k="sig" r="6" stroke="#fff" stroke-width="2.500"/>
      ${cordBox}${zoom}
      ${t(330, 358, 'Cast', { c: '#fff', w: 600, size: 16 })}${t(392, 204, 'Linear motor', { a: 'start' })}
      ${t(552, 258, '', { a: 'end', size: 26, w: 700, c: INK, k: 'mm' })}${t(552, 284, '', { a: 'end', size: 19, w: 700, k: 'say' })}
      ${key(425, GREEN, 'kup', 'Stretch signal', 'from the muscle, up to the spinal cord')}${key(449, BLUE, 'kdown', 'Answer', 'from the spinal cord, back to the muscle')}
      ${t(x0, 479, 'EMG, the electrical signal of the biceps', { a: 'start', size: 15.500 })}
      <path d="M${x0} ${y0}H${x1}" stroke="${GRID}" stroke-width="1.500"/><g data-k="tapped"><path d="M${EMG_TAP} ${y0 - 36}V${y0 + 36}" stroke="${INK}" stroke-width="1.500" stroke-dasharray="3 4"/>${t(EMG_TAP + 7, y0 - 23, 'tap', { a: 'start', size: 15, c: INK, w: 600 })}</g>
      <path data-k="emg" fill="none" stroke-width="2.500" stroke-linejoin="round" stroke-linecap="round"/><g data-k="burst">${t(EMG_REF + 56, y0 - 24, 'reflex', { a: 'start', size: 17, c: RED, w: 700 })}</g>
      <path d="M${stepX(0)} ${STEP_Y}H${stepX(5)}" stroke="${GRID}" stroke-width="3"/><path d="M${f1(stepX(START / 4))} ${STEP_Y - 11}V${STEP_Y + 11}" stroke="${RED}" stroke-width="2" stroke-dasharray="3 3"/>${t(f1(stepX(START / 4)), STEP_Y - 18, 'the reflex starts here', { size: 14, c: RED, w: 600 })}
      ${TAPS.map(([mm], i) => `<circle data-k="c${i}" cx="${stepX(i)}" cy="${STEP_Y}" r="8" stroke-width="2.500"/>${t(stepX(i), STEP_Y + 30, i === 5 ? `${mm} mm` : mm, { size: 16, k: `w${i}` })}`).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const [upAt, downAt, cinAt, coutAt] = [along(k.up), along(k.down), along(k.cin), along(k.cout)];
    const [, low] = T_.bax; // lower end of the belly
    const [x0, x1, y0] = EMG;
    // the recording for each depth: quiet, a blip at the tap, and a burst if the reflex fires
    const wave = TAPS.map(([, r], n) => {
      const out = [];
      for (let x = x0; x <= x1; x += 2) {
        const hum = 1.1 * Math.sin(x * 1.7 + n) * Math.sin(x * 0.63 + 2 * n);
        const blip = 8 * Math.exp(-(((x - EMG_TAP - 5) / 4) ** 2)) * Math.sin((x - EMG_TAP) * 0.9);
        const env = 55 * r ** 0.7 * Math.exp(-(((x - EMG_REF) / 30) ** 2));
        out.push([x, y0 + hum + blip + env * Math.sin(x * 0.92) * (0.72 + 0.28 * Math.sin(x * 0.37))]);
      }
      return out;
    });
    let level = -1; // which depth is shown
    let from = 0; // the depth the tip comes from
    let now = 0; // the depth it has reached

    function render(s) {
      const [mm, r] = level < 0 ? [0, 0] : TAPS[level];
      const q = ([a, b]) => (level < 0 ? 0 : lin(s, a, b));
      const depth = lerp(from, mm, level < 0 ? 1 : seg(s, ...BEAT.press));
      now = depth;
      const hit = Math.sin(Math.PI * q(BEAT.tap)) ** 2; // the quick tap
      const [up, cin] = [q(BEAT.up), q(BEAT.in)];
      const [cout, down] = r ? [q(BEAT.out), q(BEAT.down)] : [0, 0];
      const pull = r ? Math.sin((Math.PI / 2) * q(BEAT.pull)) * (1 - 0.85 * seg(s, ...BEAT.ease)) * lerp(0.6, 1, r) : 0;
      const wait = level < 0 ? 8 : 0; // before the first tap the tip waits above the skin
      const d = depth * PX_MM + hit * 3.5 - pull * 5 - wait;
      const push = depth * PX_MM - wait;
      k.mot.setAttribute('transform', `translate(${f1(PUSH[0] * push)} ${f1(PUSH[1] * push)})`);
      k.rod.setAttribute('transform', `translate(${f1(PUSH[0] * d)} ${f1(PUSH[1] * d)})`);
      const end = [TIP[0] + PUSH[0] * Math.max(0, d), TIP[1] + PUSH[1] * Math.max(0, d)]; // where the skin meets the tip

      // the skin gives way under the tip
      const dl = `M213 324Q${f1(lerp(214, end[0] - 4, 0.7))} ${f1(end[1] - 3)} ${f1(end[0])} ${f1(end[1])}Q${f1(end[0] + 7)} ${f1(end[1] - 1)} 241 325`;
      k.dentl.setAttribute('d', dl);
      k.dent.setAttribute('d', `${dl}L241 314L212 312Z`);

      // muscle to forearm: the tendon bends around the tip
      k.bi.setAttribute('transform', contract([low, T_.bax[0]], pull, 0.15, 0.05));
      const a = [lerp(low[0], T_.bax[0][0], 0.05 * pull) - 2, lerp(low[1], T_.bax[0][1], 0.05 * pull) - 3];
      const at = [end[0] + PUSH[0] * 3.5, end[1] + PUSH[1] * 3.5];
      const sag = clamp((d - 1) / 5);
      const mid = [lerp(226, at[0], sag), lerp(340, Math.max(340, at[1]), sag)];
      const cord = `M${f1(a[0])} ${f1(a[1])}Q${f1(mid[0] - 3)} ${f1(mid[1] - 2)} ${f1(mid[0])} ${f1(mid[1])}Q${f1(mid[0] + 5)} ${f1(mid[1] + 3)} 256 354`;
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
      k.flash.setAttribute('opacity', f1(r ? 0.3 * Math.sin(Math.PI * lin(s, 1.55, 1.95)) : 0));
      show(k.kup, up > 0 ? 1 : 0.4);
      show(k.kdown, down > 0 ? 1 : 0.4);

      // Zoom window, true to scale
      const z = 44 + depth * 4.6 + hit * 5 - pull * 9 - (level < 0 ? 26 : 0);
      k.headz.setAttribute('transform', `translate(0 ${f1(z)})`);
      const zs = Math.max(44.5, z);
      const dent = (o) => {
        const m = f1(lerp(44, zs, 0.6) + o);
        return `M-6 ${44 + o}C30 ${44 + o} 54 ${44 + o} 60 ${m}C63 ${f1(zs - Math.min(5, zs - 44) + o)} 67 ${f1(zs + o)} 77 ${f1(zs + o)}S91 ${f1(zs - Math.min(5, zs - 44) + o)} 94 ${m}C100 ${44 + o} 122 ${44 + o} 176 ${44 + o}`;
      };
      k.skin.setAttribute('d', dent(0));
      k.fat.setAttribute('d', dent(5));
      k.flesh.setAttribute('d', `${dent(0)}V190H-6Z`);
      const tz = Math.max(104 - pull * 7, zs + 13);
      const run = (o) => `M-6 ${104 + o}C30 ${104 + o} 56 ${f1(tz + o)} 77 ${f1(tz + o)}S124 ${104 + o} 176 ${104 + o}`;
      k.cordz.setAttribute('d', run(0));
      k.tendz.setAttribute('d', run(0));
      k.fib1.setAttribute('d', run(-2.5));
      k.fib2.setAttribute('d', run(2.5));
      k.ptr.setAttribute('transform', `translate(0 ${f1(44 + depth * 4.6)})`);

      k.mm.textContent = `${depth.toFixed(0)} mm deep`;
      const fired = r && s > BEAT.pull[0] + 0.05;
      const quiet = level >= 0 && !r && s > 1.75;
      k.say.textContent = fired ? 'Reflex' : quiet ? 'No reflex' : '';
      k.say.setAttribute('fill', fired ? RED : MUTED);

      // The recording runs from the tap on
      const x = level < 0 ? 0 : s < BEAT.tap[1] ? lerp(x0, EMG_TAP + 14, lin(s, 0.05, BEAT.tap[1])) : s < BEAT.pull[0] ? lerp(EMG_TAP + 14, EMG_REF - 68, lin(s, BEAT.tap[1], BEAT.pull[0])) : lerp(EMG_REF - 68, x1, lin(s, BEAT.pull[0], r ? 3 : 2.3));
      const n = Math.max(0, Math.round((x - x0) / 2));
      const w = wave[Math.max(0, level)];
      k.emg.setAttribute('d', n > 1 ? poly(w.slice(0, n + 1)) : '');
      k.emg.setAttribute('stroke', r && s > BEAT.pull[0] ? RED : INK);
      show(k.tapped, x > EMG_TAP ? 1 : 0);
      show(k.burst, fired ? 1 : 0);
      TAPS.forEach(([, v], j) => {
        const here = j === level;
        const past = j < level || (here && s > (v ? BEAT.pull[0] : 1.75));
        set(k[`c${j}`], { fill: past ? (v ? RED : '#8a93a3') : '#fff', stroke: here ? INK : past ? (v ? RED : '#8a93a3') : '#b9c3d1', r: here ? 10 : 7 });
        set(k[`w${j}`], { fill: here ? INK : j < level ? SEC : '#98a1af', 'font-weight': here ? 700 : 500 });
      });
    }
    const clip = player(render);
    render(0);
    return {
      scroll(p) {
        const next = p <= 0.004 ? -1 : Math.min(TAPS.length - 1, Math.floor(p * TAPS.length * 0.9999));
        if (next === level) return;
        from = now;
        level = next;
        if (level < 0) clip.end(0);
        else clip.play(CLIP[TAPS[level][1] ? 1 : 0]);
      },
      clip: (s) => clip.end(s),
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
/* The therapist: blue gloves and white cuffs that fade out. Drawn around a limb that
   runs along x, with the hand coming from below; 100 units are 10 cm */
const GLOVE = ['#bcd3f5', '#a3c0ec', '#86a9e0', '#2b4a83'];
const CUFF = ['#ffffff', '#e6ecf5', '#dbe3ee', '#3c4a63'];
const cuffFade = CUFF.map((c, i) => `<linearGradient id="ck${i}" gradientUnits="userSpaceOnUse" x1="0" y1="122" x2="0" y2="186"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('');
const gloved = ([hand, cuff]) => layers(hand, GLOVE) + layers(cuff, CUFF.map((_, i) => `url(#ck${i})`));
const depth = {
  body() {
    let b = '';
    [4, 8, 12, 16, 20].forEach((mm) => {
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
      ${t(0, 368, 'Clinical score,', { a: 'start', size: 15, c: INK, w: 600 })}${t(0, 388, 'judged by hand', { a: 'start', size: 15, c: INK, w: 600 })}
      <g transform="translate(34 396) scale(0.92)"><defs>${fade('ex', 0, 66, 0, 16, [-20, -20, 380, 300])}${cuffFade}</defs>
        <g mask="url(#ex)"><path data-k="arm" fill="${TONE.body}" stroke="${TONE.line}" stroke-width="2" stroke-linejoin="round"/><path data-k="belly" fill="${TONE.bi}" stroke="${TONE.biL}" stroke-width="1.600"/></g>
        <g transform="translate(${f1(X_.E[0] - 9)} ${f1(X_.E[1] - 22)}) rotate(70) scale(0.42)">${gloved(ART.hands.elbow)}</g>
        <g data-k="hold">${gloved(ART.hands.wrist)}</g>
        <path data-k="arc" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 7"/>
        <g data-k="catch"><path data-k="mark" stroke="${RED}" stroke-width="4" stroke-linecap="round"/><text data-k="word" font-size="${f1(18 * TYPE)}" font-weight="700" fill="${RED}">catch</text></g></g>
      <text x="348" y="448" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}"><tspan font-weight="700" fill="${GLOVE[3]}">The therapist’s hands:</tspan></text>
      ${t(348, 470, 'one holds the elbow, the', { a: 'start', size: 15.5 })}${t(348, 491, 'other snaps the arm', { a: 'start', size: 15.5 })}<text x="348" y="512" font-size="${f1(15.5 * TYPE)}" font-weight="500" fill="${SEC}">straight until it <tspan data-k="say" font-weight="700" fill="${RED}">catches</tspan></text>
      ${t(348, 548, '', { a: 'start', size: 16, w: 700, c: INK, k: 'note' })}`;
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
      k.hold.setAttribute('transform', `translate(${f1(w[0])} ${f1(w[1])}) rotate(${f1((a * 180) / Math.PI)}) scale(0.42)`);
      const at = (r, q) => `${f1(E[0] + Math.cos(q) * r)} ${f1(E[1] + Math.sin(q) * r)}`;
      const from = Math.atan2(X_.wrist[0][1] - E[1], X_.wrist[0][0] - E[0]);
      k.arc.setAttribute('d', a - from > 0.05 ? `M${at(118, from)}A118 118 0 0 1 ${at(118, Math.min(a, from + rad(62)))}` : '');
      k.mark.setAttribute('d', `M${at(108, from + rad(58))}L${at(130, from + rad(58))}`);
      const [wx, wy] = at(136, from + rad(36)).split(' ');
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
const FIST = ['#ffffff', '#e9eff8', '#d3dfef', '#33425e'];
const FIGURE = [TONE.body, TONE.body, TONE.body, TONE.line]; // the plain person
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
    return `<defs>${fade('df', 0, 330, 0, 402, [-20, -20, 520, 520])}${fade('dr', 446, 0, 484, 0, [-20, -20, 520, 520])}</defs>
      <g mask="url(#dr)"><g mask="url(#df)"><g transform="translate(${CX} ${CY})">${layers(ART.front.body, FIGURE)}</g></g></g>
      <circle cx="${CX}" cy="${CY}" r="${CR}" fill="#fff" fill-opacity="0.5" stroke="#b9c3d1" stroke-width="1.500"/>
      ${fans}${goals}<g data-k="tries0" opacity="0.5"/><g data-k="tries4" opacity="0.5"/><g data-k="now"/>${vals}
      <g transform="translate(${CX - 2} ${CY + 1}) scale(0.56)">${layers(ART.front.fist, FIST)}</g>
      ${t(70, 250, 'Outward', { a: 'end', c: INK, halo: true, w: 600, size: 16, k: 'lo' })}${t(332, 250, 'Inward', { a: 'start', c: INK, halo: true, w: 600, size: 16 })}
      ${t(CX, 106, 'Up', { c: INK, halo: true })}${t(CX, 432, 'Down', { c: INK, halo: true })}
      ${t(0, 24, '', { a: 'start', size: 19, w: 600, c: INK, k: 'ask', halo: true })}${t(0, 70, '', { a: 'start', size: 44, w: 700, k: 'got' })}
      ${t(480, 462, '', { a: 'end', size: 19, w: 700, c: RED, k: 'end1', halo: true })}${t(480, 484, '', { a: 'end', size: 16, k: 'end2', halo: true })}`;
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
   Fig. 4a: where the brain was activated, group mean of the healthy group. */
const GEST = ['Open hand', 'Medium wrap', 'Lateral pinch'];
const FRAMES = ART.gest.map((g, i) => (i ? [ART.gest[0][0], ...g] : g)); // from relaxed to done
const DONE = FRAMES[0].length - 1;
const CUBES = Array.from({ length: 16 }, (_, i) => [((i * 137.5) % 360) - 90, 26 + ((i * 29) % 46), 7 + ((i * 7) % 8)]);
const IDLE = ['#a9c8f5', '#8db2ea', '#2c57a0']; // the player's hands in the game: fill, shade, line
/* hand, target, does the gesture match */
const ROUNDS = [
  [1, 2, false],
  [1, 0, true],
  [0, 1, true],
  [1, 2, true],
];
const ROOM = [236, 6, 320, 258];
const MIDX = ROOM[0] + ROOM[2] / 2;
const HANDS = [
  [MIDX - 78, 224, -1],
  [MIDX + 78, 224, 1],
];
const GEN = [
  [MIDX - 21, 46],
  [MIDX + 21, 46],
];
/* the player: colours of each part, back to front */
const PLAYER = {
  body: FIGURE.slice(0, 3).concat('#93a6c2'),
  cap: ['#3a4659', '#2f3a4c', '#26303f', '#10151d'],
  opt: ['#ffffff', '#d9e1ec', '#bcc8d8', '#10151d'],
  strap: ['#4b586d', '#3f4b5e', '#343f50', '#10151d'],
  gask: ['#2b3341', '#232a36', '#1b212b', INK],
  box: ['#ffffff', '#e6ecf4', '#cdd7e4', INK],
  plate: ['#1c2330', '#161c27', '#10151d', INK],
  band: ['#3a4659', '#2f3a4c', '#26303f', '#10151d'],
  puck: ['#8fb4ea', '#6f9cdd', '#4c7cc4', INK],
};
const PLAYER_AT = [106, 128];
const gameHand = (k) => `<path data-k="${k}-f"/><path data-k="${k}-s"/><path data-k="${k}-l"/><path data-k="${k}-o" fill="none" stroke-width="1.700" stroke-linejoin="round"/>`;
const activity = (name, w, h, k) => `<image data-k="${k}" href="assets/figures/map-${name}.webp" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/>`;
const gestures = {
  body() {
    const [rx, ry, rw, rh] = ROOM;
    const X = (u) => f1(MIDX + u * rw); // across the room, -0.5 … 0.5
    const floor = [-0.46, -0.345, -0.23, -0.115, 0, 0.115, 0.23, 0.345, 0.46].map((u) => `M${X(u * 0.36)} 118L${X(u)} 262`).join('');
    const rows = [128, 142, 162, 190, 230].map((y) => {
      const k = lerp(0.36, 1.05, (y - 118) / 144) * 0.5;
      return `M${X(-k)} ${y}H${X(k)}`;
    }).join('');
    const buzz = (n) => {
      const [x, y] = ART.player.pts[n];
      return `<g data-k="buzz${n}" fill="none" stroke="${RED}" stroke-width="2.400" stroke-linecap="round" transform="translate(${f1(x + 3)} ${f1(y - 15)}) rotate(-8)"><path d="M-7 -4q7 -6 14 0M-12 -10q12 -9 24 0"/></g>`;
    };
    const [px, py] = PLAYER_AT;
    return `<defs><clipPath id="vw"><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="20"/></clipPath>${fade('vf', 0, 86, 0, 138, [-120, -110, 260, 260])}</defs>
      <path d="M${px + 9} ${py - 72}L${rx + 6} 12V258L${px + 9} ${py - 46}Z" fill="${BLUE}" fill-opacity="0.08"/>
      <g transform="translate(${px} ${py})"><g mask="url(#vf)">${layers(ART.player.body, PLAYER.body)}</g>${Object.entries(PLAYER).slice(1).map(([n, c]) => layers(ART.player[n], c)).join('')}${buzz('wR')}${buzz('wL')}</g>
      <g clip-path="url(#vw)"><rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" fill="#1a2130"/><path d="M${X(-0.18)} 20H${X(0.18)}V118H${X(-0.18)}Z" fill="#222b3d"/><path d="M${rx} 6L${X(-0.18)} 20M${rx + rw} 6L${X(0.18)} 20M${rx} 200L${X(-0.18)} 118M${rx + rw} 200L${X(0.18)} 118M${X(-0.18)} 20H${X(0.18)}V118H${X(-0.18)}Z" fill="none" stroke="#35415a" stroke-width="1.500"/>
        <path d="${floor}${rows}" fill="none" stroke="#2e394f" stroke-width="1.300"/>
        <circle cx="${GEN[0][0]}" cy="${GEN[0][1]}" r="13" fill="${VIVID[1][0]}" fill-opacity="0.55"/><circle cx="${GEN[1][0]}" cy="${GEN[1][1]}" r="13" fill="${VIVID[0][0]}" fill-opacity="0.55"/>
        <g data-k="p0">${gameHand('ph0')}</g><g data-k="p1">${gameHand('ph1')}</g>
        <g data-k="tg">${gameHand('tgh')}</g><g data-k="cubes">${CUBES.map(() => '<rect/>').join('')}</g></g>
      <rect x="${rx}" y="${ry}" width="${rw}" height="${rh}" rx="20" fill="none" stroke="${INK}" stroke-width="3"/>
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
    const mixes = VIVID.map((v) => [mixer(IDLE[0], v[0]), mixer(IDLE[1], v[1]), mixer(IDLE[2], v[2])]);
    const last = {};
    const N = ROUNDS.length;
    const shape = (el, p, [fill, shade, ink]) => {
      if (last[el] !== p) {
        last[el] = p;
        [['f', 0], ['s', 1], ['l', 2], ['o', 0]].forEach(([n, i]) => k[`${el}-${n}`].setAttribute('d', p[i]));
      }
      k[`${el}-f`].setAttribute('fill', fill);
      k[`${el}-s`].setAttribute('fill', shade);
      k[`${el}-l`].setAttribute('fill', ink);
      k[`${el}-o`].setAttribute('stroke', ink);
    };
    return {
      scroll(p) {
        const i = Math.min(N - 1, Math.floor((p / 0.92) * N * 0.9999));
        const q = clamp((p / 0.92) * N - i);
        const [side, want, match] = ROUNDS[i];
        const fr = FRAMES[want];
        const known = match ? seg(q, 0.34, 0.46) : 0;
        const burst = match ? lin(q, 0.72, 1) : 0;
        [0, 1].forEach((h) => {
          const [x, y, m] = HANDS[h];
          const mine = h === side;
          // a wrong gesture: the hand opens while the target is a pinch
          const pose = !mine ? FRAMES[0][0] : match ? fr[Math.round(lin(q, 0.1, 0.42) * (i < N - 1 ? 1 - seg(q, 0.94, 1) * 0.5 : 1) * DONE)] : FRAMES[0][Math.round(lin(q, 0.15, 0.5) * DONE)];
          shape(`ph${h}`, pose, mine && known > 0 ? mixes[want].map((f) => f(known)) : IDLE);
          k[`p${h}`].setAttribute('transform', `translate(${x} ${f1(y - (mine && match ? 8 * Math.sin(Math.PI * lin(q, 0.6, 0.86)) : 0))}) scale(${m} 1)`);
        });
        const [x, y, m] = HANDS[side];
        const fly = match ? lin(q, 0.04, 0.72) : lin(q, 0.04, 0.95);
        const e = fly ** 1.9;
        const past = match ? 1 : 1.5; // a miss sails on past the hand
        const [gx, gy] = GEN[side];
        shape('tgh', fr[DONE], [VIVID[want][0], VIVID[want][1], '#fff']);
        const s = lerp(0.12, 0.66, e * past);
        k.tg.setAttribute('transform', `translate(${f1(lerp(gx, x + (match ? 0 : 58), e * past))} ${f1(lerp(gy + 8, y - 62, e * past))}) scale(${(s * m).toFixed(3)} ${s.toFixed(3)})`);
        show(k.tg, q > 0.04 && burst === 0 ? (match ? 1 : 1 - seg(q, 0.86, 0.98)) : 0);
        const g = 1 - (1 - burst) ** 2;
        cubes.forEach((r, n) => {
          const [a, far, size] = CUBES[n];
          const [cx, cy] = [x + Math.cos(rad(a)) * far * (0.3 + g), y - 74 + Math.sin(rad(a)) * far * (0.3 + g)];
          set(r, { x: f1(cx - size / 2), y: f1(cy - size / 2), width: size, height: size, fill: n % 3 ? VIVID[want][0] : '#fff', transform: `rotate(${f1(a + g * 120)} ${f1(cx)} ${f1(cy)})` });
          r.style.opacity = burst > 0 ? 1 - burst ** 2 : 0;
        });
        ['wL', 'wR'].forEach((n, h) => show(k[`buzz${n}`], h === side && burst > 0 && burst < 0.85 ? 1 : 0));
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
    return `<defs><clipPath id="hc"><rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="6"/></clipPath>${fade('af', 0, 282, 0, 366, [-10, -10, 580, 520])}</defs>
      <g transform="translate(-14 4)">${mannequin(T_, 'af')}${line(T_.spine, TONE.boneL, 1, TONE.bone)}${line(T_.cns, TONE.cordL, 1.1, TONE.cord)}<path data-k="glow" d="${T_.cns}" fill="${BLUE}" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round"/></g></g>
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
  ['Kusatsu', 'Ritsumeikan University', '2011'],
  ['Osaka', 'Osaka University', '2013'],
  ['Daegu', 'DGIST', '2015'],
  ['Daejeon', 'KAIST', '2021'],
  ['Chicago', 'Northwestern University', '2023'],
];
const FLY = [false, true, false, true];
const MAPS = {
  wide: { asia: [1.12, 6, 34], us: [1, 606, 40], mid: [560, -46], size: [18, 15], box: [1080, 392], fades: [[452, 0, 526, 0, 0], [646, 0, 712, 0, 1]], me: 1.1 },
  phone: { asia: [0.727, 0, 6], us: [0.6, 62, 246], mid: [20, 300], size: [14.5, 12.5], box: [342, 446], fades: null, me: 0.76 },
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
      return `${defs}<g mask="url(#ma-${kind})">${land(ART.map.asia, M.asia)}</g><g mask="url(#mu-${kind})">${land(ART.map.us, M.us)}</g>
        ${LANDS[kind].map(([name, x, y]) => t(x, y, name, { a: 'start', size: s1 + 1, w: 600, c: '#7a8ca6', halo: name !== 'United States', fixed: true })).join('')}
        ${legs.map((d, i) => `<path data-k="leg${i}" pathLength="1" d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.500" stroke-linecap="round"/>`).join('')}
        ${pts.map(([x, y], i) => `<circle data-k="stop${i}" cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#fff" stroke="${BLUE}" stroke-width="3"/>`).join('')}
        ${pts
          .map(([x, y], i) => {
            const [dx, dy, a] = NAMES[kind][i];
            const style = `text-anchor="${a}" paint-order="stroke" stroke="#fff" stroke-width="4.500" stroke-linejoin="round"`;
            return `<g data-k="name${i}"><text x="${f1(x + dx)}" y="${f1(y + dy)}" font-size="${s1}" font-weight="700" fill="${INK}" ${style}>${STOPS[i][0]} <tspan fill="${BLUE}" font-weight="600">${STOPS[i][2]}</tspan></text><text x="${f1(x + dx)}" y="${f1(y + dy + s1 * 1.12)}" font-size="${s2}" font-weight="500" fill="${SEC}" ${style}>${STOPS[i][1]}</text></g>`;
          })
          .join('')}${WALKER}`;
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
      import('./figures3d.js?v=20261223c')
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

/* ══ Three papers, one still picture each, 320 × 180 ═════════════════════ */
export const THUMBS = {
  direction() {
    const [cx, cy, r] = [160, 92, 74];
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
      const [[a, b], [x, y]] = [at(d, 30), at(d, r - 8)];
      return `<path d="M${f1(a)} ${f1(b)}L${f1(x)} ${f1(y)}" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-opacity="0.55"/>`;
    };
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#c3cddb" stroke-width="1.500"/>${wedge(180, 46.6, RED, 0.32)}${wedge(0, 8.8, BLUE, 0.36)}${[-41, 38, -27, 30].map((e) => mark(180 + e, RED)).join('')}${[-7, 6].map((e) => mark(e, BLUE)).join('')}${goal(180)}${goal(0)}
      <g transform="translate(${cx - 1} ${cy + 1}) scale(0.36)">${layers(ART.front.fist, FIST)}</g>
      ${t(72, 100, '47°', { a: 'end', size: 25, w: 700, c: RED, fixed: true })}${t(248, 100, '9°', { a: 'start', size: 25, w: 700, c: BLUE, fixed: true })}${t(72, 119, 'outward', { a: 'end', size: 12, fixed: true })}${t(248, 119, 'inward', { a: 'start', size: 12, fixed: true })}`;
  },
  depth() {
    const y = (mm) => 38 + mm * 5.9;
    const tip = (x, mm, c, name) =>
      `<path d="M${x - 8} 14V${f1(y(mm) - 8)}A8 8 0 0 0 ${x + 8} ${f1(y(mm) - 8)}V14Z" fill="${c}"/><path d="M${x - 17} ${f1(y(mm) + 6)}l-6 6M${x} ${f1(y(mm) + 8)}v9M${x + 17} ${f1(y(mm) + 6)}l6 6" stroke="${RED}" stroke-width="2.400" stroke-linecap="round"/>${t(x + 20, f1(y(mm) - 7), `${mm} mm`, { a: 'start', size: 19, w: 700, c, fixed: true })}${t(x + 20, f1(y(mm) - 27), name, { a: 'start', size: 12.500, fixed: true })}`;
    return `${[4, 8, 12, 16, 20].map((m) => `<path d="M20 ${f1(y(m))}H300" stroke="#dde4ee" stroke-width="1.200"/>`).join('')}<path d="M20 38H300" stroke="${INK}" stroke-width="2"/>${t(20, 30, 'Skin', { a: 'start', size: 12.500, fixed: true })}
      ${tip(82, 13.8, '#33383f', 'Before')}${tip(210, 17.8, BLUE, '2 h after')}
      <g transform="translate(150 62) rotate(-32) scale(0.72)"><path d="M0 -13H-18A13 13 0 0 0 -18 13H0Z" fill="#3f7ad0" stroke="#12397a" stroke-width="2"/><path d="M0 -13H18A13 13 0 0 1 18 13H0Z" fill="#fff" stroke="#12397a" stroke-width="2"/></g>`;
  },
  game() {
    const hand = FRAMES[2][DONE];
    const c = VIVID[2];
    const bits = CUBES.slice(0, 13).map(([a, far, size], n) => {
      const [x, y] = [84 + Math.cos(rad(a)) * far * 1.02, 74 + Math.sin(rad(a)) * far * 0.86];
      return `<rect x="${f1(x)}" y="${f1(y)}" width="${size}" height="${size}" fill="${n % 3 ? c[0] : '#fff'}" fill-opacity="0.85" transform="rotate(${f1(a)} ${f1(x)} ${f1(y)})"/>`;
    }).join('');
    return `<rect width="320" height="180" fill="#1a2130"/><path d="M0 180L62 60H112L174 180M0 118H174M22 150H160M37 60V0M137 60V0M87 60V180" stroke="#2e394f" stroke-width="1.200" fill="none"/>
      ${bits}<g transform="translate(92 150) scale(0.98)"><path d="${hand[0]}" fill="${c[0]}"/><path d="${hand[1]}" fill="${c[1]}"/><path d="${hand[2]}" fill="${c[2]}"/><path d="${hand[0]}" fill="none" stroke="${c[2]}" stroke-width="1.700" stroke-linejoin="round"/></g>
      <rect x="176" width="144" height="180" fill="#f3f6fb"/><g transform="translate(248 92) scale(0.78)">${brain(ART.brainT, '', '<image href="assets/figures/map-top.webp" x="-85" y="-100" width="170" height="200"/>')}</g>`;
  },
};
