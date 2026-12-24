/**
 * Muscle teams — Bae 2026 (JNER), Figs. 7 and 8. Eight muscles of the pushing
 * arm, recorded at once; a line joins two that rise and fall together
 * (Spearman r of 0.70 or more). One body: the left half seen from the front, the
 * right half from behind, so that all eight show. Body and muscles are pictures.
 */
import { BODY } from '../data/bodies.js?v=20261223d';
import { BLUE, RED, INK, SEC, MUTED, TYPE, clamp, seg, lin, lerp, f1, show, parts, player, pic, t } from './draw.js?v=20261223d';

const M = BODY.team;
const TOP = 34; // where the body picture begins
/* the point of each muscle, its name in plain words, and where the name stands */
const NODE = {
  DelA: { at: [163, 143], name: ['Front', 'shoulder'], x: 104, y: 122, a: 'end' },
  Bicp: { at: [106, 222], name: ['Biceps'], x: 60, y: 212, a: 'end' },
  Brad: { at: [56, 300], name: ['Forearm'], x: 98, y: 322, a: 'start' },
  PecM: { at: [208, 192], name: ['Chest'], x: 208, y: 222, a: 'middle' },
  DelM: { at: [438, 143], name: ['Side', 'shoulder'], x: 460, y: 118, a: 'start' },
  DelP: { at: [380, 160], name: ['Rear', 'shoulder'], x: 332, y: 186, a: 'end' },
  TrLo: { at: [420, 214], name: ['Triceps,', 'long'], x: 394, y: 256, a: 'end' },
  TrLa: { at: [462, 234], name: ['Triceps,', 'outer'], x: 485, y: 216, a: 'start' },
};
const pairs = (s) => s.split(' ');
const STATES = [
  { pairs: pairs('DelP-DelM TrLa-TrLo DelP-TrLo DelP-TrLa DelM-TrLo DelA-DelM Bicp-TrLo Bicp-TrLa'), head: 'Pushing up', sub: 'eight people', dir: 90, tab: 'Up' },
  { pairs: pairs('TrLa-TrLo DelP-TrLo DelP-TrLa Brad-DelA'), head: 'Pushing outward', sub: 'eight people', dir: 180, tab: 'Outward' },
  { pairs: pairs('Bicp-Brad Bicp-DelA Brad-DelA DelM-DelP DelM-TrLa DelM-TrLo DelP-TrLa DelP-TrLo TrLa-TrLo'), head: 'A mild stroke', sub: 'arm score 61 of 66', tab: 'Mild stroke' },
  { pairs: pairs('DelM-DelP TrLa-TrLo DelA-TrLa'), head: 'A severe stroke', sub: 'arm score 21 of 66', tab: 'Severe stroke' },
];
// how far a line bows out, as a share of its length; positive: to the right of its direction
const BOW = { 'Brad-DelA': 0.26, 'DelM-TrLa': -0.22, 'DelP-TrLo': 0.12, 'DelP-DelM': -0.3, 'DelM-DelP': 0.3, 'DelA-DelM': -0.16, 'DelA-TrLa': -0.2, 'Bicp-TrLo': 0.13, 'Bicp-TrLa': 0.24, 'Bicp-DelA': 0.12, 'Bicp-Brad': -0.14 };
const ALL = [...new Set(STATES.flatMap((s) => s.pairs.map((p) => p.split('-').sort().join('-'))))];
const norm = (p) => p.split('-').sort().join('-');
const SETS = STATES.map((s) => s.pairs.map(norm));
const wire = (p) => {
  const given = STATES.flatMap((s) => s.pairs).find((q) => norm(q) === p);
  const [a, b] = given.split('-').map((n) => NODE[n].at);
  const w = BOW[given] || 0;
  return `M${a[0]} ${a[1]}Q${f1((a[0] + b[0]) / 2 - (b[1] - a[1]) * w)} ${f1((a[1] + b[1]) / 2 + (b[0] - a[0]) * w)} ${b[0]} ${b[1]}`;
};
/** One muscle, red, cut out of the sheet of all eight */
const lit = (n, v = 0) => {
  const { box, at } = M.m[n];
  const [x, y, x1, y1] = box;
  return `<svg${v ? '' : ` data-k="m-${n}"`} x="${x}" y="${y}" width="${f1(x1 - x)}" height="${f1(y1 - y)}" viewBox="${at[0]} ${at[1]} ${f1(x1 - x)} ${f1(y1 - y)}" opacity="${v}">${pic('team-lit', 0, 0, M.w, M.h)}</svg>`;
};
/** The body with one team switched on, for a small picture; w: how much heavier the lines are */
export const teamArt = (n, w = 1) => {
  const on = SETS[n];
  const busy = new Set(on.flatMap((p) => p.split('-')));
  return `${pic('team', 0, 0, 560, 392)}${Object.keys(M.m).filter((m) => busy.has(m)).map((m) => lit(m, 1)).join('')}${on.map((p) => `<path d="${wire(p)}" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="${7 * w}" stroke-linecap="round"/><path d="${wire(p)}" fill="none" stroke="#0b1b3a" stroke-width="${3 * w}" stroke-linecap="round"/>`).join('')}${[...busy].map((m) => `<circle cx="${NODE[m].at[0]}" cy="${NODE[m].at[1]}" r="${6 * w}" fill="#fff" stroke="#0b1b3a" stroke-width="${2.5 * w}"/>`).join('')}`;
};
const TABS = [[4, 112], [116, 112], [256, 150], [406, 150]]; // x and width of the four places
const TAB_Y = 474;
const LONG = 2.8;

