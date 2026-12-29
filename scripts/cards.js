/**
 * The pictures on the publication cards, 320 x 180 each. One still picture, one
 * idea: somebody who has never heard of the study should see what it is about.
 */
import { ART } from '../data/art.js?v=20261229c';
import { BODY } from '../data/bodies.js?v=20261229c';
import { INK, BLUE, RED, GREEN, PILL, f1, rad, t, pic, brain } from './draw.js?v=20261229c';
import { teamArt } from './figures-teams.js?v=20261229c';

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
    return `<image data-src="assets/figures/card-shoulder.webp" width="320" height="180"/>${arrow('M26 96Q12 130 22 164M19 102L26 96L30 104M15 159L22 164L27 156', BLUE)}${arrow('M72 164L150 146M80 156L72 164L83 168M139 142L150 146L142 154', GREEN)}`;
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
  // Lee 2017, ICORR: one robot for hand, wrist and elbow. It moves a stiff arm, and every joint feels how stiff it is
  exo() {
    const [hand, wrist, elbow] = ['#d97706', '#1f8a4d', BLUE];
    const rod = (x1, y1, x2, y2, w, c) => [['#fff', w + 4.4], [c, w]].map(([k, v]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${k}" stroke-width="${v}" stroke-linecap="round"/>`).join('');
    const strap = (x, y, w, h, c, a = 0) => `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${w}" height="${h}" rx="${f1(w * 0.42)}" transform="rotate(${a} ${x} ${y})" fill="${c}" stroke="#fff" stroke-width="4.400" paint-order="stroke"/>`;
    const dial = (x, y, r, a, c) => {
      const p = (d, q) => `${f1(x + q * Math.cos(rad(d)))} ${f1(y - q * Math.sin(rad(d)))}`;
      const part = (d, e, k) => `<path d="M${p(d, r * 0.66)}A${f1(r * 0.66)} ${f1(r * 0.66)} 0 0 1 ${p(e, r * 0.66)}" stroke="${k}"/>`;
      const disc = (q, k) => `<circle cx="${x}" cy="${y}" r="${f1(q)}" fill="${k}"/>`;
      return `${disc(r + 2.4, '#fff')}${disc(r, c)}${disc(r * 0.85, '#fff')}<g fill="none" stroke-width="${f1(r * 0.27)}">${part(205, 133, '#5fb98a')}${part(127, 53, '#f0b440')}${part(47, -25, '#d9574c')}</g><path d="M${p(a + 90, r * 0.11)}L${p(a, r * 0.6)}L${p(a - 90, r * 0.11)}Z" fill="${INK}"/>${disc(r * 0.14, INK)}`;
    };
    const name = (x, s, c) => small(x, 170, s, { w: 700, size: 15, c });
    return `<path d="M62.6 111.3L63.1 111.8L63.2 112.4L62.8 113L62.3 113.1L38.2 112.5L36.6 112.7L34.8 113.6L33.4 115.1L32.7 117.1L32.9 119.2L33.5 120.6L34.5 121.8L35.8 122.6L37.3 123.1L65.3 123.8L66.1 124.2L66.2 125.1L65.5 125.6L50.5 125.6L49.4 125.8L48 126.5L46.9 127.6L46.1 128.9L45.7 130.4L45.8 131.9L46.1 133L46.9 134.3L48.1 135.3L49.4 136L51 136.2L82.6 136.2L85 137L88.7 137.2L90.2 137.8L91.2 139L91.7 140.1L91.8 141.5L91.5 142.7L90.9 143.6L90.1 144.3L87 145.8L85.6 146.9L84.5 148.5L84 150.6L84.3 152.9L85.5 154.9L87 156.2L89.2 156.9L90.4 157L91.9 156.7L115.9 150.4L118.4 149L139.8 133.3L140.9 132.6L144 131.9L145.3 132L149.3 132.9L196.9 137.8L201.3 138.1L249.8 140L252.1 139.9L254.7 139.5L259 138.2L262.9 136L266.4 133.1L269.2 129.6L271.3 125.6L290.6 65L311.3 -2L259.8 -2L244.6 51.1L233.4 91L232.6 92.5L231.2 93.6L229.2 94L201.9 94L197.3 94.2L146.9 101.4L145.7 101.1L126.6 91.9L124.6 91.3L85.8 90L43.9 86.3L42.4 86.6L40.6 87.5L39.5 88.7L38.8 90.6L38.7 92.2L39.3 94.1L40.3 95.4L41.6 96.3L43.6 96.9L71.7 99.4L72.4 99.8L72.5 100.6L72.1 101L71.6 101.1L34.7 99.4L32.8 99.9L31.5 100.7L30.4 102L29.8 103.5L29.8 105.5L30.5 107.5L31.9 109L33.8 109.9Z" fill="#c5d6f3"/><path d="M84.1 149.8L84.1 151.8L84.3 152.9L85.5 154.9L86.4 155.8L87.5 156.4L89.8 157L91.9 156.7L115.1 150.7L118.4 149L139.8 133.3L140.9 132.7L143.9 131.9L145.4 132L149.3 132.9L197.3 137.8L249.8 140L252.5 139.9L256.5 139.1L260.6 137.4L262.9 136L266.1 133.4L267.9 131.4L270.4 127.7L271.9 123.9L290.6 65L311.3 -2L306.3 -2L287.6 58.5L268.9 117.4L267.2 121.5L264.9 124.9L263.1 126.9L259.9 129.5L257.7 130.9L253.5 132.6L249.4 133.4L246.8 133.5L194.3 131.3L146.2 126.4L142.4 125.5L140.9 125.4L137.9 126.2L136.8 126.8L115.4 142.5L112.9 143.9L88.4 150.3L86.2 150.4Z" fill="#adc3e8"/>
      ${rod(250, 117, 268.3, 55.7, 12, elbow)}${strap(269.1, 52.8, 18, 62, elbow, -73.4)}${rod(204, 117, 250, 117, 12, elbow)}${strap(204, 116, 14, 56, elbow)}
      ${rod(120, 115, 190, 116.5, 10.5, wrist)}${rod(109, 114, 63, 113, 8.5, hand)}${strap(109, 114, 11, 54, hand)}${strap(61, 111.4, 9.5, 58, hand)}
      ${dial(250, 117, 29, 12, elbow)}${dial(151, 117, 21.5, 70, wrist)}${dial(86, 113, 16.5, 120, hand)}
      <path d="M192.8 78.4A69 69 0 0 1 227.5 51.8M219.1 48.7L227.5 51.8L222.7 59.3M201.4 75.7L192.8 78.4L192.1 69.5" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${small(24, 45, 'How stiff?', { a: 'start', w: 700, size: 21, c: INK })}${name(86, 'Hand', '#9a5a06')}${name(151, 'Wrist', '#1d7343')}${name(250, 'Elbow', BLUE)}`;
  },
};
