/**
 * Muscle teams — Bae 2026 (JNER), Figs. 7 and 8. Eight muscles of one arm, the
 * one affected by the stroke, recorded at once; a line joins two that rise and
 * fall together (Spearman r of 0.70 or more). Muscles joined by lines are one
 * team and share a colour. The small person shows the effort: the arrow is the
 * way the hand pushes, and the teams pull while it pushes, again and again.
 * Arm, muscles and the small person are pictures.
 */
import { BODY } from '../data/bodies.js?v=20261229e';
import { RED, INK, SEC, MUTED, BLUE, TYPE, seg, lin, lerp, rad, f1, show, parts, player, pic, t } from './draw.js?v=20261229e';
import { keys } from './figures-tap.js?v=20261229e';

const M = BODY.team;
const TOP = 66; // where the picture of the arm begins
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
  { pairs: pairs('DelP-DelM TrLa-TrLo DelP-TrLo DelP-TrLa DelM-TrLo DelA-DelM Bicp-TrLo Bicp-TrLa'), head: 'when pushing up', sub: 'Eight people, on average', push: 90, tab: 'Up' },
  { pairs: pairs('TrLa-TrLo DelP-TrLo DelP-TrLa Brad-DelA'), head: 'when pushing outward', sub: 'Eight people, on average', push: 180, tab: 'Outward' },
  { pairs: pairs('Bicp-Brad Bicp-DelA Brad-DelA DelM-DelP DelM-TrLa DelM-TrLo DelP-TrLa DelP-TrLo TrLa-TrLo'), head: 'after a mild stroke', sub: 'One person, arm score 61 of 66', tab: 'Mild' },
  { pairs: pairs('DelM-DelP TrLa-TrLo DelA-TrLa'), head: 'after a severe stroke', sub: 'One person, arm score 21 of 66', tab: 'Severe' },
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

const TABS = [[4, 122], [126, 148], [300, 128], [428, 128]]; // x and width of the four places
const TAB_Y = 532;
/* the small person, seen from the front, and the eight ways the hand can push: 0 inward, 90 up, 180 outward */
const [WX, WY, WK] = [386, 8, 1.36];
const [HX, HY, HR] = [WX + 66 * WK, WY + 117 * WK, 50];
const way = (deg, r) => [HX + Math.cos(rad(deg)) * r, HY - Math.sin(rad(deg)) * r];
/** An arrow from the hand, `long` px long */
const effort = (deg, long, w = 8) => {
  const [p, q, tip] = [way(deg, 17), way(deg, 17 + long - w * 1.4), way(deg, 17 + long)];
  const [nx, ny] = [Math.sin(rad(deg)) * w * 1.45, Math.cos(rad(deg)) * w * 1.45];
  const h = way(deg, 17 + long - w * 2);
  return [`M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}`, `M${f1(tip[0])} ${f1(tip[1])}L${f1(h[0] + nx)} ${f1(h[1] + ny)}L${f1(h[0] - nx)} ${f1(h[1] - ny)}Z`];
};
const ROUND = 2.6; // seconds for one push; it goes on for as long as somebody looks

