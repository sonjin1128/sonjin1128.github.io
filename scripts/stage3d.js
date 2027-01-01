/**
 * One studio for every 3D scene of the page: the opening story and the robots.
 * They share the graphics context, the materials, the body of A3 and the care
 * for slow machines.
 */
import { studio, camera, look } from './clay3d.js?v=20261231c';

/* What things are made of: [color, roughness]. The robots as in their films:
   one light frame; the motor dark, what switches gold, what holds the arm brown.
   Matcha is the color A3 came with. */
const MATCHA = [0.1946, 0.3095, 0.1329];
const MATERIALS = [['#e2e0da', 0.55], ['#b9bec3', 0.45], ['#2f3a44', 0.5], ['#46535f', 0.5], ['#e8a23a', 0.5], ['#2b3138', 0.7], ['#1d242b', 0.6], ['#8a5a3c', 0.75], ['#5d3b27', 0.8], [MATCHA, 0.76], ['#f4f3ef', 0.4], ['#2f74dc', 0.45], ['#6b4327', 0.35], ['#cdcec6', 0.7]];
/** numbers of the materials that scenes ask for by name */
export const MAT = { paint: 0, skin: 9, china: 10, blue: 11, tea: 12, table: 13 };
export const linear = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));

let S; // the shared renderer
const meshes = {};
export const mesh = (name, make) => meshes[name] || (meshes[name] = S.mesh(make()));

/* Slow graphics: fewer pixels first, then fewer pictures, so scrolling stays
   smooth. One hiccup does not count, nor does a window left in the background. */
const FLOOR = 0.64;
const pace = { quality: 1, cost: 0, slow: 0, lag: 0, good: 0, tries: 2, last: 0 };
function lighten() {
  pace.quality = Math.max(FLOOR, pace.quality * 0.8);
  pace.cost *= 0.64;
  pace.slow = pace.lag = pace.good = 0;
}
/** ms: how long one picture took */
function spent(ms) {
  pace.cost = pace.cost ? pace.cost * 0.7 + ms * 0.3 : ms;
  if (ms <= 24) pace.slow = Math.max(0, pace.slow - 1);
  else {
    pace.slow += ms > 150 ? 4 : ms > 60 ? 2 : 1;
    pace.good = 0;
  }
  if (pace.slow >= 8 && pace.quality > FLOOR) lighten();
}
/** Called for every picture while a scene runs by itself */
export function beat() {
  const now = performance.now();
  const gap = now - pace.last;
  pace.last = now;
  if (gap < 8 || gap > 400) return;
  const late = gap > 45;
  pace.lag = late ? pace.lag + 1 : Math.max(0, pace.lag - 1);
  pace.good = late ? 0 : pace.good + 1;
  if (pace.lag >= 12 && pace.quality > FLOOR) lighten();
  else if (pace.good > 240 && pace.quality < 1 && pace.tries > 0) {
    // smooth for a while: try full sharpness again
    pace.tries -= 1;
    pace.good = 0;
    pace.quality = 1;
  }
}

/** Canvas behind the svg, both in the same drawing units */
export function stage(svg, name = svg.dataset.scene || '') {
  S = S || studio({ materials: MATERIALS });
  if (!S) throw new Error('no WebGL2');
  const [w, h] = svg.getAttribute('viewBox').split(' ').slice(2).map(Number);
  const wrap = document.createElement('div');
  wrap.className = 'fig-stage';
  wrap.dataset.fig = name;
  const canvas = document.createElement('canvas');
  canvas.className = 'fig-solid';
  canvas.setAttribute('aria-hidden', 'true');
  svg.before(wrap);
  wrap.append(canvas, svg);
  const ctx = canvas.getContext('2d');
  let css = 0;
  let last = null;
  let drawn = 0;
  let shown = 0;
  let later = 0;
  const paint = () => {
    if (!css || !last) return;
    const start = performance.now();
    if (pace.quality <= FLOOR && pace.cost > 45 && start - shown < pace.cost * 2) {
      later = later || setTimeout(() => {
        later = 0;
        paint();
      }, pace.cost * 2);
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    S.draw(ctx, last.items, { ...last.view, w, h }, (css / w) * Math.max(1.5, dpr) * pace.quality);
    shown = performance.now();
    drawn += 1;
    if (drawn < 4) return; // the first ones also send the model to the graphics card
    spent(shown - start);
  };
  new ResizeObserver(() => {
    css = wrap.clientWidth;
    paint();
  }).observe(wrap);
  css = wrap.clientWidth;
  return {
    wrap,
    paint,
    /** at: the model point shown at `to` (drawing units); returns a projector.
        An item with end: [y, length] runs out softly at that height of the picture */
    frame(items, { az, el, at, scale, to = [w / 2, h / 2], ...rest }) {
      const cam = camera(az, el);
      const c = look(cam, at);
      items = items.map((it) => {
        if (!it.end) return it;
        const [y, long] = it.end;
        return { ...it, fade: [...cam[1].map((v) => (-v * scale) / long), (y - to[1] + c[1] * scale) / long] };
      });
      const o = [c[0] - (to[0] - w / 2) / scale, c[1] - (to[1] - h / 2) / scale];
      // the renderer wants the model point at the centre of the picture
      const mid = cam[0].map((_, i) => cam[0][i] * o[0] + cam[1][i] * o[1] + cam[2][i] * c[2]);
      last = { items, view: { cam, at: mid, scale, ...rest } };
      paint();
      return (p) => {
        const v = look(cam, p);
        return [(v[0] - o[0]) * scale + w / 2, (v[1] - o[1]) * scale + h / 2];
      };
    },
  };
}

