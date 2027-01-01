/**
 * The movement loop: A3 lifts a cup, feels it, and holds it when a weight drops
 * in. A3 and what is inside it are pictures (assets/figures/people); the signals
 * are drawn live on top.
 * Scrolling goes through four stops: command, feedback and reflex each play
 * once, in slow motion; then the picture becomes a map of the studies.
 */
import { BODY } from '../data/bodies.js?v=20261231c';
import { clamp, seg, lin, lerp, f1, esc, set, show, parts, player, backdrop, pictures, whenNear, lamp } from './draw.js?v=20261231c';

const L = BODY.loop;
const LAST = L.frames.length - 1; // the cup is up
const GRIP = L.grip - 1; // the hand has closed
const LIT = { out: '#5aa8ff', back: '#3fe0a0', reflex: '#ff7466' };
const HOT = '#ffffff';
const NAMES = ['loop', ...L.frames.map((_, i) => `arm-${String(i).padStart(2, '0')}`)];
const pairs = (a) => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]]);
const FR = L.frames.map((f) => ({ ...f, bi: pairs(f.bi), thumb: pairs(f.thumb), index: pairs(f.index), middle: pairs(f.middle), belly: pairs(f.belly) }));
const mixPts = (a, b, k) => a.map(([x, y], i) => [lerp(x, b[i][0], k), lerp(y, b[i][1], k)]);

/** A line one can walk along: at(share) */
function road(pts) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = d[d.length - 1];
  return {
    pts,
    d,
    long,
    at(v) {
      const s = clamp(v) * long;
      let i = 1;
      while (i < d.length - 1 && d[i] < s) i += 1;
      const k = (s - d[i - 1]) / Math.max(1e-6, d[i] - d[i - 1]);
      return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
    },
  };
}
/** Nerves pass a signal on from gap to gap: it hurries, waits, hurries */
const hop = (s, n) => {
  const x = s * n;
  const i = Math.floor(x);
  return (i + clamp((x - i) * 1.5) ** 1.4) / n;
};
const LONG = [3.5, 3, 4]; // seconds of each moment
/* where each study works on the loop, once the cup is up */
const P = L.spot;
const SPOTS = [
  ['reflex', ...P.reflex],
  ['muscles', ...P.muscle],
  ['movement', ...P.wrist],
  ['feedback', ...P.tip],
  ['cord', ...P.cord],
  ['brain', ...P.brain],
];
const TURN = 2.4; // seconds on each of them while nobody points
const AMBER = '#ffb84d';

