/**
 * The pictures on the publication cards, 320 x 180 each. One picture, one idea:
 * somebody who has never heard of the study should see what it is about.
 * Parts with a class .pc-… move slowly while the card is on screen (styles/main.css).
 */
import { ART } from '../data/art.js?v=20261224a';
import { BODY } from '../data/bodies.js?v=20261224a';
import { INK, BLUE, RED, GREEN, VIVID, f1, rad, t, pic, brain } from './draw.js?v=20261224a';
import { CUBES, NOTE, P_ } from './figures.js?v=20261224a';
import { teamArt } from './figures-teams.js?v=20261224a';

const small = (x, y, s, o = {}) => t(x, y, s, { size: 13, fixed: true, ...o });
const card = (name, x = 0, w = 320) => pic(`card-${name}`, x, 0, w, 180);
const map = (v, extra = '') => `<image data-src="assets/figures/map-wrist.webp" x="-100" y="-75" width="200" height="150" opacity="${v}" ${extra}/>`;
const C = BODY.cards;

/* a small speed dial: three zones, the needle on one of them */
const dial = (x, y, zone, c) => {
  const at = (d, r) => `${f1(x + r * Math.cos(rad(d)))} ${f1(y - r * Math.sin(rad(d)))}`;
  const arc = (a, b, on) => `<path d="M${at(a, 25)}A25 25 0 0 1 ${at(b, 25)}" fill="none" stroke="${on ? c : '#ccd6e4'}" stroke-width="7"/>`;
  return `${arc(180, 124, zone === 0)}${arc(118, 62, zone === 1)}${arc(56, 0, zone === 2)}<path d="M-3 0L0 -21L3 0A3 3 0 0 1 -3 0Z" transform="translate(${x} ${y}) rotate(${[-62, 0, 62][zone]})" fill="${INK}"/>`;
};
/* three speeds, three brains; the one that answered most stands highest */
const paces = (best, low) =>
  [['0.25 Hz', 'slow'], ['0.5 Hz', 'medium'], ['0.75 Hz', 'fast']]
    .map(([hz, name], i) => {
      const x = 62 + i * 98;
      const h = i === best ? 44 : low[i];
      const c = i === best ? BLUE : '#a9b5c7';
      return `<rect x="${x - 17}" y="${142 - h}" width="34" height="${h}" rx="3" fill="${c}"/><g transform="translate(${x} ${112 - h}) scale(0.47)">${brain(ART.brainL, '', map(i === best ? 1 : low[i] / 60))}</g>${small(x, 158, name, { c: i === best ? BLUE : INK, w: 700 })}${small(x, 172, hz, { size: 11.5 })}`;
    })
    .join('') + `<path d="M26 142H294" stroke="${INK}" stroke-width="1.500"/>`;

/* one hand out of the sheet of sixteen poses */
const hand = (n) => `<svg x="-75" y="-85" width="150" height="170" viewBox="0 0 150 170" overflow="hidden">${pic('hands', -(n % 4) * 150, -Math.floor(n / 4) * 170, 600, 680)}</svg>`;

