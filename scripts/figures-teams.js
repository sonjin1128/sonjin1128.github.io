/**
 * Muscle teams — Bae 2026 (JNER), Figs. 7 and 8. Eight muscles of one arm, the
 * one affected by the stroke, recorded at once; a line joins two that rise and
 * fall together (Spearman r of 0.70 or more). Muscles joined by lines are one
 * team and share a colour. Arm, muscles and the small person are pictures.
 */
import { BODY } from '../data/bodies.js?v=20261224b';
import { RED, INK, SEC, MUTED, TYPE, seg, lin, lerp, f1, show, parts, player, pic, t } from './draw.js?v=20261224b';
import { keys } from './figures-tap.js?v=20261224b';

const M = BODY.team;
const TOP = 52; // where the picture of the arm begins
/* the point of each muscle, its name in plain words, and where the name stands */
const NODE = {
  DelM: { at: [180, 150], name: ['Side', 'shoulder'], x: 104, y: 74, a: 'end' },
  DelP: { at: [138, 180], name: ['Rear', 'shoulder'], x: 88, y: 152, a: 'end' },
  TrLa: { at: [187, 254], name: ['Triceps,', 'outer'], x: 88, y: 228, a: 'end' },
  TrLo: { at: [150, 298], name: ['Triceps,', 'long'], x: 88, y: 304, a: 'end' },
  DelA: { at: [211, 132], name: ['Front', 'shoulder'], x: 290, y: 66, a: 'start' },
  PecM: { at: [278, 190], name: ['Chest'], x: 344, y: 164, a: 'start' },
  Bicp: { at: [225, 244], name: ['Biceps'], x: 344, y: 226, a: 'start' },
  Brad: { at: [288, 306], name: ['Forearm'], x: 306, y: 378, a: 'start' },
};
const pairs = (s) => s.split(' ');
const STATES = [
  { pairs: pairs('DelP-DelM TrLa-TrLo DelP-TrLo DelP-TrLa DelM-TrLo DelA-DelM Bicp-TrLo Bicp-TrLa'), head: 'Pushing up', sub: 'eight people', push: 'up', tab: 'Up' },
  { pairs: pairs('TrLa-TrLo DelP-TrLo DelP-TrLa Brad-DelA'), head: 'Pushing outward', sub: 'eight people', push: 'out', tab: 'Outward' },
  { pairs: pairs('Bicp-Brad Bicp-DelA Brad-DelA DelM-DelP DelM-TrLa DelM-TrLo DelP-TrLa DelP-TrLo TrLa-TrLo'), head: 'A mild stroke', sub: 'arm score 61 of 66', tab: 'Mild stroke' },
  { pairs: pairs('DelM-DelP TrLa-TrLo DelA-TrLa'), head: 'A severe stroke', sub: 'arm score 21 of 66', tab: 'Severe stroke' },
];
// how far a line bows out, as a share of its length; positive: to the right of its direction
const BOW = { 'Brad-DelA': 0.2, 'DelP-TrLo': 0.14, 'DelP-DelM': -0.3, 'DelM-DelP': 0.3, 'DelA-DelM': 0.3, 'DelA-TrLa': -0.1, 'Bicp-TrLo': -0.16, 'Bicp-Brad': -0.2, 'Bicp-DelA': 0.06 };
const norm = (p) => p.split('-').sort().join('-');
const ALL = [...new Set(STATES.flatMap((s) => s.pairs.map(norm)))];
const SETS = STATES.map((s) => s.pairs.map(norm));
/** Which team each muscle is in: 0 the one with the triceps, 1 any other; muscles without a line are in none */
const TEAMS = SETS.map((set) => {
  const mate = (n) => set.filter((p) => p.split('-').includes(n)).flatMap((p) => p.split('-'));
  const first = new Set(['TrLa']);
  for (let i = 0; i < 8; i++) [...first].forEach((n) => mate(n).forEach((m) => first.add(m)));
  return Object.fromEntries(set.flatMap((p) => p.split('-')).map((n) => [n, first.has(n) ? 0 : 1]));
});
const wire = (p) => {
  const given = STATES.flatMap((s) => s.pairs).find((q) => norm(q) === p);
  const [a, b] = given.split('-').map((n) => NODE[n].at);
  const w = BOW[given] || 0;
  return `M${a[0]} ${a[1]}Q${f1((a[0] + b[0]) / 2 - (b[1] - a[1]) * w)} ${f1((a[1] + b[1]) / 2 + (b[0] - a[0]) * w)} ${b[0]} ${b[1]}`;
};
/** One muscle cut out of the sheet of all eight; team 0 red, team 1 amber */
const lit = (n, team, more = '') => {
  const { box, at } = M.m[n];
  const [x, y, x1, y1] = box;
  return `<svg${more} x="${x}" y="${y}" width="${f1(x1 - x)}" height="${f1(y1 - y)}" viewBox="${at[0]} ${at[1]} ${f1(x1 - x)} ${f1(y1 - y)}">${pic(team ? 'team-lit2' : 'team-lit', 0, 0, M.w, M.h)}</svg>`;
};
/** The arm with its teams switched on, for a still picture; w: how much heavier the lines are */
export const teamArt = (n, w = 1) =>
  `${pic('team', 0, 0, 560, 430)}${Object.entries(TEAMS[n]).map(([m, team]) => lit(m, team)).join('')}${SETS[n].map((p) => `<path d="${wire(p)}" fill="none" stroke="#fff" stroke-opacity="0.8" stroke-width="${7 * w}" stroke-linecap="round"/><path d="${wire(p)}" fill="none" stroke="#0b1b3a" stroke-width="${3 * w}" stroke-linecap="round"/>`).join('')}${Object.keys(TEAMS[n]).map((m) => `<circle cx="${NODE[m].at[0]}" cy="${NODE[m].at[1]}" r="${6 * w}" fill="#fff" stroke="#0b1b3a" stroke-width="${2.5 * w}"/>`).join('')}`;

