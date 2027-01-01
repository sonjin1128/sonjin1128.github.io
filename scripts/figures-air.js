/**
 * Acute intermittent hypoxia — pilot study, SfN 2026 poster. Four steps: the air
 * that turns between normal and low oxygen, how it may work, the reflex measured
 * before and after in one person, and where all seven people stood 90 minutes
 * later. Strength and reflex changes are the poster's numbers. The way from the
 * neck to the spinal cord after Vose 2022 (Exp Neurol 347:113891).
 */
import { BODY } from '../data/bodies.js?v=20261231c';
import { skinView } from './skin.js?v=20261231c';
import { BLUE, RED, GREEN, INK, SEC, seg, lin, lerp, rad, f1, set, show, parts, player, pic, poly, along, draw, mixer, t } from './draw.js?v=20261231c';

const A = BODY.breath;
const [DX, DY] = [-10, 4]; // where the person stands
const on = ([x, y]) => [x + DX, y + DY];
const ROUNDS = 15;
const [LOW, ROOM] = ['#22406f', '#cfe2fb']; // the two kinds of air
const SERO = '#c2378f'; // serotonin
const AMBER = '#e08a00';

/* ── the wheel of air: half of it normal, half of it low, a dot for every percent of oxygen ── */
const [WX, WY, R1, R0] = [414, 156, 104, 66];
const at = (deg, r) => [WX + Math.cos(rad(deg)) * r, WY + Math.sin(rad(deg)) * r];
const half = (a0) => {
  const [p, q, u, v] = [at(a0 + 2, R1), at(a0 + 178, R1), at(a0 + 177, R0), at(a0 + 3, R0)];
  return `M${f1(p[0])} ${f1(p[1])}A${R1} ${R1} 0 0 1 ${f1(q[0])} ${f1(q[1])}L${f1(u[0])} ${f1(u[1])}A${R0} ${R0} 0 0 0 ${f1(v[0])} ${f1(v[1])}Z`;
};
const dots = (n, a0, c) => {
  const rows = n > 12 ? [[78, 9], [92, 12]] : [[78, 4], [92, 5]];
  return rows.flatMap(([r, m]) => Array.from({ length: m }, (_, i) => at(a0 + 12 + ((i + 0.5) * 156) / m, r))).map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="4.600" fill="${c}"/>`).join('');
};
const [HX, HY] = on(A.hose);
const HOSE = `M${f1(HX)} ${f1(HY)}C${f1(HX + 34)} ${f1(HY + 30)} ${f1(HX + 58)} ${f1(HY + 58)} ${f1(HX + 88)} ${f1(HY + 48)}S${WX - R1 - 44} ${WY} ${WX - R1 - 4} ${WY}`;
const [BUBBLES, PIECES] = [20, 40]; // dots in the hose; pieces of its air, each in its own colour
const ROUND = 5; // seconds for one round: normal air, then low oxygen; it goes on for as long as somebody looks
const WAY = 3; // seconds from the wheel to the mask
const tone = mixer(ROOM, LOW);
/* two stopwatches: each air is given for one minute, one after the other */
const WATCH = [[WX - 64, 'Normal air', '#3f7ad0'], [WX + 64, 'Low oxygen', LOW]];
const [CY, CR] = [298, 20]; // where they stand, and the radius of the face
/** the part of the face that has gone by, u from 0 to 1 */
const pie = (u) => {
  const a = Math.min(u, 0.9999) * 2 * Math.PI;
  return `M0 0V${-CR}A${CR} ${CR} 0 ${a > Math.PI ? 1 : 0} 1 ${f1(CR * Math.sin(a))} ${f1(-CR * Math.cos(a))}Z`;
};
/** the air that leaves the wheel after so many rounds: 0 normal, 1 low; the change takes a moment */
const airAt = (r) => {
  const u = ((r % 1) + 1) % 1;
  return u < 0.25 ? 1 - seg(u, -0.02, 0.02) : u < 0.75 ? seg(u, 0.48, 0.52) : 1 - seg(u, 0.98, 1.02);
};

/* ── how it may work ── */
const CORD = A.cord.map(on);
const STEM = on(A.stem);
const NECK = on(A.car);
const WHY = [
  ['The neck notices.', 'It feels the low oxygen.', AMBER],
  ['The brainstem answers.', 'It sends down serotonin.', SERO],
  ['Nerve cells wake up.', 'The same order does more.', BLUE],
];
const [KX, KY] = [296, 308]; // the volume knob

/* ── measured ── */
const [MX, MY, MW, MH] = [250, 42, 306, 292];
const SKIN = MY + 150;
const K = 6.4;
const [BEFORE, AFTER] = [9.2, 5.6]; // mm, one person, drawn from the poster's curves
const view = skinView({ id: 'az', k: K, half: MW / 2 / K + 0.5, floor: 30, bone: 20.5, labels: false });

/* change after 90 minutes, in percent: reflex threshold, elbow strength */
const PEOPLE = [[-9, 36], [-9, 6], [43, 25], [-25, 7], [-3, -27], [-11, -41], [-18, -20]];
const [OX, OY] = [280, 222];
const place = ([thr, mvc]) => [OX + mvc * 5.1, OY + (thr > 0 ? 24 + thr * 2.3 : -24 + thr * 4.7)];
const PERSON = 'M-8.500 13C-8.500 4 -5 0.500 0 0.500S8.500 4 8.500 13Z';

const TABS = ['Breathe', 'Why', 'Measure', 'Result'];
const TAB_Y = 450;
const tabX = (i) => 73 + i * 138;
const LONG = [Infinity, 7, 6, 3.2];
const STILL = ROUND * 0.8; // the moment shown without motion: both kinds of air are in the hose

export const air = {
  body() {
    const wheel = `<g data-k="wheel"><path d="${half(0)}" fill="${ROOM}"/><path d="${half(180)}" fill="${LOW}"/>${dots(21, 0, BLUE)}${dots(9, 180, '#fff')}</g>
      <circle cx="${WX}" cy="${WY}" r="${R1}" fill="none" stroke="#8fa8cc" stroke-width="1.500"/><circle cx="${WX}" cy="${WY}" r="${R0}" fill="#fff" stroke="#8fa8cc" stroke-width="1.500"/>`;
    const hose = `<path d="${HOSE}" fill="none" stroke="#8fa8cc" stroke-width="26"/><path d="${HOSE}" fill="none" stroke="#fff" stroke-width="23"/>
      <g fill="none" stroke-width="23">${Array.from({ length: PIECES }, (_, i) => `<path data-k="a${i}" stroke="${ROOM}"/>`).join('')}</g><path d="${HOSE}" fill="none" stroke="#fff" stroke-opacity="0.2" stroke-width="23" stroke-dasharray="2.500 5"/>
      ${Array.from({ length: BUBBLES }, (_, i) => `<circle data-k="b${i}" r="4.600"/>`).join('')}<path data-k="hose" d="${HOSE}" fill="none"/>
      <rect x="${WX - R1 - 16}" y="${WY - 18}" width="24" height="36" rx="7" fill="#33435e"/>`;
    const who = PEOPLE.map((p, i) => `<g data-k="p${i}"><circle r="19" fill="#fff" stroke="${p[0] < 0 ? RED : BLUE}" stroke-width="2.500"/><g fill="${p[0] < 0 ? RED : BLUE}"><circle cy="-5.500" r="5.600"/><path d="${PERSON}"/></g></g>`).join('');
    const down = poly(CORD.slice(1, 15));
    const mark = (a, r, l) => `<path d="M${f1(Math.cos(rad(a)) * r)} ${f1(Math.sin(rad(a)) * r)}L${f1(Math.cos(rad(a)) * (r + l))} ${f1(Math.sin(rad(a)) * (r + l))}"/>`;
    const text = (n, i) => `<g data-k="y${i}"><circle cx="266" cy="${44 + i * 66}" r="14" fill="${n[2]}"/>${t(266, 50 + i * 66, i + 1, { size: 17, c: '#fff', w: 700, fixed: true })}${t(290, 46 + i * 66, n[0], { a: 'start', size: 18, c: INK, w: 700 })}${t(290, 68 + i * 66, n[1], { a: 'start', size: 15 })}</g>`;
    return `<g data-k="manA">${pic('breath', DX, DY, A.size[0], A.size[1])}</g><g data-k="manB">${pic('breath-x', DX, DY, A.size[0], A.size[1])}</g>
      <g data-k="g0">${hose}${wheel}
        ${t(WX, WY + 10, '', { size: 46, w: 700, k: 'o2', fixed: true })}${t(WX, WY + 32, 'oxygen', { size: 16, fixed: true })}
        ${WATCH.map(([x, name, c], i) => `<g data-k="m${i}"><g transform="translate(${x} ${CY})"><path d="M0 -${CR + 9}V-${CR}M${f1(CR * 0.74 + 1)} -${f1(CR * 0.74 + 1)}l4 -4" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
            <circle r="${CR + 3}" fill="#fff" stroke="${c}" stroke-width="3.500"/><path data-k="pie${i}" fill="${c}" fill-opacity="0.32"/><path data-k="hand${i}" d="M0 0V-${CR - 3}" stroke="${c}" stroke-width="3.500" stroke-linecap="round"/><circle r="3" fill="${c}"/></g>
            ${t(x, CY + 43, name, { size: 17, w: 700, c })}${t(x, CY + 62, '1 minute', { size: 16 })}</g>`).join('')}
        ${Array.from({ length: ROUNDS }, (_, i) => `<circle data-k="q${i}" cx="${f1(WX - 112 + i * 16)}" cy="380" r="5.500" fill="#dbe4f1"/>`).join('')}
        ${t(WX, 405, '', { size: 16, k: 'count' })}</g>
      <g data-k="g1">
        <path data-k="up" pathLength="1" d="M${f1(NECK[0])} ${f1(NECK[1])}Q${f1(NECK[0] + 3)} ${f1((NECK[1] + STEM[1]) / 2)} ${f1(STEM[0])} ${f1(STEM[1])}" fill="none" stroke="${AMBER}" stroke-width="5" stroke-linecap="round"/>
        <path data-k="flood" pathLength="1" d="${down}" fill="none" stroke="${SERO}" stroke-width="13" stroke-linecap="round" stroke-opacity="0.75"/><path data-k="run" d="${down}" fill="none"/>
        ${Array.from({ length: 9 }, (_, i) => `<circle data-k="s${i}" r="4" fill="#fff"/>`).join('')}
        <circle data-k="ping" cx="${f1(NECK[0])}" cy="${f1(NECK[1])}" fill="none" stroke="${AMBER}" stroke-width="3"/><circle data-k="sensor" cx="${f1(NECK[0])}" cy="${f1(NECK[1])}" r="7" fill="${AMBER}" stroke="#fff" stroke-width="2.500"/>
        <circle data-k="glow" cx="${f1(STEM[0])}" cy="${f1(STEM[1])}" r="24" fill="${SERO}"/><circle data-k="stem" cx="${f1(STEM[0])}" cy="${f1(STEM[1])}" r="9" fill="${SERO}" stroke="#fff" stroke-width="2.500"/>
        ${WHY.map(text).join('')}
        <g data-k="amp"><g transform="translate(${KX} ${KY})"><g stroke="#b5c2d6" stroke-width="3" stroke-linecap="round">${[-220, -180, -140, -100, -60, -20, 20, 40].map((a) => mark(a, 46, 6)).join('')}</g>
            <path data-k="arc" pathLength="1" d="M${f1(Math.cos(rad(-220)) * 52)} ${f1(Math.sin(rad(-220)) * 52)}A52 52 0 1 1 ${f1(Math.cos(rad(40)) * 52)} ${f1(Math.sin(rad(40)) * 52)}" fill="none" stroke="${SERO}" stroke-width="6" stroke-linecap="round"/>
            <circle r="37" fill="#0b1b3a" fill-opacity="0.10" cy="4"/><circle r="36" fill="#fff" stroke="#93a4bf" stroke-width="2"/><g data-k="knob"><path d="M14 0H29" stroke="${INK}" stroke-width="7" stroke-linecap="round"/></g></g>${t(KX, KY + 66, 'Volume', { size: 15.5, w: 600, c: INK })}
          ${t(370, 258, 'Command to move', { a: 'start', size: 15.5, w: 700, c: BLUE })}<path data-k="w0" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
          ${t(370, 326, 'Stretch reflex', { a: 'start', size: 15.5, w: 700, c: GREEN })}<path data-k="w1" fill="none" stroke="${GREEN}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
          <g data-k="ask">${t(556, 410, 'Is the reflex turned up too?', { a: 'end', size: 17, w: 700, c: RED })}</g></g></g>
      <g data-k="g2">${t(556, 27, 'How deep until the reflex fires?', { a: 'end', size: 17, w: 700, c: INK })}
        <clipPath id="awin"><rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" rx="18"/></clipPath><g clip-path="url(#awin)"><rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" fill="#f3f7fd"/><g transform="translate(${MX + MW / 2} ${SKIN})">${view.body}</g>
          <path data-k="l0" stroke="${INK}" stroke-width="2.500" stroke-dasharray="6 5" d="M${MX} ${f1(SKIN + BEFORE * K)}H${MX + MW}"/><path data-k="l1" stroke="${RED}" stroke-width="3" d="M${MX} ${f1(SKIN + AFTER * K)}H${MX + MW}"/></g>
        <rect x="${MX + 1}" y="${MY + 1}" width="${MW - 2}" height="${MH - 2}" rx="17" fill="none" stroke="#c9d4e4" stroke-width="2"/>
        ${t(MX + 14, MY + MH - 14, '', { a: 'start', size: 18, w: 700, k: 'when', halo: true })}${t(MX + 12, SKIN + 20, 'Skin', { a: 'start', size: 14, c: '#6b4a3c', w: 600, halo: true, k: 'skinT' })}${t(MX + 12, f1(SKIN + AFTER * K - 8), '90 min after', { a: 'start', size: 14.5, w: 700, c: RED, k: 't1', halo: true })}
        ${t(MX + 12, f1(SKIN + BEFORE * K + 20), 'Before', { a: 'start', size: 16, w: 700, c: INK, k: 't0', halo: true })}
        <g data-k="gap"><path d="M${MX + MW - 34} ${f1(SKIN + AFTER * K + 4)}V${f1(SKIN + BEFORE * K - 4)}" stroke="${RED}" stroke-width="4"/><path d="M${MX + MW - 42} ${f1(SKIN + AFTER * K + 11)}L${MX + MW - 34} ${f1(SKIN + AFTER * K + 2)}L${MX + MW - 26} ${f1(SKIN + AFTER * K + 11)}" fill="none" stroke="${RED}" stroke-width="4" stroke-linejoin="round"/></g>
        ${t(556, 362, '3.6 mm sooner: a touchier reflex', { a: 'end', size: 18, w: 700, c: RED, k: 'sooner' })}${t(556, 388, 'One person. Elbow strength was measured too.', { a: 'end', size: 15, k: 'also' })}</g>
      <g data-k="g3"><rect x="4" y="38" width="552" height="${OY - 38}" rx="16" fill="${RED}" fill-opacity="0.07"/><rect x="4" y="${OY}" width="552" height="168" rx="16" fill="${BLUE}" fill-opacity="0.06"/>
        <path d="M14 ${OY}H546M${OX} 48V382" stroke="#8a97ab" stroke-width="1.500" stroke-dasharray="4 5"/>
        ${t(16, 62, 'More spastic', { a: 'start', size: 17, w: 700, c: RED })}${t(16, 380, 'Less spastic', { a: 'start', size: 17, w: 700, c: BLUE })}
        ${t(16, OY + 21, 'Weaker', { a: 'start', size: 15.5, w: 600 })}${t(544, OY + 22, 'Stronger', { a: 'end', size: 17, w: 700, c: INK })}
        ${who}${t(16, 92, '', { a: 'start', size: 27, w: 700, c: RED, k: 'r1' })}${t(544, OY + 51, '', { a: 'end', size: 27, w: 700, c: INK, k: 'r2' })}${t(OX, 22, 'Seven people, 90 minutes later', { size: 18, w: 700, c: INK })}</g>
      <rect x="4" y="${TAB_Y - 22}" width="552" height="44" rx="22" fill="#e8eef7"/><g data-k="thumb"><rect x="-65" y="${TAB_Y - 17}" width="130" height="36" rx="18" fill="#0b1b3a" fill-opacity="0.07"/><rect x="-65" y="${TAB_Y - 19}" width="130" height="36" rx="18" fill="#fff" stroke="#c9d4e4"/></g>
      ${TABS.map((n, i) => `<g data-stop="${i}" class="tap-stop" role="button" tabindex="0" aria-label="${n}"><rect x="${tabX(i) - 69}" y="${TAB_Y - 36}" width="138" height="72" fill="transparent"/>${t(tabX(i), TAB_Y + 6, n, { size: 17, k: `t${i}` })}</g>`).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    const [inHose, inCord] = [along(k.hose), along(k.run)];
    for (let i = 0; i < PIECES; i++) {
      const q = (j) => inHose(1 - (i + j) / PIECES); // from the wheel to the mask; each reaches a little under the next
      k[`a${i}`].setAttribute('d', poly([-0.12, 0.5, 1.12].map((j) => [q(j).x, q(j).y])));
    }
    let now = -1;
    let old = 0;
    /** a train of pulses, h high, from x0 to x1 */
    const wave = (x0, x1, y, h, ph) => {
      const p = [];
      for (let x = x0; x <= x1; x += 3) p.push([x, y - h * Math.max(0, Math.sin((x - x0) * 0.105 - ph)) ** 3]);
      return poly(p);
    };
    const show_ = [
      // breathe: the wheel of air turns slowly, and its air goes through the hose in its own colour
      (s) => {
        const turn = s / ROUND;
        k.wheel.setAttribute('transform', `rotate(${f1((turn % 1) * 360)} ${WX} ${WY})`);
        const low = turn % 1 >= 0.5;
        k.o2.textContent = low ? '9%' : '21%';
        k.o2.setAttribute('fill', low ? LOW : '#3f7ad0');
        [0, 1].forEach((i) => {
          const on_ = low === !!i;
          const u = on_ ? (turn * 2) % 1 : 0; // how much of this minute has gone by
          show(k[`m${i}`], on_ ? 1 : 0.5);
          k[`pie${i}`].setAttribute('d', pie(u));
          k[`hand${i}`].setAttribute('transform', `rotate(${f1(u * 360)})`);
        });
        const n = Math.floor(turn) % ROUNDS; // rounds done
        for (let i = 0; i < ROUNDS; i++) k[`q${i}`].setAttribute('fill', i < n || (i === n && low) ? LOW : i === n ? '#8db8f3' : '#dbe4f1');
        k.count.textContent = `Round ${n + 1} of ${ROUNDS}, 30 minutes in all`;
        const then = (u) => airAt((s - u * WAY) / ROUND); // the air at u: 0 at the wheel, 1 at the mask
        for (let i = 0; i < PIECES; i++) k[`a${i}`].setAttribute('stroke', tone(then((i + 0.5) / PIECES)));
        // a dot for the oxygen: three of seven are left when it is low
        for (let i = 0; i < BUBBLES; i++) {
          const u = (i / BUBBLES + s / WAY) % 1;
          const thin = then(u);
          const p = inHose(1 - u);
          set(k[`b${i}`], { cx: f1(p.x), cy: f1(p.y + 4 * Math.sin(i * 2.4)), fill: thin > 0.5 ? '#fff' : BLUE });
          show(k[`b${i}`], ((i * 3) % 7 > 2 ? 1 - thin : 1) * Math.min(1, (1 - u) * 12));
        }
      },
      // how it may work: neck, brainstem, spinal cord
      (s) => {
        const [a, b, c] = [seg(s, 0.3, 0.7), seg(s, 1.6, 2), seg(s, 3.1, 3.5)];
        [a, b, c].forEach((v, i) => show(k[`y${i}`], v));
        show(k.sensor, a);
        const ping = lin((s - 0.4) % 0.9, 0, 0.9);
        set(k.ping, { r: f1(8 + 18 * ping) });
        show(k.ping, s > 0.4 && s < 3 ? (1 - ping).toFixed(2) : 0);
        draw(k.up, seg(s, 1.1, 1.6));
        show(k.up, s > 1.1 ? 1 : 0);
        show(k.stem, b);
        show(k.glow, (b * (0.22 + 0.12 * Math.sin(s * 7))).toFixed(2));
        const flood = seg(s, 1.9, 3.3);
        draw(k.flood, flood);
        show(k.flood, flood > 0 ? 1 : 0);
        for (let i = 0; i < 9; i++) {
          const u = (i / 9 + s * 0.35) % 1;
          const p = inCord(u);
          set(k[`s${i}`], { cx: f1(p.x), cy: f1(p.y) });
          show(k[`s${i}`], u < flood ? 0.95 : 0);
        }
        const loud = seg(s, 3.6, 5);
        show(k.amp, seg(s, 3.2, 3.6));
        k.knob.setAttribute('transform', `rotate(${f1(lerp(-200, 10, loud))})`);
        draw(k.arc, lerp(0.08, 0.88, loud));
        k.w0.setAttribute('d', wave(370, 552, 296, lerp(7, 25, loud), s * 9));
        k.w1.setAttribute('d', wave(370, 552, 364, lerp(7, 25, loud), s * 9 + 1.4));
        show(k.ask, seg(s, 5.2, 5.6));
      },
      // measure: the tip goes in until the reflex answers, before and 90 minutes after
      (s) => {
        const dip = (a, mm) => [lin(s, a, a + 1.1), seg(s, a + 1.9, a + 2.35), mm, Math.sin(Math.PI * lin(s, a + 1.12, a + 1.8)) ** 0.8];
        const first = s < 2.75;
        const [go, out, mm, jump] = first ? dip(0.3, BEFORE) : dip(2.9, AFTER);
        const d = lerp(lerp(-5.5, mm, go), first ? -5.5 : mm, out);
        view.move(k, { d, pull: 0.9 * jump, hot: jump });
        k.when.textContent = first ? 'Before' : '90 minutes after';
        k.when.setAttribute('fill', first ? INK : RED);
        [k.l0, k.t0].forEach((e) => show(e, seg(s, 1.4, 1.6)));
        show(k.l1, seg(s, 4, 4.2));
        const e = seg(s, 4.5, 4.9);
        [k.gap, k.sooner, k.also, k.t1].forEach((q) => show(q, e));
        [k.when, k.skinT].forEach((q) => show(q, 1 - seg(s, 4.2, 4.5)));
      },
      // seven people leave the middle
      (s) => {
        let [a, b] = [0, 0];
        PEOPLE.forEach((p, i) => {
          const at_ = 0.45 + i * 0.16;
          const u = seg(s, at_, at_ + 0.7);
          const [x, y] = place(p);
          const start = [OX + (i - 3) * 15, OY];
          k[`p${i}`].setAttribute('transform', `translate(${f1(lerp(start[0], x, u))} ${f1(lerp(start[1], y, u))}) scale(${f1(lerp(0.8, 1, u))})`);
          if (u > 0.6) [a, b] = [a + (p[0] < 0), b + (p[1] > 0)];
        });
        k.r1.textContent = a ? `${a} of 7` : '';
        k.r2.textContent = b ? `${b} of 7` : '';
      },
    ];
    const MAN = [[1, 0], [0, 1], [0, 1], [0, 0]]; // with the mask, or seen through
    function render(s) {
      const step = Math.max(0, now);
      const g = seg(s, 0, 0.4);
      [0, 1, 2, 3].forEach((i) => show(k[`g${i}`], now < 0 ? (i ? 0 : 1) : i === now ? (old === now ? 1 : g) : i === old ? 1 - g : 0));
      ['manA', 'manB'].forEach((n, i) => show(k[n], f1(lerp(MAN[Math.max(0, old)][i], MAN[step][i], g))));
      k.thumb.setAttribute('transform', `translate(${f1(lerp(tabX(Math.max(0, old)), tabX(step), g))} 0)`);
      show(k.thumb, now < 0 ? 0 : 1);
      TABS.forEach((_, i) => {
        k[`t${i}`].setAttribute('fill', i === now ? INK : SEC);
        k[`t${i}`].setAttribute('font-weight', i === now ? 700 : 500);
      });
      show_[step](now < 0 ? 0 : s);
    }
    const clip = player(render, svg);
    render(0);
    svg.querySelectorAll('.tap-stop').forEach((e) =>
      e.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        ev.preventDefault();
        e.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      })
    );
    return {
      stops: 4,
      dwell: (n) => [4.2, 5.2, 4.6, 1.9][n],
      step(n) {
        old = now < 0 ? Math.max(0, n) : now;
        now = n;
        if (n < 0) clip.end(0);
        else clip.play(LONG[n], n ? LONG[n] : STILL);
      },
      finish() {
        this.step(3);
        clip.end(LONG[3]);
      },
    };
  },
};