export const THUMBS = {
  // Bae 2026, JNER: which way the push goes wrong, and which muscles pull together
  direction() {
    const [cx, cy, r] = [76, 88, 58];
    const at = (d, q) => [cx + q * Math.cos(rad(d)), cy - q * Math.sin(rad(d))];
    const wedge = (d, e, c, o) => {
      const [a, b] = [at(d + e, r), at(d - e, r)];
      return `<path d="M${cx} ${cy}L${f1(a[0])} ${f1(a[1])}A${r} ${r} 0 0 1 ${f1(b[0])} ${f1(b[1])}Z" fill="${c}" fill-opacity="${o}"/>`;
    };
    const goal = (d) => {
      const [x, y] = at(d, r);
      return `<path d="M${cx} ${cy}L${f1(x)} ${f1(y)}" stroke="${INK}" stroke-width="1.300" stroke-dasharray="4 4"/><circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="#fff" stroke="${INK}" stroke-width="1.700"/><circle cx="${f1(x)}" cy="${f1(y)}" r="1.900" fill="${INK}"/>`;
    };
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#c3cddb" stroke-width="1.500"/>${wedge(180, 46.6, RED, 0.36)}${wedge(0, 8.8, BLUE, 0.4)}${goal(180)}${goal(0)}${pic('hand-front', cx - 37, cy - 36, 74, 68.3)}
      ${small(10, 30, '47° off', { a: 'start', size: 19, w: 700, c: RED })}${small(144, 30, '9°', { a: 'end', size: 19, w: 700, c: BLUE })}${small(cx, 170, 'Aim', { size: 14, w: 700, c: INK })}
      <svg x="146" y="20" width="174" height="128" viewBox="6 34 548 403" overflow="hidden">${teamArt(2, 2.1)}</svg>${small(235, 170, 'Teamwork', { size: 14, w: 700, c: INK })}`;
  },
  // Yang 2026, TNSRE: the tapper films the tendon while it taps
  ultrasound() {
    const { a, b, c, d } = C.us;
    const speck = Array.from({ length: 95 }, (_, i) => `M${f1(178 + ((i * 67.3) % 134))} ${f1(14 + ((i * 41.7) % 98))}h${f1(2 + (i % 5) * 1.2)}`).join('');
    const tendon = 'M172 66C196 64 212 52 246 51S298 64 318 66L318 74C298 74 280 72 246 72S196 74 172 74Z';
    return `${card('us')}<linearGradient id="pcb" gradientUnits="userSpaceOnUse" x1="${f1((a[0] + b[0]) / 2)}" y1="${f1((a[1] + b[1]) / 2)}" x2="${f1((c[0] + d[0]) / 2)}" y2="${f1((c[1] + d[1]) / 2)}"><stop offset="0" stop-color="#ffd84d" stop-opacity="0.95"/><stop offset="1" stop-color="#ffd84d" stop-opacity="0.1"/></linearGradient>
      <path d="M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}L${f1(d[0])} ${f1(d[1])}L${f1(c[0])} ${f1(c[1])}Z" fill="url(#pcb)"/>
      <path d="M176 10H308A8 8 0 0 1 316 18V108A8 8 0 0 1 308 116H176A8 8 0 0 1 168 108V18A8 8 0 0 1 176 10Z" fill="#101828" stroke="#fff" stroke-width="3"/><clipPath id="pcu"><rect x="170" y="12" width="144" height="102" rx="6"/></clipPath>
      <g clip-path="url(#pcu)"><path d="${speck}" stroke="#8ea2c6" stroke-opacity="0.4" stroke-width="1.500" stroke-linecap="round"/><path d="M168 24C210 21 270 21 316 25" stroke="#c7d3e8" stroke-width="2" fill="none" stroke-opacity="0.6"/><path d="M168 104C200 91 288 91 316 105" stroke="#fff" stroke-width="5" fill="none"/><path d="M172 74C196 73 212 70 246 70S298 73 318 74L318 82C298 82 280 81 246 81S196 82 172 82Z" fill="#9fb2d4" fill-opacity="0.35"/>
        <g class="pc-hop"><path d="${tendon}" fill="#f7faff"/><path d="M174 70C198 69 214 62 246 61S296 69 316 70" stroke="#8fa2c4" stroke-width="1.200" fill="none"/></g></g>
      <path d="M224 78V87" stroke="#ffd84d" stroke-width="2.600"/><path d="M224 73l-5 8h10ZM224 92l-5 -8h10Z" fill="#ffd84d"/>
      ${small(180, 48, 'Tendon', { a: 'start', c: '#fff', w: 600, size: 12.5 })}${small(246, 110, 'Bone', { c: '#fff', w: 600, size: 12.5 })}${small(234, 87, 'it jumps', { a: 'start', c: '#ffd84d', w: 700, size: 12.5 })}`;
  },
  // Bae 2025, Frontiers in Stroke: how deep the trigger of the reflex sits
  depth() {
    const y = (mm) => 34 + mm * 5.6;
    const half = (x, mm, c, mood, when) => {
      const at = y(mm);
      return `<path d="M${x - 66} ${f1(at)}H${x + 70}" stroke="${c}" stroke-width="2.600" stroke-dasharray="7 5"/><g class="pc-press"><path d="M${x - 9} -40V${f1(at - 10)}A9 9 0 0 0 ${x + 9} ${f1(at - 10)}V-40Z" fill="#414b5c"/></g>
        <g class="pc-spark"><path d="M${x - 17} ${f1(at + 7)}l-7 6M${x} ${f1(at + 9)}v9M${x + 17} ${f1(at + 7)}l7 6" stroke="${c}" stroke-width="3" stroke-linecap="round"/></g>
        ${small(x + 16, 24, when, { a: 'start', size: 12.5, w: 600 })}${small(x + 71, f1(at - 7), `${mm} mm`, { a: 'end', size: 13, w: 700, c })}${small(x, 172, mood, { size: 17, w: 700, c })}`;
    };
    return `<path d="M0 34H320V152H0Z" fill="#f9e6de"/><path d="M0 34H320" stroke="#8a6a5c" stroke-width="2.500"/><path d="M0 41H320" stroke="#f0d3bd" stroke-width="5"/><path d="M160 34V152" stroke="#fff" stroke-width="3"/>
      ${half(80, 13.8, RED, 'Touchy', 'Before')}${half(238, 17.8, BLUE, 'Calmer', 'After')}<g transform="translate(160 22) rotate(-32) scale(0.62)"><path d="M0 -13H-18A13 13 0 0 0 -18 13H0Z" fill="#3f7ad0" stroke="#12397a" stroke-width="2"/><path d="M0 -13H18A13 13 0 0 1 18 13H0Z" fill="#fff" stroke="#12397a" stroke-width="2"/></g>`;
  },
  // Kibria 2024, ISMR: three arrows tell whether the tip is still on the tendon
  forces() {
    return `${card('on', 0, 160)}${card('off', 160, 160)}<path d="M160 14V166" stroke="#fff" stroke-width="4"/>
      <g transform="translate(22 20)"><circle r="11" fill="${GREEN}"/><path d="M-5 0.500L-1.500 4L5 -3.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(182 20)"><circle r="11" fill="${RED}"/><path d="M-4 -4L4 4M4 -4L-4 4" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></g>
      ${small(80, 171, 'On the tendon', { w: 700, c: INK, size: 14 })}${small(240, 171, 'Slipped off', { w: 700, c: INK, size: 14 })}`;
  },
  // Bae and Park 2023, TNSRE: the player, and what the player sees
  game() {
    const [w, h] = [P_.W, P_.H];
    const strip = (n, [x0, y0, x1, y1], m) => `<svg x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" viewBox="0 0 ${x1 - x0} ${y1 - y0}" overflow="hidden">${pic(`play-${n}`, -(x1 - x0) * m, 0, (x1 - x0) * 7, y1 - y0)}</svg>`;
    const lane = (x, top) => `<path d="M${top - 4} 26L${x - 27} 168H${x + 27}L${top + 4} 26Z" fill="#ffd84d" fill-opacity="0.13"/><path d="M${top - 4} 26L${x - 27} 168M${top + 4} 26L${x + 27} 168" stroke="#ffd84d" stroke-opacity="0.45" stroke-width="1.200"/>`;
    // a gesture that comes closer: far, nearer, near
    const come = (x, top, y, k, pose, c, side, late) => `<g class="pc-come${late ? ' is-late' : ''}" style="--x:${f1((top - x) * 0.8)}px;--y:${-y + 30}px"><g transform="translate(${x} ${y})"><circle r="${f1(62 * k)}" fill="${c}" fill-opacity="0.32"/><circle r="${f1(62 * k)}" fill="none" stroke="${c}" stroke-width="2"/><g transform="scale(${side * k} ${k})">${hand(pose)}</g></g></g>`;
    const ring = (x, pose, side) => `<g transform="translate(${x} 142)"><circle r="25" fill="none" stroke="#fff3b8" stroke-width="2.200" stroke-dasharray="6 5"/><g transform="scale(${side * 0.33} 0.33)">${hand(pose)}</g></g>`;
    const c = VIVID[1];
    const bits = CUBES.slice(0, 9).map(([q, far, size], n) => { const [x, y] = [212 + Math.cos(rad(q)) * far * 0.62, 118 + Math.sin(rad(q)) * far * 0.5]; return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(size * 0.55)}" height="${f1(size * 0.55)}" fill="${n % 3 ? VIVID[0][0] : '#fff'}" fill-opacity="0.9" transform="rotate(${f1(q)} ${f1(x)} ${f1(y)})"/>`; }).join('');
    return `<rect x="170" width="150" height="180" fill="#141b2a"/>${lane(212, 237)}${lane(280, 253)}${come(221, 237, 84, 0.21, 2, VIVID[0][0], -1, 0)}${come(270, 253, 70, 0.17, 10, c[0], 1, 1)}${ring(212, 2, -1)}${ring(280, 10, 1)}${bits}<g transform="translate(299 40) scale(0.72)"><path d="${NOTE}" fill="#ffd84d" stroke="#ffd84d" stroke-width="2.600" stroke-linejoin="round"/></g>
      <g transform="translate(-8 3) scale(0.6)">${pic('play', 0, 0, w, h)}${strip('L', P_.L, 0)}${strip('R', P_.R, 4)}</g>`;
  },
  // Bae 2020, Brain and Behavior: ten sessions, ten different pictures
  sessions() {
    const SPOTS = [[-34, -8, 24], [38, -30, 20], [-14, 46, 21], [12, -52, 18], [46, 20, 23], [-48, 26, 18], [2, 4, 26], [-36, -46, 19], [34, 52, 20], [52, -4, 17]];
    return `<radialGradient id="pcs"><stop offset="0" stop-color="#b3221a"/><stop offset="0.45" stop-color="#f08a2c" stop-opacity="0.85"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
      ${SPOTS.map(([x, y, r], i) => `<g transform="translate(${25 + (i % 5) * 35.5} ${34 + Math.floor(i / 5) * 50}) scale(0.218)">${brain(ART.brainT, '', `<circle class="pc-blink" style="--i:${i}" cx="${x}" cy="${y}" r="${r * 2.1}" fill="url(#pcs)"/>`)}</g>`).join('')}
      ${small(308, 58, '0.002', { a: 'end', size: 38, w: 700, c: RED })}${small(308, 80, 'out of 1', { a: 'end', size: 15, w: 600, c: INK })}
      <path d="M18 134H302" stroke="#cdd7e5" stroke-width="8" stroke-linecap="round"/><circle cx="19" cy="134" r="8" fill="${RED}" stroke="#fff" stroke-width="2"/>
      ${small(12, 162, '0: never the same', { a: 'start', w: 600, c: RED, size: 13.5 })}${small(308, 162, '1: always the same', { a: 'end', size: 13.5, w: 600 })}`;
  },
  shoulder: () => '<image data-src="assets/figures/card-shoulder.webp" width="320" height="180"/>',
  hand: () => '<image data-src="assets/figures/card-hand.webp" width="320" height="180"/>',
  // Bae 2017, Frontiers in Human Neuroscience: 23 healthy people
  speed: () => paces(1, [4, 0, 9]),
  // Bae 2017, ICORR: the same robot, healthy people and stroke survivors
  speedStroke() {
    const side = (x, who, zone, c, name, k) => `${small(x, 24, who, { w: 700, c: INK, size: 14.5 })}<g transform="translate(${x} 74) scale(0.58)">${brain(ART.brainL, '', map(1))}<circle cx="5" cy="-38" r="${k}" fill="none" stroke="#d8432b" stroke-width="4" stroke-opacity="0.45"/></g>${dial(x, 146, zone, c)}${small(x, 168, name, { w: 700, c, size: 15 })}`;
    return `${side(80, 'Healthy', 1, BLUE, 'Medium speed', 34)}${side(240, 'After a stroke', 2, RED, 'Fast speed', 34)}<path d="M160 16V164" stroke="#d5dde8" stroke-width="1.500"/>`;
  },
  // Lee 2017, ICORR: put on only the parts that are needed
  exo() {
    const knob = (x, name, c, part) => `<g transform="translate(${x} 156)" class="pc-sw ${part}"><rect x="-37" y="-10" width="34" height="20" rx="10" fill="#c3cddb"/><rect class="pc-on" x="-37" y="-10" width="34" height="20" rx="10" fill="${c}"/><circle class="pc-knob" cx="-13" r="8" fill="#fff"/></g>${small(x + 3, 161, name, { a: 'start', w: 700, c: INK, size: 14 })}`;
    return `${card('arm')}<g class="pc-part pc-elbow">${card('elbow')}</g><g class="pc-part pc-wrist">${card('wrist')}</g><g class="pc-part pc-hand">${card('hand')}</g>
      ${knob(52, 'Elbow', '#2f69c9', 'pc-elbow')}${knob(160, 'Wrist', '#3aa76d', 'pc-wrist')}${knob(262, 'Hand', '#e39a2d', 'pc-hand')}`;
  },
};