export const teams = {
  body() {
    const name = (n) => {
      const { name: lines, x, y, a, at } = NODE[n];
      const from = [a === 'end' ? x + 6 : x - 6, y - 5 + (lines.length - 1) * 8 * TYPE];
      return `<path data-k="g-${n}" d="M${f1(from[0])} ${f1(from[1])}L${at[0]} ${at[1]}" stroke="#7b8aa3" stroke-width="1.300"/><text data-k="n-${n}" x="${x}" y="${y}" text-anchor="${a}" font-size="${f1(15 * TYPE)}" font-weight="600" fill="${MUTED}" paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? f1(16 * TYPE) : 0}">${l}</tspan>`).join('')}</text>`;
    };
    const tab = ([x, w], i) =>
      `<g data-stop="${i}" class="tap-stop" role="button" tabindex="0" aria-label="${STATES[i].head.replace(/^when p/, 'P').replace(/^after a/, 'A')}"><rect x="${x}" y="${TAB_Y - 40}" width="${w}" height="66" fill="transparent"/>${t(x + w / 2 + (i < 2 ? 12 : 0), TAB_Y + 6, STATES[i].tab, { size: 16.5, k: `t${i}` })}${i < 2 ? `<path data-k="ta${i}" d="M0 8V-7M-6 -1L0 -7L6 -1" transform="translate(${x + (i ? 25 : 34)} ${TAB_Y}) rotate(${i ? -90 : 0})" fill="none" stroke="${SEC}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</g>`;
    return `<g transform="translate(0 ${TOP})">${pic('team', 0, 0, 560, 430)}${Object.keys(M.m).map((n) => `<g data-k="m-${n}">${lit(n, 0, ` data-k="ma-${n}"`)}${lit(n, 1, ` data-k="mb-${n}"`)}</g>`).join('')}
        ${Object.keys(NODE).map(name).join('')}
        ${ALL.map((p) => `<path data-k="h-${p}" pathLength="1" d="${wire(p)}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="7.500" stroke-linecap="round"/><path data-k="l-${p}" pathLength="1" d="${wire(p)}" fill="none" stroke="#0b1b3a" stroke-width="3.200" stroke-linecap="round"/>`).join('')}
        ${Object.keys(NODE).map((n) => `<circle data-k="c-${n}" cx="${NODE[n].at[0]}" cy="${NODE[n].at[1]}" r="6" fill="#fff" stroke="#0b1b3a" stroke-width="2.500"/>`).join('')}
      </g>
      ${t(0, 58, '', { a: 'start', size: 66, w: 700, c: INK, k: 'num' })}${t(53, 32, 'pairs pull together', { a: 'start', size: 18, w: 600, c: INK, k: 'w1' })}${t(53, 55, '', { a: 'start', size: 18, w: 700, c: BLUE, k: 'head' })}${t(2, 82, '', { a: 'start', size: 15, k: 'sub', halo: true })}
      ${pic('team-who', WX, WY, 132 * WK, 150 * WK)}
      ${Array.from({ length: 8 }, (_, i) => `<circle data-k="d${i}" cx="${f1(way(i * 45, HR)[0])}" cy="${f1(way(i * 45, HR)[1])}" r="4" fill="#fff" stroke="#8fa0ba" stroke-width="1.600"/>`).join('')}
      <g data-k="push" stroke-linejoin="round"><path data-k="pu0" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path data-k="pu1" fill="#fff" stroke="#fff" stroke-width="6"/><path data-k="pu2" stroke="${BLUE}" stroke-width="8" stroke-linecap="round"/><path data-k="pu3" fill="${BLUE}"/></g>
      ${t(556, 236, 'Arm affected', { a: 'end', size: 14.5 })}${t(556, 236 + 17 * TYPE, 'by the stroke', { a: 'end', size: 14.5 })}
      ${t(4, TAB_Y - 34, 'Which way they push', { a: 'start', size: 14.5 })}${t(300, TAB_Y - 34, 'How strong the stroke is', { a: 'start', size: 14.5 })}
      <rect x="4" y="${TAB_Y - 22}" width="270" height="44" rx="22" fill="#e8eef7"/><rect x="300" y="${TAB_Y - 22}" width="256" height="44" rx="22" fill="#e8eef7"/>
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
        // once the lines stand, each team pulls while the hand pushes: all its muscles at the same moment
        const u = s > P.done ? (s - P.done) % ROUND : 0;
        const from = 0.2 + (n in team ? team[n] : 0) * 0.5;
        const pull = now < 0 || !(n in team) ? 0 : Math.sin(Math.PI * lin(u, from, from + 0.6));
        const [x, y] = M.m[n].c;
        k[`m-${n}`].setAttribute('transform', `translate(${x} ${y}) scale(${(1 + 0.11 * pull).toFixed(3)}) translate(${-x} ${-y})`);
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
      show(k.w1, now < 0 ? 0 : 1);
      k.head.textContent = now < 0 ? '' : st.head;
      k.sub.textContent = now < 0 ? '' : st.sub;
      // the effort: one way, or all eight in turn
      const u = s > P.done ? (s - P.done) % ROUND : 0;
      const turn = st.push === undefined;
      const i = turn ? Math.floor((Math.max(0, s - 0.3) / ROUND) * 8) : 0;
      const deg = turn ? 90 - 45 * (i % 8) : st.push;
      const v = turn ? Math.sin(Math.PI * lin(((Math.max(0, s - 0.3) / ROUND) * 8) % 1, -0.25, 1.25)) : seg(s, 0.1, 0.55);
      const long = turn ? lerp(20, 42, v) : lerp(12, 33, v) + (s > P.done ? 15 * seg(u, 0.05, 0.4) * (1 - seg(u, 1.35, 1.8)) : 0);
      const [bar, head] = effort(deg, long);
      ['pu0', 'pu2'].forEach((e) => k[e].setAttribute('d', bar));
      ['pu1', 'pu3'].forEach((e) => k[e].setAttribute('d', head));
      show(k.push, now < 0 || (turn && s < 0.3) ? 0 : turn ? 1 : v);
      for (let j = 0; j < 8; j++) k[`d${j}`].setAttribute('fill', now >= 0 && (turn || j * 45 === st.push) ? BLUE : '#fff');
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
        if (i < 2) k[`ta${i}`].setAttribute('stroke', i === now ? BLUE : SEC);
      });
    }
    const clip = player(render, svg);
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
        else clip.play(Infinity, P.done + 0.9);
      },
      finish() {
        this.step(STATES.length - 1);
        clip.end(P.done + 0.9);
      },
    };
  },
};