export const teams = {
  body() {
    const name = (n) => {
      const { name: lines, x, y, a } = NODE[n];
      return `<text data-k="n-${n}" x="${x}" y="${y}" text-anchor="${a}" font-size="${f1(15 * TYPE)}" font-weight="600" fill="${MUTED}" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? f1(16 * TYPE) : 0}">${l}</tspan>`).join('')}</text>`;
    };
    const tab = ([x, w], i) =>
      `<g data-stop="${i}" class="tap-stop" role="button" tabindex="0" aria-label="${STATES[i].head}"><rect x="${x}" y="${TAB_Y - 40}" width="${w}" height="72" fill="transparent"/>${t(x + w / 2, TAB_Y + 6, STATES[i].tab, { size: 16.5, k: `t${i}` })}</g>`;
    return `<g transform="translate(0 ${TOP})">${pic('team', 0, 0, 560, 392)}${Object.keys(M.m).map((n) => lit(n)).join('')}
        ${ALL.map((p) => `<path data-k="h-${p}" pathLength="1" d="${wire(p)}" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="7" stroke-linecap="round"/><path data-k="l-${p}" pathLength="1" d="${wire(p)}" fill="none" stroke="#0b1b3a" stroke-width="3" stroke-linecap="round"/>`).join('')}
        ${Object.keys(NODE).map((n) => `<circle data-k="c-${n}" cx="${NODE[n].at[0]}" cy="${NODE[n].at[1]}" r="6" fill="#fff" stroke="#0b1b3a" stroke-width="2.500"/>${name(n)}`).join('')}
        ${t(104, 366, 'Front', { size: 16, a: 'start', w: 500 })}${t(456, 366, 'Back', { size: 16, a: 'end', w: 500 })}
      </g>
      ${t(0, 58, '', { a: 'start', size: 66, w: 700, c: INK, k: 'num' })}${t(53, 34, 'pairs pull', { a: 'start', size: 18, w: 600, c: INK, k: 'w1' })}${t(53, 56, 'together', { a: 'start', size: 18, w: 600, c: INK, k: 'w2' })}
      ${t(556, 24, '', { a: 'end', size: 20, w: 700, c: INK, k: 'head', halo: true })}${t(556, 48, '', { a: 'end', size: 15.5, k: 'sub', halo: true })}
      <g data-k="dial" transform="translate(528 84)"><circle r="25" fill="#fff" stroke="#b9c3d1" stroke-width="1.500"/><g data-k="dir"><path d="M-11 0H11" stroke="${RED}" stroke-width="5" stroke-linecap="round"/><path d="M21 0L8 -8.500V8.500Z" fill="${RED}"/></g></g>
      ${t(4, 440, 'By direction', { a: 'start', size: 14.5 })}${t(256, 440, 'By person', { a: 'start', size: 14.5 })}
      <rect x="4" y="${TAB_Y - 22}" width="224" height="44" rx="22" fill="#e8eef7"/><rect x="256" y="${TAB_Y - 22}" width="300" height="44" rx="22" fill="#e8eef7"/>
      <g data-k="thumb"><rect data-k="th0" y="${TAB_Y - 17}" height="36" rx="18" fill="#0b1b3a" fill-opacity="0.07"/><rect data-k="th1" y="${TAB_Y - 19}" height="36" rx="18" fill="#fff" stroke="#c9d4e4"/></g>
      ${TABS.map(tab).join('')}`;
  },
  init(svg) {
    const k = parts(svg);
    let now = -1;
    let old = -1;
    const plan = () => {
      const [A, B] = [old < 0 ? [] : SETS[old], now < 0 ? [] : SETS[now]];
      const out = A.filter((p) => !B.includes(p));
      const add = B.filter((p) => !A.includes(p));
      const after = out.length ? 0.35 + out.length * 0.08 : 0.25;
      return { A, B, out, add, after };
    };
    let P = plan();
    function render(s) {
      const on = {}; // how much of each line is there
      ALL.forEach((p) => {
        const [i, j] = [P.out.indexOf(p), P.add.indexOf(p)];
        const v = i >= 0 ? 1 - lin(s, 0.1 + i * 0.08, 0.35 + i * 0.08) : j >= 0 ? seg(s, P.after + j * 0.17, P.after + 0.4 + j * 0.17) : P.B.includes(p) ? 1 : 0;
        on[p] = v;
        ['h', 'l'].forEach((c) => {
          const e = k[`${c}-${p}`];
          e.setAttribute('stroke-dasharray', `${v.toFixed(3)} 2`);
          show(e, v > 0.01 ? 1 : 0);
        });
      });
      Object.keys(NODE).forEach((n) => {
        const v = Math.max(0, ...ALL.filter((p) => p.includes(n)).map((p) => on[p]));
        show(k[`m-${n}`], v.toFixed(2));
        k[`n-${n}`].setAttribute('fill', v > 0.5 ? INK : MUTED);
        k[`c-${n}`].setAttribute('r', f1(4 + 3 * v));
        show(k[`c-${n}`], f1(0.35 + 0.65 * v));
      });
      const n = ALL.filter((p) => on[p] > 0.5).length;
      const st = STATES[Math.max(0, now)];
      k.num.textContent = now < 0 ? '' : n;
      k.num.setAttribute('fill', now === 3 && s > P.after ? RED : INK);
      [k.w1, k.w2].forEach((e) => show(e, now < 0 ? 0 : 1));
      k.head.textContent = now < 0 ? '' : st.head;
      k.sub.textContent = now < 0 ? '' : st.sub;
      show(k.dial, st.dir && now >= 0 ? 1 : 0);
      const was = STATES[Math.max(0, old)].dir || 90;
      if (st.dir) k.dir.setAttribute('transform', `rotate(${f1(-lerp(was, st.dir, seg(s, 0.05, 0.5)))})`);
      const [a, b] = [TABS[Math.max(0, old < 0 ? now : old)], TABS[Math.max(0, now)]];
      const g = seg(s, 0, 0.42);
      ['th0', 'th1'].forEach((e) => {
        k[e].setAttribute('x', f1(lerp(a[0], b[0], g) + 4));
        k[e].setAttribute('width', f1(lerp(a[1], b[1], g) - 8));
      });
      show(k.thumb, now < 0 ? 0 : 1);
      STATES.forEach((_, i) => {
        k[`t${i}`].setAttribute('fill', i === now ? INK : SEC);
        k[`t${i}`].setAttribute('font-weight', i === now ? 700 : 500);
      });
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
      stops: STATES.length,
      dwell: (n) => [2.4, 2.1, 2.6, 1.8][n],
      step(n) {
        if (n === now && n >= 0) old = -1; // pressed again: once more from the start
        else old = now;
        now = n;
        P = plan();
        if (n < 0) clip.end(0);
        else clip.play(LONG);
      },
      finish() {
        this.step(STATES.length - 1);
        clip.end(LONG);
      },
    };
  },
};
