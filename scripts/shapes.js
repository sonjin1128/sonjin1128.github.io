/**
 * Simple solids for the 3D scenes: a box with round edges, a shape turned on a
 * wheel, a plate. Each is { p, n, i }: points, directions, triangles; y is up.
 */
import { add, sub, unit } from './rig.js?v=20261231c';

/** A box with round edges; h: half sizes, r: radius of the edges */
export function block([hx, hy, hz], r, n = 2) {
  const p = [];
  const m = [];
  const i = [];
  const h = [hx, hy, hz];
  for (let axis = 0; axis < 3; axis++)
    for (const s of [-1, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const cut = (k) => [...Array.from({ length: n + 1 }, (_, j) => -h[k] + (r * j) / n), ...Array.from({ length: n + 1 }, (_, j) => h[k] - r + (r * j) / n)];
      const [U, V] = [cut(u), cut(v)];
      const base = p.length / 3;
      V.forEach((b) =>
        U.forEach((a) => {
          const q = [0, 0, 0];
          [q[axis], q[u], q[v]] = [s * h[axis], a, b];
          const c = q.map((x, k) => Math.min(h[k] - r, Math.max(r - h[k], x)));
          const d = unit(sub(q, c));
          p.push(...add(c, d, r));
          m.push(...d);
        })
      );
      const w = U.length;
      for (let b = 0; b < V.length - 1; b++)
        for (let a = 0; a < w - 1; a++) {
          const k = base + b * w + a;
          i.push(...(s > 0 ? [k, k + 1, k + w + 1, k, k + w + 1, k + w] : [k, k + w + 1, k + 1, k, k + w, k + w + 1]));
        }
    }
  return { p, n: m, i };
}
/** A shape turned on a wheel: profile [radius, height] from the bottom middle outside, up, and down inside */
export function lathe(profile, seg = 44) {
  const p = [];
  const n = [];
  const i = [];
  profile.forEach(([r, y], j) => {
    const a = profile[Math.max(0, j - 1)];
    const b = profile[Math.min(profile.length - 1, j + 1)];
    const [dr, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(dr, dy) || 1;
    for (let k = 0; k <= seg; k++) {
      const t = (k / seg) * 2 * Math.PI;
      p.push(r * Math.cos(t), y, r * Math.sin(t));
      n.push((dy / l) * Math.cos(t), -dr / l, (dy / l) * Math.sin(t));
    }
    if (j)
      for (let k = 0; k < seg; k++) {
        const c = j * (seg + 1) + k;
        const d = c - seg - 1;
        i.push(d, c, d + 1, d + 1, c, c + 1);
      }
  });
  return { p, n, i };
}
/** A flat plate with round corners and a soft edge; outline by a superellipse */
export function plate([hx, hy, hz], r, power = 3.4, seg = 96) {
  const ring = (k, y) =>
    Array.from({ length: seg }, (_, i) => {
      const a = (i / seg) * 2 * Math.PI;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const e = 2 / power;
      return [(hx - k) * Math.sign(c) * Math.abs(c) ** e, y, (hz - k) * Math.sign(s) * Math.abs(s) ** e];
    });
  const rows = [];
  for (let j = 0; j <= 4; j++) rows.push([r * (1 - Math.sin((j / 4) * (Math.PI / 2))), hy - r * (1 - Math.cos((j / 4) * (Math.PI / 2))), (j / 4) * (Math.PI / 2)]);
  for (let j = 0; j <= 4; j++) rows.push([r * (1 - Math.cos((j / 4) * (Math.PI / 2))), -hy + r * (1 - Math.sin((j / 4) * (Math.PI / 2))), Math.PI / 2 + (j / 4) * (Math.PI / 2)]);
  const p = [0, hy, 0];
  const n = [0, 1, 0];
  const i = [];
  rows.forEach(([k, y, t], j) => {
    const q = ring(k, y);
    q.forEach((v, s) => {
      const [a, b] = [q[(s + 1) % seg], q[(s + seg - 1) % seg]];
      const o = unit([a[2] - b[2], 0, b[0] - a[0]]);
      const f = o[0] * v[0] + o[2] * v[2] < 0 ? -1 : 1;
      p.push(...v);
      n.push(o[0] * f * Math.sin(t), Math.cos(t), o[2] * f * Math.sin(t));
      const [c, d] = [1 + j * seg + s, 1 + j * seg + ((s + 1) % seg)];
      if (!j) i.push(0, d, c);
      else i.push(c - seg, d - seg, d, c - seg, d, c);
    });
  });
  return { p, n, i };
}

/**
 * Puts solids into one mesh for the studio, whose axes run down instead of up.
 * parts: [solid, material, group]
 */
export function join(parts) {
  const [P, N, A, I] = [[], [], [], []];
  parts.forEach(([s, mat, group = 0]) => {
    const base = P.length / 3;
    for (let k = 0; k < s.p.length; k++) P.push(s.p[k]);
    for (let k = 0; k < s.n.length; k += 3) {
      const d = unit([s.n[k], s.n[k + 1], s.n[k + 2]]);
      N.push(...d.map((x) => Math.round(x * 127)), 0);
      A.push(mat, group, 0, 0);
    }
    for (let k = 0; k < s.i.length; k += 3) I.push(base + s.i[k], base + s.i[k + 2], base + s.i[k + 1]);
  });
  return { p: new Float32Array(P), n: new Int8Array(N), a: new Uint8Array(A), i: new Uint32Array(I) };
}
