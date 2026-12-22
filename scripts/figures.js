/**
 * Moving figures. Each scene: body() returns SVG markup; init(svg) returns
 * { scroll(p), live(time, dt) }. scroll(p): scroll progress 0..1.
 * - Numbers come from the cited paper.
 * - People, hands, brain and maps come from data/art.js.
 * - The robots are solid models: figures3d.js, loaded when they come near.
 * - Colour separates movements. Red, blue and green are the colours the VR
 *   game itself uses for its three gestures.
 */
import { ART } from '../data/art.js?v=20261222f';
import {
  INK, SEC, MUTED, GRID, BLUE, RED, GREEN, SKIN, XRAY, BRAIN, VIVID,
  clamp, smooth, seg, lin, lerp, rad, f1, esc, set, show, poly, parts, t, mixer, art, flat, fade, along, draw,
} from './draw.js?v=20261222f';

const setArt = (k, name, p, last) => {
  if (last[name] === p) return;
  last[name] = p;
  ['f', 's', 'l'].forEach((n, i) => k[`${name}-${n}`].setAttribute('d', p[i]));
};
/** A calm face for the front view; x, y: head joint, u: px per model unit */
const face = (x, y, u) => {
  const at = (dx, dy) => `${f1(x + dx * u)} ${f1(y + dy * u)}`;
  const eye = (c) => `M${at(c - 0.12, -0.27)}Q${at(c, -0.19)} ${at(c + 0.12, -0.27)}`;
  return `<path d="${eye(-0.31)}${eye(0.31)}M${at(0, -0.19)}Q${at(-0.08, 0)} ${at(-0.01, 0.04)}M${at(-0.16, 0.26)}Q${at(0, 0.35)} ${at(
    0.16,
    0.26
  )}" fill="none" stroke="${XRAY[2]}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`;
};
const GLOW = `<stop offset="0" stop-color="#e2231a"/><stop offset="0.45" stop-color="#f58220" stop-opacity="0.85"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/>`;

/* ══ The movement loop on a person ═══════════════════════════════════════
   Coordinates are those of ART.loop: right arm on the left of the picture. */
const LOOP = {
  m1: [112, -292],
  out: 'M112 -292C111 -262 105 -236 93 -206C84 -184 76 -168 75 -144L75 -70C72 -52 40 -44 4 -30C-44 -12 -84 6 -112 34',
  back: 'M-318 -96C-306 -44 -256 34 -206 80C-176 96 -134 58 -100 28C-60 -4 -10 -24 40 -40C74 -50 88 -56 88 -74L88 -142C90 -168 98 -186 107 -208C117 -232 123 -260 122 -284',
  reflexUp: 'M-104 46C-60 18 0 -4 50 -26C76 -38 82 -50 82 -62',
  reflexDown: 'M82 -62C70 -70 20 -58 -24 -40C-66 -20 -110 8 -130 40',
};
const loopArt = (id) => `<defs>${fade(`lf${id}`, 0, 190, 0, 312, [-440, -350, 880, 700])}</defs>
  <g mask="url(#lf${id})">${art(ART.loop.art, { c: XRAY })}</g>
  ${face(ART.loop.pts.head[0], ART.loop.pts.head[1], 100)}
  ${art(ART.brainF, { c: ['#ffffff', '#dbe3ee', '#7d8da6'], at: 'translate(81.400 -253) scale(0.8)' })}
  <path d="M81 -150V210" stroke="#a9b6c9" stroke-width="12" stroke-linecap="round" mask="url(#lf${id})"/><path d="M81 -150V210" stroke="#dbe3ee" stroke-width="8" stroke-linecap="round" mask="url(#lf${id})"/>
  <path data-k="belly" fill="${RED}" fill-opacity="0.5"/>
  <path data-k="back" pathLength="1" d="${LOOP.back}" fill="none" stroke="${GREEN}" stroke-width="4.500" stroke-linecap="round"/>
  <path data-k="out" pathLength="1" d="${LOOP.out}" fill="none" stroke="${BLUE}" stroke-width="4.500" stroke-linecap="round"/>
  <g data-k="reflex" fill="none" stroke="${RED}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 8"><path d="${LOOP.reflexUp}"/><path d="${LOOP.reflexDown}"/></g>
  <circle data-k="spark" cx="${LOOP.m1[0]}" cy="${LOOP.m1[1]}" r="10" fill="${BLUE}"/>
  <circle data-k="cord" cx="81" cy="-64" r="10" fill="none" stroke="${RED}" stroke-width="3"/>
  <g data-k="wave" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"><path d="M-300 -168Q-280 -156 -272 -136"/><path d="M-294 -186Q-266 -172 -254 -142"/></g>
  <circle data-k="dot" r="8.500" stroke="#fff" stroke-width="3"/>`;
