/**
 * Acute intermittent hypoxia — pilot study, SfN 2026 poster. Four steps: the
 * protocol, the idea behind it, the reflex measured three times in one person,
 * and where all seven people stood 90 minutes later. Strength and reflex
 * threshold changes are the poster's numbers; the neuron is a sketch.
 */
import { BODY } from '../data/bodies.js?v=20261223d';
import { BLUE, RED, INK, SEC, MUTED, GRID, TONE, TYPE, seg, lin, lerp, f1, set, show, parts, player, pic, poly, t } from './draw.js?v=20261223d';

const A = BODY.breath;
const BOUTS = 15;
const [LOW, ROOM] = ['#22406f', '#dbe8fa']; // the two kinds of air
const SERO = '#c2378f'; // serotonin
const [HX, HY] = [A.hose[0] - 8, A.hose[1] - 15];
const SEG = 52;
const [CX0, CX1, C21, C9] = [262, 552, 274, 352]; // the oxygen curve
// one stretch of room air and one of low oxygen, fifteen times
const LEVEL = Array.from({ length: BOUTS }, (_, i) => {
  const w = (CX1 - CX0) / (BOUTS + 0.5);
  const x = CX0 + i * w;
  return [[x, C21], [x + w * 0.5, C21], [x + w * 0.5, C9], [x + w, C9]];
}).flat();
LEVEL.push([LEVEL[LEVEL.length - 1][0], C21], [CX1, C21]);

/* the cell in the spinal cord that drives the muscle, around (0, 0) */
const NEURON = [
  ['M0 0C-20 -14 -38 -28 -62 -34M-44 -30C-50 -20 -62 -18 -72 -18', 9],
  ['M0 0C-26 0 -44 1 -70 -2M-42 0C-52 10 -64 12 -74 14', 9],
  ['M0 0C-20 16 -34 30 -58 36', 8],
  ['M0 0C-5 -20 -9 -36 -2 -52M-6 -34C-14 -42 -19 -48 -21 -55', 8],
  ['M0 0C-2 20 -7 34 0 52M-4 34C-12 42 -17 48 -19 55', 8],
];
const [NX, NY] = [392, 206];
// where the drops come from and where they settle on the cell
const DROPS = Array.from({ length: 14 }, (_, i) => {
  const a = i * 2.4;
  const r = 20 + ((i * 13) % 22);
  return [-58 + ((i * 47) % 128), -104 - ((i * 29) % 34), Math.cos(a) * r - 6, Math.sin(a) * r];
});

// one person of the study: how deep the tip went before the reflex answered (drawn from the poster's curves)
const VISITS = [['Before', 9.3], ['30 min', 6.3], ['90 min', 5.5]];
const COL = [306, 404, 502];
const [SKIN, MM] = [132, 17];

/* change after 90 minutes, in percent: reflex threshold, elbow strength */
const PEOPLE = [[-9, 36], [-9, 6], [43, 25], [-25, 7], [-3, -27], [-11, -41], [-18, -20]];
const [OX, OY] = [280, 222];
const place = ([thr, mvc]) => [OX + mvc * 5.1, OY + (thr > 0 ? 24 + thr * 2.3 : -24 + thr * 4.7)];
const PERSON = 'M-8.500 13C-8.500 4 -5 0.500 0 0.500S8.500 4 8.500 13Z';

const TABS = ['Breathe', 'Why', 'Measure', 'Result'];
const TAB_Y = 446;
const tabX = (i) => 73 + i * 138;
const LONG = [4.4, 3.9, 3.8, 3.2];