function scene(kind) {
  const wide = kind === 'wide';
  const label = (n, { x, y, a = 'start', l }) =>
    `<g data-k="n-${n.at}" class="bl-tag"><path d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}" class="bl-lead"/><circle cx="${l[0]}" cy="${l[1]}" r="3.500" class="bl-pin"/><text x="${x}" y="${y}" text-anchor="${a}" class="bl-name">${esc(n.name)}</text></g>`;
  const AT = wide
    ? {
        brain: { x: 718, y: 78, l: [640, 116, 706, 74] },
        cord: { x: 718, y: 228, l: [566, 272, 706, 223] },
        nerve: { x: 380, y: 226, a: 'middle', l: [489, 356, 406, 236] },
        muscle: { x: 380, y: 288, a: 'middle', l: [430, 386, 393, 298] },
      }
    : {
        brain: { x: 838, y: 82, a: 'end', l: [640, 116, 726, 76] },
        cord: { x: 838, y: 290, a: 'end', l: [566, 276, 644, 279] },
        nerve: { x: 362, y: 214, a: 'middle', l: [489, 356, 400, 228] },
        muscle: { x: 362, y: 286, a: 'middle', l: [430, 386, 386, 300] },
      };
  const spot = ([at, x, y]) => `<g data-k="s-${at}" data-spot="${at}" class="bl-spot" transform="translate(${x} ${y})"><circle r="${wide ? 26 : 34}" fill="transparent"/><circle r="${wide ? 15 : 21}" class="bl-ring"/><circle r="${wide ? 7 : 10}" class="bl-dot"/></g>`;
  return {
    body: (nodes) => `<g data-k="names">${nodes.map((n) => label(n, AT[n.at])).join('')}</g>
      <circle data-k="ball" r="19" fill="url(#lb${kind})"/><radialGradient id="lb${kind}" cx="0.36" cy="0.3" r="0.8"><stop offset="0" stop-color="#e9eef7"/><stop offset="0.4" stop-color="#8796ae"/><stop offset="1" stop-color="#2a3448"/></radialGradient>
      <text data-k="say" class="bl-say" text-anchor="start"></text><g data-k="spots">${SPOTS.map(spot).join('')}</g>`,
    init(svg) {
      const k = parts(svg);
      const holder = svg.parentElement; // before the picture gets its own frame
      const side = holder?.querySelector('.loop-side');
      const keys = [...(side?.querySelectorAll('.loop-key li') || [])];
      const dots = [...(side?.querySelectorAll('.loop-dots button') || [])];
      const now_ = side?.querySelector('.loop-map-now');
      const links = SPOTS.map(([at]) => side?.querySelector(`[data-at="${at}"]`));
      const motor = new Path2D(L.motor);
      const sensor = new Path2D(L.sensor);
      let art = null; // the pictures
      let step = -1;
      let now = 0; // which picture of the arm
      let S = { glow: {}, on: [] };

      /* one signal: the way behind it stays lit, the head is white hot */
      const beam = (g, r, s, c, { from = 0, wire = 1, size = 1 } = {}) => {
        if (s <= from) return;
        const end = Math.min(1, s);
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        const n = Math.ceil((end - from) * 60) + 1;
        for (let i = 0; i <= n; i++) {
          const [x, y] = r.at(from + ((end - from) * i) / n);
          if (i) g.lineTo(x, y);
          else g.moveTo(x, y);
        }
        g.globalCompositeOperation = 'source-over';
        g.strokeStyle = c;
        [[15, 0.1], [8.5, 0.22], [4.2, 0.95]].forEach(([w, a]) => {
          g.lineWidth = w;
          g.globalAlpha = a * wire;
          g.stroke();
        });
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'lighter';
        if (s >= 1) return;
        const head = hop(s, Math.round(r.long / 26));
        for (let i = 9; i >= 0; i--) {
          const [x, y] = r.at(head - (i * 5.5) / r.long);
          lamp(g, x, y, (15 - i) * 1.6 * size, c, 0.6 * (1 - i / 10) ** 1.3);
        }
        const [x, y] = r.at(head);
        lamp(g, x, y, 12 * size, HOT, 1);
      };
      const lit = (g, path, c, a, [x, y]) => {
        if (a <= 0.01) return;
        lamp(g, x, y, 70, c, a * 0.5);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = a * 0.8;
        g.fillStyle = c;
        g.fill(path);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'lighter';
      };

      const again = backdrop(svg, (g) => {
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        if (!art) {
          g.fillStyle = '#101b36';
          g.fillRect(-20, -20, 1200, 700);
          return;
        }
        g.drawImage(art[0], 0, 0, 1080, 640);
        g.drawImage(art[0], art[0].naturalWidth - 2, 0, 1, art[0].naturalHeight, 1079, 0, 90, 640); // the room goes on
        const a = Math.min(LAST, Math.floor(now));
        const q = now - a;
        const [x0, y0, x1, y1] = L.box;
        g.drawImage(art[1 + a], x0, y0, x1 - x0, y1 - y0);
        if (q > 0.02 && a < LAST) {
          g.globalAlpha = q;
          g.drawImage(art[2 + a], x0, y0, x1 - x0, y1 - y0);
          g.globalAlpha = 1;
        }
        const [A, B] = [FR[a], FR[Math.min(LAST, a + 1)]];
        const arm = (n) => mixPts(A[n], B[n], q);
        g.globalCompositeOperation = 'lighter';
        lit(g, motor, LIT.out, S.glow.motor || 0, L.mot[0]);
        lit(g, sensor, LIT.back, S.glow.sensor || 0, L.sen[L.sen.length - 1]);
        if (S.glow.muscle > 0.01) arm('belly').forEach(([x, y], i, all) => lamp(g, x, y, 34 * Math.sin((Math.PI * (i + 0.7)) / (all.length + 0.4)), S.glow.hue || LIT.out, S.glow.muscle * 0.5));
        const roads = {};
        const get = (n) => {
          if (!roads[n]) {
            roads[n] = road(
              {
                bi: () => [...L.mot, ...arm('bi')],
                grip: () => [...L.mot, ...arm('index').slice(0, 21)],
                thumb: () => [...arm('thumb').reverse(), ...L.sen],
                index: () => [...arm('index').reverse(), ...L.sen],
                middle: () => [...arm('middle').reverse(), ...L.sen],
                up: () => arm('bi').reverse(),
                down: () => arm('bi'),
                late: () => [...arm('bi').reverse(), ...L.sen],
              }[n]()
            );
          }
          return roads[n];
        };
        S.on.forEach(([n, s, c, o]) => beam(g, get(n), s, c, o));
        (S.spots || []).forEach(([x, y, r, c, v]) => lamp(g, x, y, r, c, v));
        if (S.tips > 0.01) ['thumb', 'index', 'middle'].forEach((n) => { const p = arm(n); lamp(g, ...p[p.length - 1], 30, LIT.back, S.tips); });
        g.globalCompositeOperation = 'source-over';
      });

      const cordAt = L.mot[L.mot.length - 1];
      const on = (...names) => ['brain', 'cord', 'nerve', 'muscle', 'move', 'sense'].forEach((n) => k[`n-${n}`]?.classList.toggle('is-on', names.includes(n)));
      let said = null;
      const say = (text, x, y) => {
        if (text === said) return;
        said = text; // two lines on a phone
        k.say.innerHTML = (wide ? [text.replace('|', ' ')] : text.split('|')).map((l, i) => `<tspan x="${x || 0}" dy="${i ? 36 : 0}">${l}</tspan>`).join('');
        if (text) set(k.say, { x, y });
      };
      /** One moment, s seconds in */
      const pose = [
        // Command: the order goes out, the hand closes, the arm lifts
        (s) => {
          now = s < 1.75 ? GRIP * seg(s, 1.35, 1.75) : lerp(GRIP, LAST, seg(s, 1.85, 3.05));
          const go = [0.25, 0.85, 1.45, 2.05];
          const end = seg(s, 3.05, 3.5);
          S = {
            glow: { motor: Math.max(...go.map((t) => Math.exp(-(((s - t) / 0.24) ** 2)))) * 0.9 + 0.25 * (1 - end), muscle: seg(s, 1.7, 2) * (1 - 0.65 * end) },
            on: go.flatMap((t, i) => [['bi', lin(s, t, t + 1.35), LIT.out, { wire: i ? 0 : 1 - 0.45 * end }], ['grip', lin(s, t, t + 1.5), LIT.out, { wire: i ? 0 : 0.8 - 0.4 * end, size: 0.85 }]]),
          };
          on(...['brain', 'cord', 'nerve', 'muscle', 'move'].filter((_, i) => s > [0.1, 0.55, 1, 1.6, 2][i]));
          say('');
        },
        // Sense: skin and muscle report back
        (s) => {
          now = LAST - 1.6 * Math.sin(Math.PI * lin(s, 2.1, 2.9)); // the brain corrects a little
          const go = [0.2, 0.75, 1.3];
          const end = seg(s, 2.6, 3);
          S = {
            glow: { motor: 0, sensor: seg(s, 1.7, 2) * (1 - 0.4 * end), muscle: 0.4 * (1 - seg(s, 0, 0.6)) + 0.4 * Math.sin(Math.PI * lin(s, 2.1, 2.9)), hue: LIT.back },
            tips: 0.9 * (1 - 0.5 * end) * seg(s, 0, 0.2),
            on: go.flatMap((t, i) => ['index', 'thumb', 'middle'].map((n, j) => [n, lin(s, t + j * 0.07, t + 1.5 + j * 0.07), LIT.back, { wire: i ? 0 : 1 - 0.45 * end, size: j ? 0.7 : 1 }])).concat([['late', lin(s, 0.5, 1.75), LIT.back, { wire: 0.6 - 0.3 * end, size: 0.8 }]]),
          };
          on(...['sense', 'muscle', 'nerve', 'cord', 'brain'].filter((_, i) => s > [0, 0.4, 0.6, 1.2, 1.7][i]));
          say('');
        },
        // Stretch reflex: a weight drops in, the arm dips, the cord pulls it back up
        (s) => {
          const HIT = 0.5;
          const DOWN = LAST - 10;
          now = s < HIT ? LAST : s < 1.62 ? lerp(LAST, DOWN, 1 - (1 - lin(s, HIT, 0.86)) ** 2) : lerp(DOWN, LAST, seg(s, 1.62, 2.12)) - 1.3 * Math.sin(Math.PI * lin(s, 2.12, 2.6));
          const up = lin(s, 0.62, 1.1);
          const down = lin(s, 1.16, 1.6);
          const late = lin(s, 1.0, 2.95);
          const flash = Math.sin(Math.PI * lin(s, 1.02, 1.36));
          const end = seg(s, 3.2, 4);
          S = {
            glow: { sensor: seg(s, 2.85, 3.15) * 0.9, muscle: Math.max(0.5 * seg(s, HIT, 0.7) * (1 - seg(s, 0.9, 1.3)), seg(s, 1.55, 1.7) * (1 - 0.55 * end)), hue: LIT.reflex },
            on: [['late', late, LIT.back, { wire: 0.5 * (1 - 0.4 * end), size: 0.7 }], ['up', up, LIT.reflex, { wire: 1 - 0.3 * end, size: 1.2 }], ['down', down, LIT.reflex, { wire: 1 - 0.3 * end, size: 1.2 }]],
            spots: [[...cordAt, 58, LIT.reflex, flash], [...cordAt, 20, HOT, flash], [...cordAt, 34, LIT.reflex, 0.45 * lin(s, 1.2, 1.4)]],
          };
          on(...['muscle', 'cord'].filter((_, i) => s > [HIT, 1][i]), ...(s > 1.55 ? ['nerve', 'move'] : []), ...(s > 2.9 ? ['brain'] : []));
          const words = s < 0.95 ? ['A weight drops in', 0] : s < 2.75 ? ['The spinal cord|pulls it back up', 1] : ['Only now does|the brain hear', 2];
          const spots = wide ? [[88, 226], [26, 188], [26, 188]] : [[106, 62], [106, 62], [106, 62]];
          say(words[0], ...spots[words[1]]);
        },
      ];
      /** The map: one study's part of the loop at work, u seconds in */
      const work = {
        reflex: (u) => {
          const v = u % 1.9;
          const flash = Math.sin(Math.PI * lin(v, 0.42, 0.72));
          now = LAST - 1.5 * Math.sin(Math.PI * lin(v, 0.95, 1.4));
          return {
            glow: { muscle: 0.25 + 0.75 * Math.sin(Math.PI * lin(v, 0.9, 1.6)), hue: LIT.reflex },
            on: [['up', lin(v, 0, 0.5), LIT.reflex, { wire: 0.9, size: 1.1 }], ['down', lin(v, 0.55, 1), LIT.reflex, { wire: 0.9, size: 1.1 }]],
            spots: [[...cordAt, 56, LIT.reflex, flash], [...cordAt, 18, HOT, flash]],
          };
        },
        muscles: (u) => {
          const [a, b, c] = [0, 2.1, 4.2].map((h) => 0.5 + 0.5 * Math.sin(u * 5 + h));
          return { glow: { muscle: 0.35 + 0.6 * a, hue: AMBER }, on: [], spots: [[...P.shoulder, 44, AMBER, 0.25 + 0.6 * b], [...P.reflex, 38, AMBER, 0.2 + 0.55 * c], [...P.wrist, 34, AMBER, 0.2 + 0.5 * b]] };
        },
        movement: (u) => {
          now = LAST - 8 * (1 - Math.cos((u / TURN) * 2 * Math.PI)) * 0.5;
          return { glow: { muscle: 0.5 }, on: [['bi', 1, LIT.out, { wire: 0.55 }]] };
        },
        feedback: (u) => ({
          glow: { sensor: 0.35 + 0.55 * seg(u, 1.1, 1.6) },
          tips: 0.9,
          on: [0, 0.6, 1.2].flatMap((t, i) => ['index', 'thumb', 'middle'].map((n, j) => [n, lin((u + 1.8 - t) % 1.8, j * 0.05, 1.4 + j * 0.05), LIT.back, { wire: i ? 0 : 0.75, size: j ? 0.7 : 1 }])),
        }),
        cord: (u) => ({
          on: [],
          glow: {},
          spots: L.line.map((at, i) => [...at, 34, AMBER, 0.2 + 0.7 * (0.5 + 0.5 * Math.sin(u * 5.2 - i * 0.8)) ** 2]),
        }),
        brain: (u) => ({ on: [], glow: { motor: 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(u * 5)), sensor: 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(u * 5 - 1)) } }),
      };
      let focus = -2; // the study in front
      let hand = -1; // the one somebody points at
      let shown = false;
      let raf = 0;
      const front = (i) => {
        if (i === focus) return;
        focus = i;
        SPOTS.forEach(([at], j) => k[`s-${at}`].classList.toggle('is-on', j === i));
        links.forEach((a, j) => a?.classList.toggle('is-on', j === i));
        // phones have room for one question at a time
        if (now_) now_.textContent = i < 0 ? 'Tap a point to see the study.' : links[i].querySelector('.loop-map-ask').textContent;
      };
      const rest = () => {
        front(-1);
        now = LAST;
        carry();
        S = { glow: { motor: 0.25, sensor: 0.25, muscle: 0.3 }, on: [['bi', 1, LIT.out, { wire: 0.4 }], ['index', 1, LIT.back, { wire: 0.3 }]] };
        again();
      };
      // the points on the hand go where the hand goes
      const carry = () => {
        const a = Math.min(LAST, Math.floor(now));
        const tip = (f) => f.index[f.index.length - 1];
        const [p, q, o] = [tip(FR[a]), tip(FR[Math.min(LAST, a + 1)]), tip(FR[LAST])];
        const by = [0, 1].map((i) => lerp(p[i], q[i], now - a) - o[i]);
        SPOTS.forEach(([at, x, y]) => {
          const m = { movement: 0.8, feedback: 1 }[at];
          if (m) set(k[`s-${at}`], { transform: `translate(${f1(x + by[0] * m)} ${f1(y + by[1] * m)})` });
        });
      };
      let began = 0;
      const tour = (ms) => {
        raf = 0;
        if (step !== 3 || !shown) return;
        began = began || ms;
        const t = (ms - began) / 1000;
        const i = hand >= 0 ? hand : Math.floor(t / TURN);
        if (i >= SPOTS.length) return void rest(); // once round, then quiet
        front(i);
        now = LAST;
        S = work[SPOTS[i][0]](hand >= 0 ? t : t % TURN);
        carry();
        again();
        raf = requestAnimationFrame(tour);
      };
      const run = () => {
        if (!raf && step === 3 && shown) raf = requestAnimationFrame(tour);
      };
      const point = (i) => {
        hand = i;
        began = 0;
        if (i < 0 && step === 3) rest();
        else run();
      };
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      [...links, ...SPOTS.map(([at]) => k[`s-${at}`])].forEach((el, i) => {
        if (!el || calm) return;
        const j = i % SPOTS.length;
        ['pointerenter', 'focus'].forEach((n) => el.addEventListener(n, () => point(j)));
        ['pointerleave', 'blur'].forEach((n) => el.addEventListener(n, () => hand === j && point(-1)));
      });
      SPOTS.forEach(([at], i) => k[`s-${at}`].addEventListener('click', () => links[i]?.click()));
      if (!calm && 'IntersectionObserver' in window)
        new IntersectionObserver(([e]) => {
          shown = e.isIntersecting;
          run();
        }).observe(svg);

      function render(s) {
        if (step < 0) {
          now = 0;
          S = { glow: { motor: 0.2 }, on: [] };
          on('brain');
          say('');
        } else pose[step](s);
        // the weight, until it is in the cup
        const fall = step === 2 ? lin(s, 0.02, 0.5) : 0;
        const [rx, ry] = FR[LAST].rim;
        show(k.ball, step === 2 && fall < 1 ? 1 : 0);
        set(k.ball, { cx: f1(rx), cy: f1(lerp(ry - 142, ry + 4, fall ** 2)) });
        ['n-nerve', 'n-muscle'].forEach((n) => show(k[n], step === 2 ? seg(s, 0.5, 0.75) : 1)); // it falls past these two names
        again();
      }
      const clip = player(render);
      whenNear(svg, () =>
        pictures(NAMES, (all) => {
          art = all;
          again();
        })
      );
      render(0);
      return {
        stops: 4,
        finish() {
          this.step(3);
        },
        dwell: (n) => [1.9, 1.6, 2.6, 0.8][n], // seconds before the next one may begin
        step(next) {
          if (next === step) return;
          step = next;
          dots.forEach((b, i) => b.classList.toggle('is-on', i === Math.max(0, step)));
          keys.forEach((li, i) => {
            li.classList.toggle('is-on', i === Math.max(0, step));
            li.classList.toggle('is-past', i < step);
          });
          const map = step === 3;
          holder?.classList.toggle('is-map', map);
          side?.querySelector('.loop-map').toggleAttribute('inert', !map);
          side?.querySelector('.loop-key').toggleAttribute('inert', map);
          show(k.names, map ? 0 : 1);
          show(k.spots, map ? 1 : 0);
          k.spots.style.pointerEvents = map ? 'auto' : 'none';
          if (map) {
            clip.stop();
            show(k.ball, 0);
            say('');
            [hand, began] = [-1, 0];
            if (calm) rest();
            else run();
          } else {
            front(-1);
            if (step < 0) clip.end(0);
            else clip.play(LONG[step]);
          }
        },
      };
    },
  };
}
export const loopWide = scene('wide');
export const loopPhone = scene('phone');
