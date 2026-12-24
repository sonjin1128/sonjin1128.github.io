/**
 * Moving figures. Each scene: body() returns SVG markup; init(svg) returns
 * { scroll(p), live(time, dt) }. scroll(p): scroll progress 0..1.
 * - Numbers come from the cited paper.
 * - The person is one round, glossy blue toy everywhere: a ball for a head, no face.
 *   Brain and arm muscles inside it come from a real anatomical model.
 * - The robots are solid models: figures3d.js, loaded when they come near.
 * - Colour separates movements. Red, blue and green are the colours the VR
 *   game itself uses for its three gestures.
 */
import { ART } from '../data/art.js?v=20261224b';
import { BODY } from '../data/bodies.js?v=20261224b';
import { tap, depth } from './figures-tap.js?v=20261224b';
import { teams } from './figures-teams.js?v=20261224b';
import { air } from './figures-air.js?v=20261224b';
import { loopWide, loopPhone } from './figures-loop.js?v=20261224b';
import { story } from './figures-story.js?v=20261224b';
import {
  INK, SEC, GRID, BLUE, RED, VIVID, clamp, seg, lin, lerp, rad, f1, set, show, parts, t, TYPE, wrap180,
  mixer, brain, scale, fade, along, draw, player, pic, pictures,
} from './draw.js?v=20261224b';

/* ══ Measure 3. Force direction — Bae 2026 (JNER), Fig. 4 ════════════════ */
const ERR = [8.8, 7.6, 17.8, 24.5, 46.6, 21.8, 24.3, 11.8];
const S_ = BODY.seated;
const [CX, CY, CR] = [...S_.hand, 110]; // around the hand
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
    return `${pic('seated', 0, 0, 560, 460)}<circle cx="${CX}" cy="${CY}" r="${CR}" fill="#fff" fill-opacity="0.62" stroke="#b9c3d1" stroke-width="1.500"/>
      ${fans}${goals}<g data-k="tries0" opacity="0.5"/><g data-k="tries4" opacity="0.5"/>${pic('seated-hand', S_.box[0], S_.box[1], S_.box[2] - S_.box[0], S_.box[3] - S_.box[1])}<g data-k="now"/>${vals}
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
const activity = (name, w, h, k) => `<image data-k="${k}" data-src="assets/figures/map-${name}.webp" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}"/>`;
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

/* ══ Journey: a small walker crosses the map ═════════════════════════════
   On foot within a country, by plane over the sea. He starts out small, in Busan. */