export const air = {
  body() {
    const hose = Array.from({ length: BOUTS * 2 + 9 }, (_, i) => {
      const low = i % 2 === 1 && i < BOUTS * 2;
      return `<g><rect x="${f1(HX + i * SEG)}" y="${f1(HY)}" width="${SEG + 0.5}" height="30" fill="${low ? LOW : ROOM}"/>${t(f1(HX + (i + 0.5) * SEG), f1(HY + 20.5), low ? '9%' : '21%', { size: 14.5, c: low ? '#fff' : '#3b5f97', w: 700, fixed: true })}</g>`;
    }).join('');
    const nerve = (w, c) => NEURON.map(([d, k]) => `<path d="${d}" stroke-width="${k + w}" stroke="${c}"/>`).join('');
    const col = ([n], i) => `<g transform="translate(${COL[i]} 0)"><clipPath id="ac${i}"><rect x="-43" y="${SKIN - 64}" width="86" height="252" rx="12"/></clipPath><rect x="-43" y="${SKIN - 64}" width="86" height="252" rx="12" fill="#fff" stroke="${GRID}" stroke-width="1.500"/>
        <g clip-path="url(#ac${i})"><path data-k="fl${i}" fill="#f7e9e2"/><path data-k="sk${i}" fill="none" stroke="#8a6a5c" stroke-width="2.500"/><g data-k="tp${i}"><path d="M-10 -280V-10A10 10 0 0 0 10 -10V-280Z" fill="#414b5c" stroke="${INK}" stroke-width="2"/></g><circle data-k="fx${i}" r="30" fill="${RED}"/></g>
        <path data-k="dl${i}" stroke="${RED}" stroke-width="2.500" stroke-linecap="round"/>${t(0, SKIN + 212, n, { size: 16, c: INK, w: 600 })}${i ? t(0, SKIN + 231, 'after', { size: 15 }) : ''}</g>`;
    const who = PEOPLE.map((p, i) => `<g data-k="p${i}"><circle r="19" fill="#fff" stroke="${p[0] < 0 ? RED : BLUE}" stroke-width="2.500"/><g fill="${p[0] < 0 ? RED : BLUE}"><circle cy="-5.500" r="5.200"/><path d="${PERSON}"/></g></g>`).join('');
    return `<g data-k="man"><g transform="translate(-8 0)">${pic('breath', 0, 0, 250, 400)}<path data-k="cns" d="${A.cns}" fill="${SERO}" stroke="${SERO}" stroke-width="3" stroke-linejoin="round" opacity="0"/></g></g>
      <g data-k="g0"><clipPath id="ah"><rect x="${f1(HX)}" y="${f1(HY)}" width="${f1(556 - HX)}" height="30" rx="5"/></clipPath><g clip-path="url(#ah)"><g data-k="flow">${hose}</g></g><rect x="${f1(HX)}" y="${f1(HY)}" width="${f1(556 - HX)}" height="30" rx="5" fill="none" stroke="${INK}" stroke-width="2"/>
        ${t(556, 46, '', { a: 'end', size: 34, w: 700, k: 'o2' })}${t(556, 74, '', { a: 'end', size: 18, k: 'kind' })}
        ${t(CX0, 232, '', { a: 'start', size: 18, w: 700, c: INK, k: 'count' })}
        ${t(CX0 - 8, C21 + 5, '21%', { a: 'end', size: 15 })}${t(CX0 - 8, C9 + 5, '9%', { a: 'end', size: 15 })}<path d="M${CX0} ${C21}H${CX1}M${CX0} ${C9}H${CX1}" stroke="${GRID}" stroke-width="1.500"/><path data-k="curve" fill="none" stroke="${LOW}" stroke-width="3" stroke-linejoin="round"/>
        ${t((CX0 + CX1) / 2, 382, 'About 30 minutes', { size: 16 })}</g>
      <g data-k="g1"><path data-k="lead" d="M${f1(A.neck[0] + 4)} ${f1(A.neck[1] + 6)}L298 178" stroke="${MUTED}" stroke-width="1.500"/><circle cx="${f1(A.neck[0] - 6)}" cy="${f1(A.neck[1] + 6)}" r="10" fill="none" stroke="${MUTED}" stroke-width="1.500"/>
        <path d="M300 ${NY}H${NX - 70}" stroke="${TONE.nerve}" stroke-width="4" stroke-linecap="round"/><path d="M${NX + 20} ${NY}H484" stroke="${TONE.nerve}" stroke-width="5" stroke-linecap="round"/>
        <g transform="translate(${NX} ${NY})"><circle data-k="halo" r="66" fill="${SERO}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${nerve(0, TONE.cordL)}</g><circle r="24" fill="${TONE.cordL}"/><g fill="none" stroke-linecap="round">${nerve(-3.6, TONE.cord)}</g><circle r="22" fill="${TONE.cord}"/><circle r="7" fill="#fff" fill-opacity="0.8" stroke="${TONE.cordL}" stroke-width="1.400"/>
          ${DROPS.map((_, i) => `<circle data-k="d${i}" r="5" fill="${SERO}" stroke="#fff" stroke-width="1.200"/>`).join('')}</g>
        <g transform="translate(520 ${NY})"><g data-k="mus"><path d="M-34 0C-22 -19 16 -21 36 -3C39 0 39 3 36 4C16 21 -22 19 -34 0Z" fill="${TONE.bi}" stroke="${TONE.biL}" stroke-width="2"/><path d="M-22 -5C-5 -11 14 -11 28 -4M-22 5C-5 11 14 11 28 5M-25 0H30" fill="none" stroke="${TONE.biL}" stroke-width="1.100" stroke-opacity="0.6"/></g></g>
        ${[0, 1, 2].map((i) => `<circle data-k="in${i}" cy="${NY}" r="6" fill="${BLUE}" stroke="#fff" stroke-width="1.500"/><circle data-k="out${i}" cy="${NY}" r="6" fill="${BLUE}" stroke="#fff" stroke-width="1.500"/>`).join('')}
        ${t(556, 46, 'The idea', { a: 'end', size: 28, w: 700, c: INK })}${t(NX, NY - 114, '', { size: 16.5, w: 700, c: SERO, k: 'sero', halo: true })}
        ${t(250, NY + 26, 'From', { a: 'start', size: 15 })}${t(250, NY + 44, 'the brain', { a: 'start', size: 15 })}${t(520, NY + 44, 'Muscle', { size: 15 })}
        ${[['Low oxygen releases', 'serotonin in the spinal cord.'], ['Nerve cells there', 'may fire more easily.']].map((two, i) => `<g data-k="y${i}">${two.map((line, j) => t(262, 312 + i * 50 + j * 22, line, { a: 'start', size: 17, c: INK, w: 600 })).join('')}</g>`).join('')}</g>
      <g data-k="g2">${t(556, 32, 'Depth of the reflex', { a: 'end', size: 25, w: 700, c: INK })}${t(556, 56, 'one person', { a: 'end', size: 16 })}${VISITS.map(col).join('')}${t(552, 392, '', { a: 'end', size: 17, w: 700, c: RED, k: 'sooner' })}</g>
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
    let now = -1;
    let old = 0;
    const dent = (z) => `M-60 ${SKIN}C-34 ${SKIN} -20 ${SKIN} -14 ${f1(lerp(SKIN, z, 0.6))}C-11 ${f1(z - 4)} -8 ${f1(z)} 0 ${f1(z)}S11 ${f1(z - 4)} 14 ${f1(lerp(SKIN, z, 0.6))}C20 ${SKIN} 34 ${SKIN} 60 ${SKIN}`;
    const show_ = [
      // breathe: fifteen dips in thirty minutes
      (s) => {
        const b = lin(s, 0.35, 4) * BOUTS;
        k.flow.setAttribute('transform', `translate(${f1(-b * 2 * SEG)} 0)`);
        const low = b < BOUTS && b % 1 >= 0.5;
        k.o2.textContent = low ? '9% oxygen' : '21% oxygen';
        k.o2.setAttribute('fill', low ? LOW : '#5f86bd');
        k.kind.textContent = low ? 'low-oxygen air' : 'room air';
        const x = CX0 + ((CX1 - CX0) / (BOUTS + 0.5)) * b + (b >= BOUTS ? 99 : 0);
        const done = LEVEL.filter((q) => q[0] <= x + 0.01);
        const last = done[done.length - 1] || LEVEL[0];
        k.curve.setAttribute('d', poly([...done, [Math.min(CX1, x), last[1]]]));
        const n = Math.min(BOUTS, Math.floor(b + 0.5));
        k.count.textContent = n ? `${n} short dip${n > 1 ? 's' : ''}` : '';
      },
      // the idea: serotonin settles on the cell, and more signals get through
      (s) => {
        const fall = lin(s, 0.5, 1.9);
        show(k.sero, seg(s, 0.4, 0.8));
        k.sero.textContent = 'Serotonin';
        DROPS.forEach(([x0, y0, x1, y1], i) => {
          const u = seg(s, 0.45 + i * 0.07, 1.25 + i * 0.07);
          set(k[`d${i}`], { cx: f1(lerp(x0, x1, u)), cy: f1(lerp(y0, y1, u)) });
          show(k[`d${i}`], lin(s, 0.4 + i * 0.07, 0.6 + i * 0.07));
        });
        const wake = seg(fall, 0.4, 1);
        show(k.halo, (0.18 * wake).toFixed(3));
        k.cns.setAttribute('opacity', (0.5 * wake).toFixed(2));
        let twitch = 0;
        for (let i = 0; i < 3; i++) {
          // before: one of three gets through; afterwards all of them
          [0, 1].forEach((late) => {
            const at = (late ? 2.25 : 0.05) + i * 0.3;
            const inn = lin(s, at, at + 0.45);
            const out = lin(s, at + 0.45, at + 0.85);
            const passes = late || i === 0;
            if (late === (s > 2.2 ? 1 : 0)) {
              k[`in${i}`].setAttribute('cx', f1(lerp(302, NX - 26, inn)));
              show(k[`in${i}`], inn > 0 && inn < 1 ? 1 : 0);
              k[`out${i}`].setAttribute('cx', f1(lerp(NX + 26, 484, out)));
              show(k[`out${i}`], passes && out > 0 && out < 1 ? 1 : 0);
            }
            if (passes) twitch = Math.max(twitch, (late ? 1 : 0.5) * Math.sin(Math.PI * lin(s, at + 0.8, at + 1.15)));
          });
        }
        k.mus.setAttribute('transform', `scale(${(1 - 0.1 * twitch).toFixed(3)} ${(1 + 0.3 * twitch).toFixed(3)})`);
        [0.6, 2.2].forEach((a, i) => show(k[`y${i}`], seg(s, a, a + 0.4)));
      },
      // measure: press until the reflex answers, three times
      (s) => {
        VISITS.forEach(([, mm], i) => {
          const at = 0.3 + i * 0.95;
          const d = mm * seg(s, at, at + 0.62);
          const hit = lin(s, at + 0.62, at + 0.74);
          const z = SKIN + d * MM + (s > at + 0.62 ? 5 * Math.sin(Math.PI * hit) : 0) - (s < at ? 14 : 0) * (1 - lin(s, at - 0.2, at));
          k[`tp${i}`].setAttribute('transform', `translate(0 ${f1(z)})`);
          const c = dent(Math.max(SKIN + 0.5, z));
          k[`sk${i}`].setAttribute('d', c);
          k[`fl${i}`].setAttribute('d', `${c}V400H-60Z`);
          const f = s > at + 0.68 ? Math.max(0.16, 0.5 * Math.sin(Math.PI * lin(s, at + 0.68, at + 1.1))) : 0;
          set(k[`fx${i}`], { cy: f1(z + 4), opacity: f.toFixed(2) });
          k[`dl${i}`].setAttribute('d', s > at + 0.7 ? `M-36 ${f1(SKIN + mm * MM)}H36` : '');
        });
        const e = seg(s, 3, 3.4);
        k.sooner.textContent = 'The reflex starts 3.6 mm sooner';
        show(k.sooner, e);
      },
      // seven people leave the middle
      (s) => {
        const [up, right] = [0, 0].map(() => 0);
        let [a, b] = [up, right];
        PEOPLE.forEach((p, i) => {
          const at = 0.45 + i * 0.16;
          const u = seg(s, at, at + 0.7);
          const [x, y] = place(p);
          const start = [OX + (i - 3) * 15, OY];
          k[`p${i}`].setAttribute('transform', `translate(${f1(lerp(start[0], x, u))} ${f1(lerp(start[1], y, u))}) scale(${f1(lerp(0.8, 1, u))})`);
          if (u > 0.6) [a, b] = [a + (p[0] < 0), b + (p[1] > 0)];
        });
        k.r1.textContent = a ? `${a} of 7` : '';
        k.r2.textContent = b ? `${b} of 7` : '';
      },
    ];
    function render(s) {
      const step = Math.max(0, now);
      const g = seg(s, 0, 0.4);
      [0, 1, 2, 3].forEach((i) => show(k[`g${i}`], now < 0 ? (i ? 0 : 1) : i === now ? (old === now ? 1 : g) : i === old ? 1 - g : 0));
      const there = (i) => (i === 3 ? 0 : 1);
      show(k.man, f1(lerp(there(Math.max(0, old)), there(step), g)));
      if (now !== 1) k.cns.setAttribute('opacity', old === 1 ? (0.5 * (1 - g)).toFixed(2) : 0);
      k.thumb.setAttribute('transform', `translate(${f1(lerp(tabX(Math.max(0, old)), tabX(step), g))} 0)`);
      show(k.thumb, now < 0 ? 0 : 1);
      TABS.forEach((_, i) => {
        k[`t${i}`].setAttribute('fill', i === now ? INK : SEC);
        k[`t${i}`].setAttribute('font-weight', i === now ? 700 : 500);
      });
      show_[step](now < 0 ? 0 : s);
    }
    const clip = player(render);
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
      dwell: (n) => [3.6, 3.4, 3.2, 1.9][n],
      step(n) {
        old = now < 0 ? Math.max(0, n) : now;
        now = n;
        if (n < 0) clip.end(0);
        else clip.play(LONG[n]);
      },
      finish() {
        this.step(3);
        clip.end(LONG[3]);
      },
    };
  },
};