const TABS = [[4, 112], [116, 112], [256, 150], [406, 150]]; // x and width of the four places
const TAB_Y = 514;
const [WX, WY] = [424, 66]; // the small person
const PUSH = { up: 'M70 106V66M70 56l-9 13h18z', out: 'M46 116H14M4 116l13 -9v18z' };
const LONG = 4.2;

export const teams = {
  body() {
    const name = (n) => {
      const { name: lines, x, y, a, at } = NODE[n];
      const from = [a === 'end' ? x + 6 : x - 6, y - 5 + (lines.length - 1) * 8 * TYPE];
      return `<path data-k="g-${n}" d="M${f1(from[0])} ${f1(from[1])}L${at[0]} ${at[1]}" stroke="#7b8aa3" stroke-width="1.300"/><text data-k="n-${n}" x="${x}" y="${y}" text-anchor="${a}" font-size="${f1(15 * TYPE)}" font-weight="600" fill="${MUTED}" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? f1(16 * TYPE) : 0}">${l}</tspan>`).join('')}</text>`;
    };
    const tab = ([x, w], i) =>
      `<g data-stop="${i}" class="tap-stop" role="button" tabindex="0" aria-label="${STATES[i].head}"><rect x="${x}" y="${TAB_Y - 40}" width="${w}" height="66" fill="transparent"/>${t(x + w / 2, TAB_Y + 6, STATES[i].tab, { size: 16.5, k: `t${i}` })}</g>`;
    return `<g transform="translate(0 ${TOP})">${pic('team', 0, 0, 560, 430)}${Object.keys(M.m).map((n) => `<g data-k="m-${n}">${lit(n, 0, ` data-k="ma-${n}"`)}${lit(n, 1, ` data-k="mb-${n}"`)}</g>`).join('')}
        ${Object.keys(NODE).map(name).join('')}
        ${ALL.map((p) => `<path data-k="h-${p}" pathLength="1" d="${wire(p)}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="7.500" stroke-linecap="round"/><path data-k="l-${p}" pathLength="1" d="${wire(p)}" fill="none" stroke="#0b1b3a" stroke-width="3.200" stroke-linecap="round"/>`).join('')}
        ${Object.keys(NODE).map((n) => `<circle data-k="c-${n}" cx="${NODE[n].at[0]}" cy="${NODE[n].at[1]}" r="6" fill="#fff" stroke="#0b1b3a" stroke-width="2.500"/>`).join('')}
      </g>
      ${t(0, 58, '', { a: 'start', size: 66, w: 700, c: INK, k: 'num' })}${t(53, 34, 'pairs pull', { a: 'start', size: 18, w: 600, c: INK, k: 'w1' })}${t(53, 56, 'together', { a: 'start', size: 18, w: 600, c: INK, k: 'w2' })}
      ${t(556, 24, '', { a: 'end', size: 20, w: 700, c: INK, k: 'head', halo: true })}${t(556, 48, '', { a: 'end', size: 15.5, k: 'sub', halo: true })}
      <g transform="translate(${WX} ${WY})">${pic('team-who', 0, 0, 132, 150)}${Object.entries(PUSH).map(([k, d]) => { const [bar, head] = d.split(/(?<=\d)M/); return `<g data-k="${k}" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"><path d="${bar}" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="${bar}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M${head}" fill="${INK}" paint-order="stroke"/></g>`; }).join('')}</g>
      ${t(556, 238, 'Only the arm affected', { a: 'end', size: 14.5 })}${t(556, 238 + 17 * TYPE, 'by the stroke', { a: 'end', size: 14.5 })}
      ${t(4, TAB_Y - 34, 'By direction', { a: 'start', size: 14.5 })}${t(256, TAB_Y - 34, 'By person', { a: 'start', size: 14.5 })}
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
      return { A, B, out, add, after, done: after + 0.4 + add.length * 0.17 };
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
      const team = TEAMS[Math.max(0, now)];
      Object.keys(NODE).forEach((n) => {
        const v = Math.max(0, ...ALL.filter((p) => p.includes(n)).map((p) => on[p]));
        const mine = now >= 0 && n in team && s > P.after - 0.05 ? team[n] : old >= 0 && n in TEAMS[old] ? TEAMS[old][n] : 0;
        // once the lines stand, each team pulls: all its muscles at the same moment
        const from = P.done + (n in team ? team[n] : 0) * 0.42;
        const pull = now < 0 || !(n in team) ? 0 : Math.sin(Math.PI * lin(s, from, from + 0.42)) + Math.sin(Math.PI * lin(s, from + 0.95, from + 1.37));
        const [x, y] = M.m[n].c;
        k[`m-${n}`].setAttribute('transform', `translate(${x} ${y}) scale(${(1 + 0.1 * pull).toFixed(3)}) translate(${-x} ${-y})`);
        show(k[`m-${n}`], v.toFixed(2));
        k[`ma-${n}`].style.display = mine ? 'none' : '';
        k[`mb-${n}`].style.display = mine ? '' : 'none';
        k[`n-${n}`].setAttribute('fill', v > 0.5 ? INK : MUTED);
        show(k[`g-${n}`], f1(0.45 + 0.55 * v));
        k[`c-${n}`].setAttribute('r', f1(4 + 3 * v));
        show(k[`c-${n}`], f1(0.45 + 0.55 * v));
      });
      const st = STATES[Math.max(0, now)];
      k.num.textContent = now < 0 ? '' : ALL.filter((p) => on[p] > 0.5).length;
      k.num.setAttribute('fill', now === 3 && s > P.after ? RED : INK);
      [k.w1, k.w2].forEach((e) => show(e, now < 0 ? 0 : 1));
      k.head.textContent = now < 0 ? '' : st.head;
      k.sub.textContent = now < 0 ? '' : st.sub;
      Object.keys(PUSH).forEach((d) => {
        const v = now >= 0 && st.push === d ? seg(s, 0.05, 0.4) : 0;
        show(k[d], v);
        k[d].setAttribute('transform', d === 'up' ? `translate(0 ${f1(14 * (1 - v))})` : `translate(${f1(14 * (1 - v))} 0)`);
      });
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
    keys(svg);
    return {
      stops: STATES.length,
      dwell: (n) => [2.8, 2.5, 3, 2.2][n],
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
