/**
 * The skeleton of A3 in the page: turns of its own joints, nothing else.
 * Axes of the character: x its left, -y its front, z up; its height is 1.
 * A turn is three rows. `whole` turns are told in these axes, from the rest pose;
 * `own` turns come on top of the bone before, told in the axes of the rest pose.
 */
import { A3 } from '../data/a3.js?v=20261231c';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => {
  const l = size(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const STILL = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const times = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
export const flip = (A) => [0, 1, 2].map((i) => [A[0][i], A[1][i], A[2][i]]);
export const on = (A, p) => A.map((r) => dot(r, p));
/** A turn by `deg` degrees about the direction u */
export function turn(u, deg) {
  const [x, y, z] = unit(u);
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}
/** The shortest turn from direction a to direction b */
export function swing(a, b) {
  const [p, q] = [unit(a), unit(b)];
  const v = cross(p, q);
  const c = dot(p, q);
  const k = 1 / Math.max(1e-6, 1 + c);
  return [
    [c + v[0] * v[0] * k, v[0] * v[1] * k - v[2], v[0] * v[2] * k + v[1]],
    [v[0] * v[1] * k + v[2], c + v[1] * v[1] * k, v[1] * v[2] * k - v[0]],
    [v[0] * v[2] * k - v[1], v[1] * v[2] * k + v[0], c + v[2] * v[2] * k],
  ];
}
/** How far R turns about the direction u, in degrees */
const about = (R, u) => (2 * Math.atan2(dot([R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]], u), 1 + R[0][0] + R[1][1] + R[2][2]) * 180) / Math.PI;

const ID = Object.fromEntries(A3.bones.map((n, i) => [n, i]));
const [REST, FROM] = [A3.joints, A3.parent];
/** Where a joint is in the rest pose */
export const joint = (n) => REST[ID[n]];

export function person() {
  const whole = {};
  const own = {};
  let root = [0, 0, 0];
  /** turn and place of every bone */
  const frames = () => {
    const G = [];
    const P = [];
    A3.bones.forEach((n, i) => {
      const p = FROM[i];
      if (p < 0) {
        G.push(whole[n] || STILL);
        P.push(add(REST[i], root));
        return;
      }
      P.push(add(P[p], on(G[p], sub(REST[i], REST[p]))));
      G.push(whole[n] || (own[n] ? times(G[p], own[n]) : G[p]));
    });
    return { G, P };
  };
  return {
    whole,
    own,
    move(to) {
      root = to;
    },
    at: (n) => frames().P[ID[n]],
    /**
     * An arm reaches for a place. side: 'Right' or 'Left'; wrist: where the wrist
     * goes; hand: turn of the hand; lean: a place the elbow keeps to.
     */
    arm(side, wrist, hand, lean) {
      const n = ['Arm', 'ForeArm', 'ForearmTwist', 'Hand'].map((s) => side + s);
      n.forEach((x) => delete whole[x]);
      const { G, P } = frames();
      const S = P[ID[n[0]]];
      const up = G[FROM[ID[n[0]]]];
      const [a, b] = [sub(joint(n[1]), joint(n[0])), sub(joint(n[3]), joint(n[1]))];
      const [lu, lf] = [size(a), size(b)];
      let d = sub(wrist, S);
      const far = Math.min(size(d), (lu + lf) * 0.9995);
      d = unit(d);
      const w = add(S, d, far);
      const c = (lu * lu - lf * lf + far * far) / (2 * far);
      let out = sub(lean, S);
      out = unit(add(out, d, -dot(out, d)));
      const e = add(add(S, d, c), out, Math.sqrt(Math.max(0, lu * lu - c * c)));
      const [du, df] = [unit(sub(e, S)), unit(sub(w, e))];
      const u0 = times(swing(on(up, a), du), up);
      const f0 = times(swing(on(u0, b), df), u0);
      // the turn of the hand runs through the whole arm, a little more at every joint
      const t = about(times(hand, flip(f0)), df);
      whole[n[0]] = times(turn(du, about(turn(df, t * 0.5), du) * 0.25), u0);
      whole[n[1]] = times(turn(df, t * 0.42), f0);
      whole[n[2]] = times(turn(df, t * 0.75), f0);
      whole[n[3]] = hand;
      return w;
    },
    /** One matrix (3 x 4, rows) for every bone, into the scene: A turns and scales, b shifts */
    bones(A, b) {
      const { G, P } = frames();
      return G.map((g, i) => {
        const R = times(A, g);
        const o = sub(P[i], on(g, REST[i]));
        return R.flatMap((r, k) => [...r, dot(A[k], o) + b[k]]);
      });
    },
  };
}
