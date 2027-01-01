/**
 * The pictures on the publication cards, 320 x 180 each. One still picture, one
 * idea: somebody who has never heard of the study should see what it is about.
 */
import { ART } from '../data/art.js?v=20261231c';
import { BODY } from '../data/bodies.js?v=20261231c';
import { INK, BLUE, RED, GREEN, PILL, f1, rad, t, pic, brain } from './draw.js?v=20261231c';
import { teamArt } from './figures-teams.js?v=20261231c';

const small = (x, y, s, o = {}) => t(x, y, s, { size: 13, fixed: true, ...o });
const card = (name, x = 0, w = 320) => pic(`card-${name}`, x, 0, w, 180);
const map = (v, extra = '') => `<image data-src="assets/figures/map-wrist.webp" x="-100" y="-75" width="200" height="150" opacity="${v}" ${extra}/>`;
const C = BODY.cards;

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

export const THUMBS = {
  // a paper that has no picture of its own yet
  paper: () =>
    `<path d="M108 30A8 8 0 0 1 116 22H184L212 50V150A8 8 0 0 1 204 158H116A8 8 0 0 1 108 150Z" fill="#fff" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/><path d="M184 22V42A8 8 0 0 0 192 50H212" fill="#e8f1fc" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>
      <path d="M124 52H168" stroke="${BLUE}" stroke-width="7" stroke-linecap="round"/><path d="M124 74H196M124 90H196M124 106H180M124 128H196M124 142H160" stroke="#c3cddb" stroke-width="5" stroke-linecap="round"/>`,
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
      ${small(8, 24, '47° off', { a: 'start', size: 19, w: 700, c: RED })}${small(146, 24, '9°', { a: 'end', size: 19, w: 700, c: BLUE })}${small(cx, 170, 'Aim', { size: 14, w: 700, c: INK })}
      <svg x="146" y="14" width="174" height="138" viewBox="78 4 482 424" overflow="hidden">${teamArt(2, 2)}</svg>${small(235, 170, 'Teamwork', { size: 14, w: 700, c: INK })}`;
  },
  // Yang 2026, TNSRE: the tapping tip is an ultrasound head, so it sees the tendon jump
  ultrasound() {
    const { ten, rest, bone, tip } = C.us;
    const name = (y, s, c, from, to) => `<path d="M${from}L${to}" stroke="${c}" stroke-width="1.400"/>${small(230, y, s, { a: 'start', w: 700, size: 13.5, c: INK })}`;
    const [x, up, down] = [ten[0] - 33, ten[1] - 9, rest[1] + 9];
    return `${card('us')}<ellipse cx="${rest[0]}" cy="${rest[1] + 1}" rx="24" ry="7.500" transform="rotate(-6 ${rest[0]} ${rest[1]})" fill="none" stroke="#ffd84d" stroke-width="1.500" stroke-dasharray="3 3"/>
      <path d="M${x} ${f1(down)}V${f1(up + 5)}M${x - 4.5} ${f1(up + 7)}L${x} ${f1(up)}L${x + 4.5} ${f1(up + 7)}" fill="none" stroke="#ffd84d" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>
      ${name(36, 'Ultrasound', '#7b8aa3', `${tip[0] + 33} ${tip[1] - 18}`, '225 32')}${small(230, 53, 'in the tip', { a: 'start', w: 700, size: 13.5, c: INK })}
      ${name(92, 'Tendon', '#7b8aa3', `${ten[0] + 25} ${ten[1] - 3}`, '225 87')}${small(230, 109, 'jumps 1 mm', { a: 'start', w: 700, size: 13.5, c: '#a85c00' })}
      ${name(150, 'Bone', '#7b8aa3', `${bone[0] + 28} ${bone[1] + 1}`, '225 145')}`;
  },
  // Bae 2025, Frontiers in Stroke: how deep the tip must press before the muscle jumps, before and after the medication
  depth() {
    const was = C.d0.tip[1];
    const half = (x, k, when, name, mm, c) => {
      const { top, tip } = C[k];
      const at = x + 26;
      const go = `<path d="M${x} ${top[1]}H${x + 158}" stroke="#fff" stroke-width="1.500" stroke-dasharray="4 4"/><path d="M${at} ${top[1] + 3}V${f1(tip[1] - 6)}M${at - 5} ${f1(tip[1] - 8)}L${at} ${f1(tip[1] - 1)}L${at + 5} ${f1(tip[1] - 8)}M${at - 12} ${tip[1]}H${x + 66}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<svg x="${x}" y="0" width="158" height="180" viewBox="0 0 158 180" overflow="hidden">${card(k, 0, 160)}</svg>${go}
        ${t(name, 23, when, { a: 'start', size: 15, fixed: true, w: 700, c: INK })}<rect x="${x + 7}" y="${f1(tip[1] + 10)}" width="72" height="26" rx="13" fill="#fff"/>${small(x + 43, tip[1] + 28.5, `${mm} mm`, { size: 15.5, w: 700, c })}`;
    };
    return `${half(0, 'd0', 'Before', 8, 13.8, RED)}${half(162, 'd1', 'After', 186, 17.8, BLUE)}
      <path d="M168 ${was}H316" stroke="${RED}" stroke-width="2.200" stroke-dasharray="5 4"/>
      <circle cx="160" cy="23" r="19" fill="#fff"/><g transform="translate(160 23)">${PILL(30)}</g>`;
  },
  // Kibria 2024, ISMR: the push on the tip tells whether it is still on the tendon
  forces() {
    const arrow = (d, head, c) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}${head}" stroke="#fff" stroke-width="9"/><path d="${d}${head}" stroke="${c}" stroke-width="4.500"/></g>`;
    return `${card('on', 0, 160)}${card('off', 160, 160)}
      ${arrow('M106 16V50', 'M99 43L106 51L113 43', GREEN)}${arrow('M282 30L305 37', 'M299 28L306 37L296 43', RED)}
      <g transform="translate(20 20)"><circle r="11" fill="${GREEN}"/><path d="M-5 0.500L-1.500 4L5 -3.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g><g transform="translate(180 20)"><circle r="11" fill="${RED}"/><path d="M-4 -4L4 4M4 -4L-4 4" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/></g>
      ${small(80, 172, 'On the tendon', { w: 700, c: INK, size: 14.5 })}${small(236, 172, 'Slipped off', { w: 700, c: INK, size: 14.5 })}`;
  },
  // Bae and Park 2023, TNSRE: the player, the lanes, and the gestures to match
  game: () => card('game'),
  // Bae 2020, Brain and Behavior: ten sessions, ten different pictures
  sessions() {
    const SPOTS = [[-34, -8, 24], [38, -30, 20], [-14, 46, 21], [12, -52, 18], [46, 20, 23], [-48, 26, 18], [2, 4, 26], [-36, -46, 19], [34, 52, 20], [52, -4, 17]];
    return `<radialGradient id="pcs"><stop offset="0" stop-color="#b3221a"/><stop offset="0.45" stop-color="#f08a2c" stop-opacity="0.85"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
      ${small(160, 23, 'Same movement, ten sessions', { size: 15, w: 700, c: INK })}
      ${SPOTS.map(([x, y, r], i) => `<g transform="translate(${36 + (i % 5) * 62} ${63 + Math.floor(i / 5) * 61}) scale(0.285)">${brain(ART.brainT, '', `<circle cx="${x}" cy="${y}" r="${r * 2.1}" fill="url(#pcs)"/>`)}</g>`).join('')}
      ${small(160, 173, 'Ten different answers', { size: 15, w: 700, c: RED })}`;
  },
  // the patent: one motor, two movements of the arm
  shoulder() {
    const arrow = (d, c) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#fff" stroke-width="9"/><path d="${d}" stroke="${c}" stroke-width="4.200"/></g>`;
    return `<image data-src="assets/figures/card-shoulder.webp" width="320" height="180"/>${arrow('M112 141V171M105 148L112 140L119 148M105 164L112 172L119 164', BLUE)}${arrow('M135 151L175 160M140.500 158L134 150.500L143 147M169.500 153L176 160.500L167 164', GREEN)}`;
  },
  hand: () => '<image data-src="assets/figures/card-hand.webp" width="320" height="180"/>',
  // Bae 2017, Frontiers in Human Neuroscience: 23 healthy people
  speed: () => paces(1, [4, 0, 9]),
  // Bae 2017, ICORR: which of three speeds the brain answers, healthy people and stroke survivors
  speedStroke() {
    const row = (y, who, best, low, back) =>
      `${small(10, y + 5, who, { a: 'start', w: 700, c: INK, size: 14.5 })}<rect x="${90 + best * 75}" y="${y - 31}" width="72" height="62" rx="14" fill="${back}"/>${[0, 1, 2].map((i) => `<g transform="translate(${126 + i * 75} ${y}) scale(0.37)">${brain(ART.brainL, '', map(i === best ? 1 : low[i]))}</g>`).join('')}`;
    return `${row(40, 'Healthy', 1, [0.06, 0, 0.12], '#d6e4fb')}${row(112, 'Stroke', 2, [0.12, 0, 0], '#f9d9d5')}
      ${['slow', 'medium', 'fast'].map((n, i) => small(126 + i * 75, 168, n, { w: 700, size: 14.5, c: INK })).join('')}`;
  },
  // Lee 2017, ICORR: one robot in three parts, on the elbow, the wrist and the hand; an arrow for the way each joint is moved
  exo() {
    const turn = (x, y, r, a, b, c) => {
      const p = (d, q = r) => [x + q * Math.cos(rad(d)), y - q * Math.sin(rad(d))];
      const head = (d, s) => [18, -18].map((w) => p(d + s * (6.6 / r) * 57.3, r + (w / 18) * 5.4)).map((q) => q.map(f1).join(' '));
      const [u, v] = [p(a), p(b)].map((q) => q.map(f1).join(' '));
      const [h, k] = [head(a, -1), head(b, 1)];
      const d = `M${u}A${r} ${r} 0 0 1 ${v}M${h[0]}L${u}L${h[1]}M${k[0]}L${v}L${k[1]}`;
      return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#fff" stroke-width="8"/><path d="${d}" stroke="${c}" stroke-width="3.600"/></g>`;
    };
    const name = (x, s, c) => small(x, 160, s, { w: 700, size: 15, c });
    return `<image data-src="assets/figures/card-exo.webp" width="320" height="180"/>${turn(236, 99, 70, 146, 109, BLUE)}${turn(104, 96, 38, 124, 58, GREEN)}${turn(46, 92, 50, 116, 74, '#c26a00')}
      ${name(62, 'Hand', '#9a5a06')}${name(122, 'Wrist', '#1d7343')}${name(236, 'Elbow', BLUE)}`;
  },
};