function initLoopArt(svg) {
  const k = parts(svg);
  const outAt = along(k.out);
  const backAt = along(k.back);
  return {
    scroll(p) {
      const go = seg(p, 0.03, 0.34);
      const flex = seg(p, 0.32, 0.44);
      const ret = seg(p, 0.46, 0.8);
      const reflex = seg(p, 0.85, 0.96);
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
      // each place lights up as the signal gets there
      const on = { brain: p > 0.01, cord: go > 0.42, nerve: go > 0.62, muscle: flex > 0.3, move: flex > 0.8, sense: ret > 0.05 };
      Object.entries(on).forEach(([n, v]) => k[`n-${n}`]?.classList.toggle('is-on', v));
    },
  };
}
const loopWide = {
  body(nodes) {
    const O = [540, 340];
    // name position, text side, leader line from the body to the label
    const L = {
      brain: [812, 62, 'start', [664, 72, 800, 58]],
      cord: [812, 200, 'start', [634, 274, 800, 200]],
      nerve: [386, 116, 'middle', [512, 316, 404, 164]],
      muscle: [330, 526, 'middle', [412, 376, 340, 494]],
      move: [30, 92, 'start', [186, 210, 98, 134]],
      sense: [30, 340, 'start', [226, 272, 128, 316]],
    };
    const label = (n) => {
      const [x, y, a, l] = L[n.at];
      return `<g data-k="n-${n.at}" class="bl-tag"><path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}" stroke="#aeb8c7" stroke-width="1.500"/><circle cx="${l[0]}" cy="${l[1]}" r="3.500" fill="#6b7280"/>
        <text x="${x}" y="${y}" text-anchor="${a}" class="bl-name">${esc(n.name)}</text>${n.acts
          .map(
            (c, i) =>
              `<a href="#${c.id}" data-jump="${c.id}"><text x="${x}" y="${y + 30 + i * 27}" text-anchor="${a}" class="bl-act"><tspan class="bl-verb">${esc(
                c.verb
              )}</tspan> ${esc(c.what)}</text></a>`
          )
          .join('')}</g>`;
    };
    return `<g transform="translate(${O[0]} ${O[1]})">${loopArt('w')}</g><text data-k="rl" x="402" y="272" text-anchor="middle" font-size="17" font-weight="600" fill="${RED}">Stretch reflex</text>${nodes.map(label).join('')}`;
  },
  init: initLoopArt,
};
const loopPhone = {
  body(nodes) {
    const L = {
      brain: [262, 36, 'start'],
      cord: [250, 122, 'start'],
      nerve: [140, 88, 'middle'],
      muscle: [112, 268, 'middle'],
      move: [0, 58, 'start'],
      sense: [0, 250, 'start'],
    };
    return `<g transform="translate(182 174) scale(0.5)">${loopArt('p')}</g><path d="M144 96L166 161M108 252L122 208M28 234L34 146" stroke="#aeb8c7" stroke-width="1.200"/>${nodes
      .map((n) => `<text data-k="n-${n.at}" x="${L[n.at][0]}" y="${L[n.at][1]}" text-anchor="${L[n.at][2]}" class="bl-name bl-tag">${esc(n.name)}</text>`)
      .join('')}`;
  },
  init: initLoopArt,
};