const BUSAN = [139.3, 169]; // on the map of Korea and Japan
const STOPS = [
  ['Busan', 'Born and raised', ''],
  ['Shiga', 'Ritsumeikan University', '2011'],
  ['Osaka', 'Osaka University', '2013'],
  ['Daegu', 'DGIST', '2015'],
  ['Daejeon', 'KAIST', '2021'],
  ['Chicago', 'Northwestern University', '2023'],
];
const FLY = [true, false, true, false, true];
const LIFT = [0.13, 0.1, 0.3, 0.1]; // how high each way arches
const WHEN_ = [0.1, 0.27, 0.42, 0.6, 0.74, 0.965]; // departure, then the arrival at every stop
const MAPS = {
  wide: { asia: [1.12, 6, 34], us: [1, 606, 40], mid: [560, -46], size: [18, 15], box: [1080, 498], bag: [456, 26, (i) => [30, 204, 420, 634, 848][i]], fades: [[452, 0, 526, 0, 0], [646, 0, 712, 0, 1]], me: 1.1 },
  phone: { asia: [0.727, 0, 6], us: [0.6, 62, 246], mid: [20, 300], size: [14.5, 12.5], box: [342, 562], bag: [496, 23, (i) => 34 + i * 68.500], fades: null, me: 0.76 },
};
/* name offsets: x, y, side */
const NAMES = {
  wide: [[14, 26, 'start'], [22, -24, 'start'], [-4, 32, 'middle'], [18, -2, 'start'], [16, -22, 'start'], [0, 34, 'middle']],
  phone: [[13, 13, 'start'], [72, -60, 'end'], [-6, 28, 'middle'], [13, -6, 'start'], [12, -18, 'start'], [0, 30, 'middle']],
};
const LANDS = {
  wide: [['South Korea', 8, 356], ['Japan', 330, 356], ['United States', 686, 226]],
  phone: [['South Korea', 2, 214], ['Japan', 206, 214], ['United States', 122, 408]],
};
/* a landmark for every stop, feet at 0,0: where it stands, and how large */
const SIGHTS = {
  wide: [[136, 306, 1], [474, 178, 1], [313, 297, 1], [98, 240, 0.95], [58, 180, 0.95], [846, 197, 1.05]],
  phone: [[70, 191, 0.76], [318, 52, 0.8], [186, 196, 0.72], [57, 146, 0.72], [33, 98, 0.72], [200, 343, 0.8]],
};
const thin = `stroke="${INK}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"`;
const LANDMARK = [
  // Gwangan Bridge in Busan, and a gull
  `<path d="M-31 1q6.200 -3.500 12.400 0t12.400 0t12.400 0t12.400 0t12.400 0" fill="none" stroke="#6fa3e3" stroke-width="2.400" stroke-linecap="round"/><path d="M-23 -9.500V-17M-17.500 -9.500V-25M-5.500 -9.500V-20M0 -9.500V-17.500M5.500 -9.500V-20M17.500 -9.500V-25M23 -9.500V-17" stroke="#8a97aa" stroke-width="1.200"/><path d="M-32 -11Q-18 -15 -11.500 -35Q0 -1 11.500 -35Q18 -15 32 -11" fill="none" stroke="${INK}" stroke-width="4.600" stroke-linejoin="round"/><path d="M-32 -11Q-18 -15 -11.500 -35Q0 -1 11.500 -35Q18 -15 32 -11" fill="none" stroke="#3f7ad0" stroke-width="2.200" stroke-linejoin="round"/><path d="M-14 -1V-37H-9V-1ZM9 -1V-37H14V-1Z" fill="#fff" ${thin}/><path d="M-33 -11H33V-6.500H-33Z" fill="#fff" ${thin}/><path d="M17 -47q3.500 -5 6.500 -0.500q3.500 -4.500 7 -0.500" fill="none" stroke="${INK}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>`,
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
  const pts = [on(M.asia, BUSAN), ...ART.map.asia.pts.map((q) => on(M.asia, q.at)), on(M.us, ART.map.us.pts[0].at)];
  const LASTLEG = pts.length - 2;
  const legs = pts.slice(1).map((b, i) => {
    const a = pts[i];
    if (i === LASTLEG) return `M${f1(a[0])} ${f1(a[1])}Q${M.mid.join(' ')} ${f1(b[0])} ${f1(b[1])}`;
    const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * LIFT[i] * 2 * 0.62];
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
            return `<g data-k="name${i}"><text x="${f1(x + dx)}" y="${f1(y + dy)}" font-size="${s1}" font-weight="700" fill="${INK}" ${style}>${STOPS[i][0]}${STOPS[i][2] ? ` <tspan fill="${BLUE}" font-weight="600">${STOPS[i][2]}</tspan>` : ''}</text><text x="${f1(x + dx)}" y="${f1(y + dy + s1 * 1.12)}" font-size="${s2}" font-weight="500" fill="${SEC}" ${style}>${STOPS[i][1]}</text></g>`;
          })
          .join('')}${WALKER}${bag}`;
    },
    init(svg) {
      const k = parts(svg);
      const at_ = legs.map((_, i) => along(k[`leg${i}`]));
      const long = legs.map((_, i) => k[`leg${i}`].getTotalLength());
      return {
        scroll(p) {
          const cut = WHEN_;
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
          // a boy leaves home, a student arrives
          const grown = lerp(0.74, 1, seg(p, cut[0], cut[1] - 0.035));
          k.me.setAttribute('transform', `translate(${f1(me[0])} ${f1(me[1])}) scale(${(M.me * grown).toFixed(3)})`);
          show(k.man, air > 0.5 ? 0 : 1);
          k.man.setAttribute('transform', `translate(0 -3) scale(${f1(face)} 1)`);
          stride(k, steps, steps ? 1 : 0);
          show(k.plane, air > 0.5 ? 1 : 0);
          // the plane never flies upside down: flying left, it is mirrored first
          const nose = face < 0 ? wrap180(180 - turn) : turn;
          k.plane.setAttribute('transform', `translate(0 ${f1(-14 * air)}) scale(${(face * lerp(0.7, 1.12, air)).toFixed(2)} ${lerp(0.7, 1.12, air).toFixed(2)}) rotate(${f1(nose * 0.8)})`);
          const doctor = p > cut[3] ? 1 : 0; // from the Ph.D. in Daegu on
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
            // … and what was learned there flies into the row below; home is only home
            const n = i - 1;
            if (n < 0) return;
            const go = lin(p, cut[i] - 0.035, cut[i] + (i === pts.length - 1 ? 0.02 : 0.035));
            const e = go * go * (3 - 2 * go);
            const [by, , bx] = M.bag;
            const pop = 1 + 0.22 * Math.sin(Math.PI * lin(go, 0.8, 1));
            show(k[`pack${n}`], go > 0 ? Math.min(1, go * 6) : 0);
            k[`pack${n}`].setAttribute('transform', `translate(${f1(lerp(pts[i][0], bx(n), e))} ${f1(lerp(pts[i][1] - 46, by, e * e))}) scale(${(lerp(0.45, 1, e) * pop).toFixed(3)})`);
            show(k[`word${n}`], 0.42 + 0.58 * seg(go, 0.8, 1));
          });
          draw(k.belt, [2, 3, 4, 5].reduce((sum, i) => sum + 0.25 * lin(p, cut[i] + 0.004, cut[i] + 0.018), 0));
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
      import('./figures3d.js?v=20261224b')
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
  story,
  loopWide,
  loopPhone,
  tap,
  depth,
  direction,
  teams,
  hand: solid('hand', true),
  shoulder: solid('shoulder', true),
  gestures,
  aih: air,
  speed: solid('speed', true),
  mapWide: mapScene('wide'),
  mapPhone: mapScene('phone'),
};