/* ══ Measure 1. Tendon tap ═══════════════════════════════════════════════
   Setup after Bae 2026 (TNSRE), Fig. 1: seated, elbow at 120 degrees, forearm
   in a cast on the table. Reflex size follows the participant in Bae 2025,
   Fig. 3: none until 13.8 mm, then growing with depth. Traces are schematic. */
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
const TIP = [173.2, 357.9]; // where the tapper meets the skin
const PUSH = [-0.76, 0.65]; // the way it presses
const PX_MM = 0.735; // drawing px per mm in the large view
/** Vertebrae along a smooth curve: body in front, process behind */
const spine = () => {
  const c = [[101, 146], [91, 170], [82, 196], [68, 234], [52, 280], [41, 328], [39, 378], [45, 428], [52, 470]];
  const at = (u) => {
    const x = clamp(u) * (c.length - 1);
    const i = Math.min(c.length - 2, Math.floor(x));
    const [p0, p1, p2, p3] = [c[Math.max(0, i - 1)], c[i], c[i + 1], c[Math.min(c.length - 1, i + 2)]];
    const s = x - i;
    return [0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * s + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * s * s + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * s ** 3));
  };
  let out = '';
  const cord = [];
  const n = 19;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.4) / n;
    const [x, y] = at(u);
    const [x2, y2] = at(u + 0.01);
    const a = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI - 90;
    const w = lerp(12, 20, u);
    const h = lerp(8.5, 14.5, u);
    out += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})"><path d="M${f1(-w * 0.62)} ${f1(-h * 0.2)}L${f1(-w * 1.2)} ${f1(h * 0.5)}L${f1(-w * 1.12)} ${f1(h * 0.95)}L${f1(-w * 0.5)} ${f1(h * 0.35)}Z"/><rect x="${f1(-w * 0.12)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="2.500"/></g>`;
    cord.push([x - w * 0.36 * Math.cos(rad(a)), y - w * 0.36 * Math.sin(rad(a))]);
  }
  return `<g fill="#fbfcfe" fill-opacity="0.92" stroke="#8fa0b8" stroke-width="1.100" stroke-linejoin="round">${out}</g><path d="${poly(cord)}" fill="none" stroke="#e9c46a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
};
// from the muscle to the neck, and back
const N_UP = 'M126 318C112 326 98 312 91 292C84 270 90 240 81 207';
const N_DOWN = 'M76 210C82 240 74 272 81 299C88 326 108 344 126 330';
// inside the spinal cord, seen from above: back of the body to the left
const C_IN = 'M80 172C80 158 78 150 66 146C50 142 38 134 38 122C38 112 46 108 54 106C66 103 80 104 90 108';
const C_OUT = 'M94 110C104 114 108 124 104 134C100 144 90 148 86 156L86 172';
const tap = {
  body() {
    const a = (Math.atan2(PUSH[1], PUSH[0]) * 180) / Math.PI;
    const cordBox = `<g transform="translate(206 8)"><clipPath id="cb"><rect x="1" y="1" width="164" height="168" rx="15"/></clipPath><rect width="166" height="170" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
      <g clip-path="url(#cb)">
        <path d="M112 44C140 26 176 40 176 85C176 130 140 144 112 126C104 112 104 58 112 44Z" fill="#f1f4f9" stroke="#c3cddb" stroke-width="1.500"/>
        <path d="M112 44C92 26 66 26 52 40C40 52 20 66 -6 72V98C20 104 38 116 46 128M112 126C104 134 100 138 96 140" fill="none" stroke="#c3cddb" stroke-width="7" stroke-linejoin="round"/><path d="M112 44C92 26 66 26 52 40C40 52 20 66 -6 72V98C20 104 38 116 46 128" fill="none" stroke="#f1f4f9" stroke-width="4"/>
        <path d="M84 85L98 81C101 66 92 48 72 48C52 48 42 64 42 80L47 85L42 90C42 106 52 122 72 122C92 122 101 104 98 89Z" fill="#fff" stroke="#8fa0b8" stroke-width="2"/>
        <path d="M70 80C62 78 54 70 49 62C47 58 50 56 53 58C60 64 66 66 72 64C80 58 94 62 94 72C94 79 84 80 78 82V88C84 90 94 91 94 98C94 108 80 112 72 106C66 104 60 106 53 112C50 114 47 112 49 108C54 100 62 92 70 90Z" fill="#dcc7c1" stroke="#a98d86" stroke-width="1.300"/>
        <path d="${C_IN}" fill="none" stroke="#e6d9a8" stroke-width="9" stroke-linecap="round"/><path d="${C_OUT}" fill="none" stroke="#e6d9a8" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="47" cy="139" rx="12" ry="8" transform="rotate(24 47 139)" fill="#e6d9a8" stroke="#bfae72" stroke-width="1.300"/>
        <path data-k="cin" pathLength="1" d="${C_IN}" fill="none" stroke="${GREEN}" stroke-width="3.500" stroke-linecap="round"/><path data-k="cout" pathLength="1" d="${C_OUT}" fill="none" stroke="${BLUE}" stroke-width="3.500" stroke-linecap="round"/>
        <circle data-k="flash" cx="92" cy="109" r="17" fill="${RED}" opacity="0"/><circle data-k="syn" cx="92" cy="109" r="6" fill="#fff" stroke="${RED}" stroke-width="2.500"/>
        <circle data-k="csig" r="5.500" stroke="#fff" stroke-width="2"/>
      </g>${t(12, 24, 'Spinal cord', { a: 'start', size: 16, halo: true })}</g>`;
    // zoom window: skin, tendon and bone under the tapper; 4.6 px per mm
    const zoom = `<g transform="translate(384 8)"><clipPath id="zc"><rect x="1" y="1" width="168" height="168" rx="15"/></clipPath><rect width="170" height="170" rx="16" fill="#fff" stroke="${GRID}" stroke-width="2"/>
      <g clip-path="url(#zc)">
        <path data-k="flesh" fill="${SKIN[0]}"/><path data-k="fat" fill="none" stroke="#ecd3b4" stroke-width="7"/><path data-k="skin" fill="none" stroke="${SKIN[2]}" stroke-width="2.500"/>
        <path data-k="cordz" fill="none" stroke="#a98d86" stroke-width="17"/><path data-k="tendz" fill="none" stroke="#f0e4df" stroke-width="13.500"/><path data-k="fib1" fill="none" stroke="#cdb4ad" stroke-width="1.200"/><path data-k="fib2" fill="none" stroke="#cdb4ad" stroke-width="1.200"/>
        <path d="M-4 158C30 148 104 146 174 156V180H-4Z" fill="#fff" stroke="#8fa0b8" stroke-width="2"/>
        <g data-k="headz"><path d="M58 -140V-46C58 -34 52 -32 52 -22V-6Q52 0 58 0H96Q102 0 102 -6V-22C102 -32 96 -34 96 -46V-140Z" fill="#414b5c" stroke="${INK}" stroke-width="2"/></g>
      </g>
      <path d="M126 ${f1(44 + START * 4.6)}H168" stroke="${RED}" stroke-width="1.500" stroke-dasharray="3 3"/>
      ${[0, 5, 10, 15, 20].map((m) => `<path d="M134 ${f1(44 + m * 4.6)}H${m % 10 ? 139 : 142}" stroke="${SEC}" stroke-width="1.500"/>${m % 10 ? '' : t(147, f1(49 + m * 4.6), m, { a: 'start', size: 14 })}`).join('')}
      <path data-k="ptr" d="M130 0L121 -5V5Z" fill="${INK}"/>
      ${t(12, 24, 'Skin', { a: 'start', size: 16 })}${t(12, 133, 'Tendon', { a: 'start', size: 16, halo: true, k: 'tl' })}${t(12, 166, 'Bone', { a: 'start', size: 16, halo: true })}${t(164, 24, 'mm', { a: 'end', size: 14 })}
    </g>`;
    const wx = (i) => 74 + i * 59.5;
    return `<defs>${fade('tf', 0, 432, 0, 484, [-10, -10, 580, 520])}
        <clipPath id="ta"><path d="M104 300H188V392H214V470H60V392Z"/></clipPath></defs>
      <g mask="url(#tf)">${flat(ART.tap)}${spine()}</g>
      <path d="M90 207H196Q214 207 218 192L222 180" fill="none" stroke="#8a93a3" stroke-width="1.500"/><circle cx="81" cy="207" r="8.500" fill="none" stroke="#5b6470" stroke-width="1.800"/>
      <g data-k="dev">${flat(ART.tapper)}</g>
      <g clip-path="url(#ta)">${flat(ART.tapArm)}</g>
      <g fill="#fffaf5" fill-opacity="0.7" stroke="#b79c8c" stroke-width="1.200" stroke-linejoin="round"><path d="M78 262C92 256 102 268 97 281C94 288 98 296 104 306L160 394C164 400 172 402 178 408C182 416 172 422 164 418C158 415 156 408 152 402L93 312C88 303 84 296 78 292C66 288 64 270 78 262Z"/><path d="M185 404C190 400 196 402 196 407V414C192 418 186 416 184 411Z"/></g>
      <path data-k="tendA" fill="none" stroke="#8f7a72" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/><path data-k="tendB" fill="none" stroke="#f6eeea" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path data-k="belly" fill="#cf5f57" stroke="#7d2f2a" stroke-width="1.600" stroke-linejoin="round"/><path data-k="fibres" fill="none" stroke="#f0a9a2" stroke-width="1.200" stroke-linecap="round"/>
      <path data-k="up" pathLength="1" d="${N_UP}" fill="none" stroke="${GREEN}" stroke-width="3.500" stroke-linecap="round"/><path data-k="down" pathLength="1" d="${N_DOWN}" fill="none" stroke="${BLUE}" stroke-width="3.500" stroke-linecap="round"/>
      <g data-k="pads"><rect x="-7" y="-9" width="14" height="8" rx="2.500" fill="#dff3e6" stroke="${GREEN}" stroke-width="2"/><rect x="-7" y="4" width="14" height="8" rx="2.500" fill="#dff3e6" stroke="${GREEN}" stroke-width="2"/></g>
      <circle data-k="sig" r="6" stroke="#fff" stroke-width="2.500"/>
      ${cordBox}${zoom}
      ${t(268, 421, 'Cast', { c: '#fff', w: 600, size: 16 })}${t(446, 218, 'Tapper', { a: 'start' })}
      ${t(552, 272, '', { a: 'end', size: 27, w: 700, c: INK, k: 'mm' })}${t(552, 300, '', { a: 'end', size: 18, w: 700, k: 'say' })}${t(552, 323, '', { a: 'end', size: 18, w: 700, k: 'say2' })}
      <path d="M8 496h5l3.500 -13l3.500 13h5" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${t(32, 499, 'Tap, from the device', { a: 'start', size: 16, c: INK })}
      <path d="M206 498C214 498 216 482 222 482S230 498 238 498Z" fill="${RED}" fill-opacity="0.25" stroke="${RED}" stroke-width="2"/>${t(246, 499, 'Reflex, from the muscle', { a: 'start', size: 16, c: RED, w: 600 })}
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
        const tapF = 13 * Math.exp(-(((n - 10) / 1.700) ** 2));
        const refF = 46 * r * Math.exp(-(((n - 36) / 7.500) ** 2));
        base.push([x0 + n, 568 - tapF]);
        if (r && n >= 18) hump.push([x0 + n, 568 - refF]);
        const env = 15 * Math.sqrt(r) * Math.exp(-(((n - 30) / 5.500) ** 2));
        emg.push([x0 + n, 606 + env * Math.sin(n * 2.300) * (0.7 + 0.3 * Math.sin(n * 0.9))]);
      }
      humps.push(hump);
    });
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
        const d = depth * PX_MM + hit * 3 - pull * 7;
        k.dev.setAttribute('transform', `translate(${f1(PUSH[0] * d)} ${f1(PUSH[1] * d)})`);

        // Shoulder blade to forearm in one piece: tendon, muscle, tendon
        const top = [103, 281];
        const end = [lerp(152, 146, pull), lerp(346, 336, pull)];
        const press = [TIP[0] + PUSH[0] * (d + 9), TIP[1] + PUSH[1] * (d + 9)];
        const line = `M89 255C96 259 99 270 ${top[0]} ${top[1]}L${f1(end[0])} ${f1(end[1])}Q${f1(lerp(end[0], press[0], 0.75))} ${f1(lerp(end[1], press[1], 0.75))} ${f1(press[0])} ${f1(press[1])}Q${f1(press[0] + 12)} ${f1(press[1] + 14)} 200 407`;
        k.tendA.setAttribute('d', line);
        k.tendB.setAttribute('d', line);
        const ax = [end[0] - top[0], end[1] - top[1]];
        const l = Math.hypot(...ax);
        const [nx, ny] = [ax[1] / l, -ax[0] / l]; // toward the front of the arm
        const w = lerp(15, 25, pull);
        const at = (u, v) => `${f1(top[0] + ax[0] * u + nx * v)} ${f1(top[1] + ax[1] * u + ny * v)}`;
        k.belly.setAttribute('d', `M${at(0, 1)}C${at(0.18, w * 0.9)} ${at(0.72, w * 1.150)} ${at(1, 1)}C${at(0.75, -w * 0.5)} ${at(0.22, -w * 0.5)} ${at(0, 1)}Z`);
        k.fibres.setAttribute('d', [-0.22, 0.05, 0.32, 0.58].map((v) => `M${at(0.14, v * w * 0.55)}C${at(0.34, v * w * 1.150)} ${at(0.68, v * w * 1.250)} ${at(0.88, v * w * 0.55)}`).join(''));
        k.pads.setAttribute('transform', `translate(${at(0.5, w * 0.22)}) rotate(${f1((Math.atan2(ax[1], ax[0]) * 180) / Math.PI - 90)})`);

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
        const dent = (o) => `M-6 ${44 + o}C22 ${44 + o} 40 ${44 + o} 50 ${f1(lerp(44, z, 0.55) + o)}C55 ${f1(z + o)} 99 ${f1(z + o)} 104 ${f1(lerp(44, z, 0.55) + o)}C114 ${44 + o} 128 ${44 + o} 176 ${44 + o}`;
        k.skin.setAttribute('d', dent(0));
        k.fat.setAttribute('d', dent(5));
        k.flesh.setAttribute('d', `${dent(0)}V190H-6Z`);
        const tz = Math.max(104 - pull * 7, z + 15);
        const run = (o) => `M-6 ${104 + o}C26 ${104 + o} 46 ${f1(tz + o)} 77 ${f1(tz + o)}S128 ${104 + o} 176 ${104 + o}`;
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

/* ══ Measure 2. Reflex depth — Bae 2025, Table 1, participant S1 ═════════ */
const SPAS = [
  ['Before', 13.78, 13.55, 14.18, 3],
  ['2 h', 17.76, 17.58, 17.93, 3],
  ['4 h', 17.57, 17.33, 17.76, 3],
  ['6 h', 17.74, 17.12, 18.44, 3],
];
const COLS = [184, 338, 428, 518];
const depthY = (mm) => 96 + mm * 10.4;
const depth = {
  body() {
    let b = '';
    [5, 10, 15, 20].forEach((mm) => {
      b += `<path d="M124 ${depthY(mm)}H556" stroke="${GRID}" stroke-width="1.300"/>${t(114, depthY(mm) + 6, mm === 20 ? '20 mm' : mm, { a: 'end' })}`;
    });
    SPAS.forEach(([name, v, lo, hi, score], i) => {
      const x = COLS[i];
      const c = i ? BLUE : INK;
      b += `${t(x, 70, name, { c: INK, w: 600 })}
        <g clip-path="url(#dc)"><g data-k="tap${i}"><rect x="${x - 7}" y="-420" width="14" height="410" fill="${c}" opacity="0.16"/><rect x="${x - 16}" y="-15" width="32" height="15" rx="5" fill="${c}"/></g></g>
        <path data-k="rod${i}" stroke="${c}" stroke-width="3.500"/>
        <g data-k="hit${i}"><path d="M${x - 10} ${depthY(lo)}H${x + 10}M${x - 10} ${depthY(hi)}H${x + 10}" stroke="${c}" stroke-width="1.700"/>
          <circle cx="${x}" cy="${depthY(v)}" r="6" fill="${c}"/>${t(x - 13, depthY(v) - 14, v.toFixed(1), { a: 'end', c, w: 700, size: 19, halo: i > 0 ? 0 : 1 })}</g>
        <g data-k="score${i}"><circle cx="${x}" cy="392" r="20" fill="#fff" stroke="${SEC}" stroke-width="2"/>${t(x, 399.5, score, { c: INK, w: 700, size: 21 })}</g>`;
    });
    return `<defs><clipPath id="dc"><rect x="120" y="82" width="440" height="230"/></clipPath><linearGradient id="pb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5b8fdc"/><stop offset="1" stop-color="${BLUE}"/></linearGradient><linearGradient id="pw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dfe7f2"/></linearGradient></defs>
      ${t(0, 22, 'Depth where the reflex starts', { a: 'start', c: INK, w: 700, size: 20 })}
      <rect data-k="after" x="284" y="44" width="276" height="272" rx="14" fill="#eaf1fb"/>
      ${t(114, 102, 'Skin', { a: 'end' })}<path d="M124 96H556" stroke="${INK}" stroke-width="2.200"/>${b}
      <g data-k="pill"><g transform="rotate(-32)"><path d="M0 -13H-18A13 13 0 0 0 -18 13H0Z" fill="url(#pb)" stroke="#12397a" stroke-width="2"/><path d="M0 -13H18A13 13 0 0 1 18 13H0Z" fill="url(#pw)" stroke="#12397a" stroke-width="2"/><path d="M-20 -7H-6M7 -7H19" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-opacity="0.75"/></g></g>
      <g data-k="dose">${t(236, 204, 'Medication', { size: 16, c: BLUE, w: 700, halo: true })}${t(236, 223, '4 mg', { size: 15, c: BLUE, w: 600, halo: true })}</g>
      ${flat(ART.exam, { at: 'translate(-12 324) scale(0.48)' })}${t(0, 462, 'Clinical score, judged by hand', { a: 'start', size: 16, c: INK, w: 600 })}
      ${t(560, 462, '', { a: 'end', size: 16, w: 600, k: 'note' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const when = [0.02, 0.42, 0.56, 0.7];
    return {
      scroll(p) {
        const drop = lin(p, 0.24, 0.4);
        const y = drop < 0.7 ? lerp(-40, 154, (drop / 0.7) ** 2) : 154 - Math.sin(((drop - 0.7) / 0.3) * Math.PI) * 16;
        k.pill.setAttribute('transform', `translate(236 ${f1(y)}) scale(${lerp(1.5, 1.25, drop).toFixed(2)})`);
        show(k.pill, drop > 0 ? 1 : 0);
        show(k.dose, seg(p, 0.38, 0.44));
        show(k.after, seg(p, 0.38, 0.46));
        SPAS.forEach(([, v], i) => {
          const q = lin(p, when[i], when[i] + 0.2);
          const yy = lerp(96, depthY(v), smooth(q));
          k[`rod${i}`].setAttribute('d', `M${COLS[i]} 96V${f1(yy)}`);
          k[`tap${i}`].setAttribute('transform', `translate(0 ${f1(yy)})`);
          show(k[`rod${i}`], q > 0 ? 1 : 0);
          show(k[`tap${i}`], q > 0 && q < 1 ? 1 : 0);
          show(k[`hit${i}`], q >= 1 ? 1 : 0);
          show(k[`score${i}`], q >= 1 ? 1 : 0.25);
        });
        k.note.textContent = p > 0.92 ? 'No change' : '';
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
    return `<defs>${fade('df', 0, 380, 0, 466, [-20, -20, 520, 520])}${fade('dr', 430, 0, 480, 0, [-20, -20, 520, 520])}<clipPath id="dw"><path d="M150 250Q157 245 166 242.500Q177 237.500 190 236.200Q206 236.600 221 240.800Q231 244.600 240 254Q252 266 262 276V340H150Z"/></clipPath></defs>
      <g mask="url(#dr)"><g mask="url(#df)" data-k="man">${flat(ART.push)}<path d="M191 239C193 228 196 221 201 217C206 212.500 213 210.500 220 210.700C229 211 236 217 237.500 226C238.500 234 237.500 242 234 252Z" fill="#fff" stroke="#8793a8" stroke-width="1.400"/></g></g>
      <circle cx="${CX}" cy="${CY}" r="${CR}" fill="#fff" fill-opacity="0.42" stroke="#b9c3d1" stroke-width="1.500"/>
      ${fans}${goals}<g data-k="tries0" opacity="0.5"/><g data-k="tries4" opacity="0.5"/><g data-k="now"/>${vals}
      <g transform="translate(${CX} ${CY}) scale(1.15) translate(${-CX} ${-CY})"><g clip-path="url(#dw)">${flat(ART.pushArm)}</g></g>
      ${t(70, 250, 'Outward', { a: 'end', c: INK, halo: true, w: 600, size: 16, k: 'lo' })}${t(332, 250, 'Inward', { a: 'start', c: INK, halo: true, w: 600, size: 16 })}
      ${t(CX, 106, 'Up', { c: INK, halo: true })}${t(CX, 432, 'Down', { c: INK, halo: true })}
      ${t(0, 24, '', { a: 'start', size: 19, w: 600, c: INK, k: 'ask' })}${t(0, 70, '', { a: 'start', size: 44, w: 700, k: 'got' })}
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
        show(k.man, live === 4 ? 0.45 : 0.8);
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

/* ══ Build 3. VR gestures and the brain — Bae & Park 2023 ════════════════
   Glow: regions where oxy-hemoglobin rose during play (healthy participants,
   corrected p < 0.01): both sensorimotor and sensory association areas, right
   prefrontal and right premotor cortex, and the midline. */
const GEST = ['Finger extension', 'Medium wrap', 'Lateral pinch'];
const CUBES = Array.from({ length: 14 }, (_, i) => [((i * 137.5) % 360) - 90, 38 + ((i * 29) % 44), 6 + ((i * 7) % 7)]);
const gx = (i) => 94 + i * 186;
const gestures = {
  body() {
    const spot = ([x, y], r, k) => `<circle data-k="${k}" class="roi" cx="${x}" cy="${y}" r="${r}" fill="url(#vg)"/>`;
    const { L, T, R } = ART.roi;
    return `<defs><radialGradient id="vg">${GLOW}</radialGradient></defs><circle cx="280" cy="12" r="8" fill="${GRID}"/>${GEST.map((name, i) => {
      const fr = ART.vr[i];
      return `${art(fr[0], { k: `h${i}`, at: `translate(${gx(i)} 190)` })}<rect x="${gx(i) - 92}" y="286" width="184" height="16" fill="#fff"/>
        ${t(gx(i), 322, name, { c: INK, w: 600, k: `lb${i}` })}${art(fr[fr.length - 1], { c: VIVID[i], k: `tg${i}` })}
        <g data-k="cb${i}" fill="${VIVID[i][1]}">${CUBES.map(() => '<rect/>').join('')}</g>`;
    }).join('')}
      <path d="M8 352H552" stroke="${GRID}" stroke-width="1.500"/>${t(8, 384, 'Brain activity while playing', { a: 'start', c: INK, w: 600 })}
      <g transform="translate(94 480) scale(0.9)">${art(ART.brainL, { c: BRAIN })}${spot(L.sm1L, 34, 'r0')}${spot(L.sacL, 28, 'r1')}</g>
      <g transform="translate(280 480) scale(0.9)">${art(ART.brainT, { c: BRAIN })}${spot(T.sm1L, 26, 'r2')}${spot(T.sm1R, 26, 'r3')}${spot(T.sacL, 20, 'r4')}${spot(T.sacR, 20, 'r5')}${spot(T.sm1M, 18, 'r6')}${spot(T.pmcM, 16, 'r7')}${spot(T.pmcR, 18, 'r8')}${spot(T.pfcR, 18, 'r9')}</g>
      <g transform="translate(466 480) scale(0.9)">${art(ART.brainR, { c: BRAIN })}${spot(R.sm1R, 34, 'r10')}${spot(R.sacR, 28, 'r11')}${spot(R.pmcR, 22, 'r12')}${spot(R.pfcR, 22, 'r13')}</g>
      ${t(94, 592, 'Left')}${t(280, 592, 'Top')}${t(466, 592, 'Right')}
      ${t(280, 624, 'Areas for movement, the senses and attention answer together', { c: '#b3341f', w: 600, k: 'tags' })}`;
  },
  init(svg) {
    const k = parts(svg);
    const cubes = GEST.map((_, i) => [...k[`cb${i}`].children]);
    const mixes = VIVID.map((v) => SKIN.map((c, n) => mixer(c, v[n])));
    const last = {};
    const stage = [0, 1, 0, 0, 1, 1, 0, 1, 2, 2, 0, 1, 2, 2]; // which gesture brings the region in
    return {
      scroll(p) {
        GEST.forEach((_, i) => {
          const q = clamp((p - i * 0.29) / 0.32);
          const morph = lin(q, 0.08, 0.5);
          const known = seg(q, 0.48, 0.58);
          const fly = clamp((q - 0.05) / 0.75);
          const burst = clamp((q - 0.8) / 0.2);
          const fr = ART.vr[i];
          setArt(k, `h${i}`, fr[Math.round(morph * (fr.length - 1))], last);
          ['f', 's', 'l'].forEach((n, c) => k[`h${i}-${n}`].setAttribute('fill', mixes[i][c](known)));
          k[`lb${i}`].setAttribute('fill', known > 0.5 ? VIVID[i][1] : INK);
          const [tx, ty] = [gx(i), 172];
          const e = fly * fly;
          k[`tg${i}`].setAttribute('transform', `translate(${f1(lerp(280, tx, e))} ${f1(lerp(14, ty, e))}) scale(${lerp(0.12, 0.62, e).toFixed(3)})`);
          show(k[`tg${i}`], q > 0.05 && burst === 0 ? 1 : 0);
          const g = 1 - (1 - burst) ** 2;
          cubes[i].forEach((r, n) => {
            const [a, far, size] = CUBES[n];
            const [x, y] = [tx + Math.cos(rad(a)) * far * (0.35 + g), ty + Math.sin(rad(a)) * far * (0.35 + g)];
            set(r, { x: f1(x - size / 2), y: f1(y - size / 2), width: size, height: size, transform: `rotate(${f1(a + g * 120)} ${f1(x)} ${f1(y)})` });
            r.style.opacity = burst > 0 ? 1 - burst : 0;
          });
        });
        stage.forEach((s, i) => show(k[`r${i}`], seg(p, 0.18 + s * 0.29, 0.34 + s * 0.29)));
        show(k.tags, seg(p, 0.86, 0.96));
      },
    };
  },
};

/* ══ Journey: the places on a map ════════════════════════════════════════ */
const STOPS = [
  ['Ritsumeikan', '2011'],
  ['Osaka', '2013'],
  ['DGIST', '2015'],
  ['KAIST', '2021'],
  ['Northwestern', '2023'],
];
const MAPS = {
  wide: { asia: 'translate(0 0)', us: 'translate(610 6)', at: ([x, y], us) => (us ? [x + 610, y + 6] : [x, y]), mid: [560, -40], size: 17, box: [1080, 306], fades: [[404, 0, 470, 0, 0], [650, 0, 716, 0, 1]] },
  phone: { asia: 'scale(0.727)', us: 'translate(62 216) scale(0.6)', at: ([x, y], us) => (us ? [x * 0.6 + 62, y * 0.6 + 216] : [x * 0.727, y * 0.727]), mid: [26, 270], size: 14, box: [342, 396], fades: null },
};
/* label offsets: x, y, anchor */
const NAMES = {
  wide: [[14, -10, 'start'], [-6, 30, 'middle'], [16, 8, 'start'], [16, -4, 'start'], [16, 6, 'start']],
  phone: [[72, -16, 'end'], [-4, 26, 'middle'], [12, 12, 'start'], [12, -2, 'start'], [0, 26, 'middle']],
};
const mapScene = (kind) => {
  const M = MAPS[kind];
  const pts = [...ART.map.asia.pts.map((q) => M.at(q.at)), M.at(ART.map.us.pts[0].at, true)];
  const legs = pts.slice(1).map((b, i) => {
    const a = pts[i];
    if (i === 3) return `M${f1(a[0])} ${f1(a[1])}Q${M.mid.join(' ')} ${f1(b[0])} ${f1(b[1])}`;
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.22];
    return `M${f1(a[0])} ${f1(a[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(b[0])} ${f1(b[1])}`;
  });
  return {
    body() {
      const land = (m, at) => `<g transform="${at}"><path d="${m.land}" fill="#e3e9f1"/><path d="${m.border}" fill="none" stroke="#fff" stroke-width="1.500"/></g>`;
      const f = M.fades;
      const defs = f
        ? `<defs>${fade(`ma-${kind}`, f[0][0], 0, f[0][2], 0, [-10, -10, 1100, 330])}${fade(`mu-${kind}`, f[1][2], 0, f[1][0], 0, [-10, -10, 1100, 330])}</defs>`
        : `<defs>${fade(`ma-${kind}`, 0, 190, 0, 222, [-10, -10, 370, 420])}${fade(`mu-${kind}`, 0, 252, 0, 216, [-10, -10, 370, 420])}</defs>`;
      return `${defs}<g mask="url(#ma-${kind})">${land(ART.map.asia, M.asia)}</g><g mask="url(#mu-${kind})">${land(ART.map.us, M.us)}</g>
        ${legs.map((d, i) => `<path data-k="leg${i}" pathLength="1" d="${d}" fill="none" stroke="${BLUE}" stroke-width="2.500" stroke-linecap="round"/>`).join('')}
        ${pts
          .map(([x, y], i) => {
            const [dx, dy, a] = NAMES[kind][i];
            return `<g data-k="stop${i}"><circle cx="${f1(x)}" cy="${f1(y)}" r="6" fill="#fff" stroke="${BLUE}" stroke-width="3"/><text x="${f1(x + dx)}" y="${f1(y + dy)}" text-anchor="${a}" font-size="${M.size}" font-weight="600" fill="${INK}" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">${STOPS[i][0]} <tspan fill="${SEC}" font-weight="500">${STOPS[i][1]}</tspan></text></g>`;
          })
          .join('')}<circle data-k="me" r="8" fill="${BLUE}" stroke="#fff" stroke-width="3"/>`;
    },
    init(svg) {
      const k = parts(svg);
      const at = legs.map((_, i) => along(k[`leg${i}`]));
      return {
        scroll(p) {
          // short hops, then the long one
          const cut = [0.04, 0.2, 0.38, 0.54, 0.94];
          let me = pts[0];
          legs.forEach((_, i) => {
            const q = seg(p, cut[i], cut[i + 1] - 0.03);
            draw(k[`leg${i}`], q);
            if (q > 0) {
              const v = at[i](q);
              me = [v.x, v.y];
            }
          });
          set(k.me, { cx: f1(me[0]), cy: f1(me[1]) });
          pts.forEach((_, i) => show(k[`stop${i}`], i === 0 ? 1 : 0.25 + 0.75 * seg(p, cut[i] - 0.05, cut[i])));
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
      import('./figures3d.js?v=20261222f')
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
  hand: solid('hand', false),
  shoulder: solid('shoulder', true),
  gestures,
  speed: solid('speed', true),
  mapWide: mapScene('wide'),
  mapPhone: mapScene('phone'),
};
