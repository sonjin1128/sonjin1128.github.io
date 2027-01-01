/**
 * A small WebGL2 studio for matte solid models: one large soft light from the
 * upper left, an even sky, dark where things come close, soft shadows.
 * One hidden canvas draws every figure and copies the picture out, so the page
 * never holds more than one graphics context.
 *
 * Axes of a model: X right, Y down, Z toward the viewer of a side view.
 * The light belongs to the viewer: it stays upper left from every side.
 */

/* ── Small 3x4 matrices, stored as rows ─────────────────────────────────── */
export const UNIT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export const shift = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
/** Turn by d degrees in the side view (X, Y) about c, and move c to `to` */
export const turnXY = (d, c, to = c) => {
  const a = (d * Math.PI) / 180;
  const [k, s] = [Math.cos(a), Math.sin(a)];
  return [k, -s, 0, to[0] - k * c[0] + s * c[1], s, k, 0, to[1] - s * c[0] - k * c[1], 0, 0, 1, 0];
};
/** The same in the front view; points are (Z, Y) */
export const turnZY = (d, c, to = c) => {
  const a = (d * Math.PI) / 180;
  const [k, s] = [Math.cos(a), Math.sin(a)];
  return [1, 0, 0, 0, 0, k, s, to[1] - s * c[0] - k * c[1], 0, -s, k, to[0] - k * c[0] + s * c[1]];
};
export const mul = (A, B) => {
  const o = new Array(12);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      let x = j === 3 ? A[i * 4 + 3] : 0;
      for (let k = 0; k < 3; k++) x += A[i * 4 + k] * B[k * 4 + j];
      o[i * 4 + j] = x;
    }
  return o;
};
/** az 0: side view, 90: from the front; el: degrees above the horizon */
export function camera(az, el) {
  const [a, e] = [(az * Math.PI) / 180, (el * Math.PI) / 180];
  const d = [-Math.sin(a), 0, Math.cos(a)];
  return [
    [Math.cos(a), 0, Math.sin(a)],
    [d[0] * Math.sin(e), Math.cos(e), d[2] * Math.sin(e)],
    [d[0] * Math.cos(e), -Math.sin(e), d[2] * Math.cos(e)],
  ];
}
export const look = (cam, p) => cam.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);
export const unpack = (s, Type) => {
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new Type(u.buffer);
};

/* ── Robot parts ────────────────────────────────────────────────────────── */
const PLANES = [(u, v, w) => [u, v, w], (u, v, w) => [w, v, u], (u, v, w) => [u, w, v]];
const HARD = Math.cos((32 * Math.PI) / 180);
/**
 * Recipes to triangles. A part is a flat outline pushed from one plane to
 * another with a small bevel, a profile turned about an axis, a screw, or a
 * short mesh. Bevels carry smooth normals, so one step looks round.
 */
export function solids(kit) {
  const q = unpack(kit.q, Int16Array);
  const pts = unpack(kit.p, Int16Array);
  const caps = unpack(kit.t, Uint16Array);
  const [P, N, A, I] = [[], [], [], []];
  let [at, pi, ti] = [0, 0, 0];
  let [mat, grp, move] = [0, 0, null];
  const put = (p, n) => {
    let [x, y] = [p, n];
    if (move) {
      x = [0, 1, 2].map((i) => move[i * 4] * p[0] + move[i * 4 + 1] * p[1] + move[i * 4 + 2] * p[2] + move[i * 4 + 3]);
      y = [0, 1, 2].map((i) => move[i * 4] * n[0] + move[i * 4 + 1] * n[1] + move[i * 4 + 2] * n[2]);
    }
    P.push(x[0], x[1], x[2]);
    N.push(y[0], y[1], y[2]);
    A.push(mat, grp);
    return P.length / 3 - 1;
  };
  const read = (n, dim) => {
    const o = [];
    const c = [0, 0, 0];
    for (let i = 0; i < n; i++) o.push(Array.from({ length: dim }, (_, k) => (c[k] += pts[pi++]) / 16));
    return o;
  };
  const turnShape = (rows, axis, o, steps, flip) => {
    // rows: [radius, height, normal out, normal up]
    const to = [(a, b, h) => [h, a, b], (a, b, h) => [b, h, a], (a, b, h) => [a, b, h]][axis];
    const base = P.length / 3;
    rows.forEach(([r, h, nr, nh]) => {
      for (let k = 0; k < steps; k++) {
        const t = (k / steps) * 2 * Math.PI;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        const p = to(r * c, r * s, h);
        put([p[0] + o[0], p[1] + o[1], p[2] + o[2]], to(nr * c, nr * s, nh));
      }
    });
    for (let j = 0; j < rows.length - 1; j++)
      for (let k = 0; k < steps; k++) {
        const [a, b] = [base + j * steps + k, base + j * steps + ((k + 1) % steps)];
        const [c, d] = [a + steps, b + steps];
        const t = [];
        if (rows[j][0] > 1e-3) t.push([a, b, d]);
        if (rows[j + 1][0] > 1e-3) t.push([a, d, c]);
        t.forEach((x) => (flip ? I.push(x[0], x[2], x[1]) : I.push(...x)));
      }
  };
  while (at < q.length) {
    const kind = q[at];
    if (kind === 0) {
      const [, code, m, g, x, a16, b16, bv16, tris, rings] = q.subarray(at, at + 10);
      at += 10;
      [mat, grp, move] = [m, g, x < 0 ? null : kit.x[x]];
      const plane = code & 3;
      const map = PLANES[plane];
      const mirror = plane > 0;
      const [a, b, bv] = [a16 / 16, b16 / 16, bv16 / 16];
      // rows from plane a to plane b: how far in, how high, normal out, normal along
      const rows = [];
      if (code & 4) rows.push([bv, a, 0, -1], [0, a + bv, 1, 0]);
      else rows.push([0, a, 1, 0]);
      if (code & 8) rows.push([0, b - bv, 1, 0], [bv, b, 0, 1]);
      else rows.push([0, b, 1, 0]);
      const flat = [[], []];
      for (let r = 0; r < rings; r++) {
        const n = q[at++];
        const o = read(n, 2);
        const e = o.map((p, i) => {
          const z = o[(i + 1) % n];
          const l = Math.hypot(z[0] - p[0], z[1] - p[1]) || 1;
          return [(z[1] - p[1]) / l, (p[0] - z[0]) / l]; // outward normal of the edge that starts here
        });
        const mid = o.map((_, i) => {
          const [u, v] = [e[(i + n - 1) % n], e[i]];
          const s = [u[0] + v[0], u[1] + v[1]];
          const l = Math.hypot(s[0], s[1]) || 1;
          const w = [s[0] / l, s[1] / l];
          return { w, k: 1 / Math.max(0.35, w[0] * v[0] + w[1] * v[1]), hard: u[0] * v[0] + u[1] * v[1] < HARD };
        });
        // the outline of the flat end; edges that would turn round shrink to a point
        const c = o.map((p, i) => [p[0] - mid[i].w[0] * mid[i].k * bv, p[1] - mid[i].w[1] * mid[i].k * bv]);
        for (let round = 0, hit = true; hit && round < 6; round++) {
          hit = false;
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            if ((c[j][0] - c[i][0]) * (o[j][0] - o[i][0]) + (c[j][1] - c[i][1]) * (o[j][1] - o[i][1]) < -1e-9) {
              c[i] = c[j] = [(c[i][0] + c[j][0]) / 2, (c[i][1] + c[j][1]) / 2];
              hit = true;
            }
          }
        }
        // a sharp corner has two normals, a round one has one
        const ids = rows.map(([inn, h, no, na]) =>
          o.map((p, i) => {
            const s = inn ? c[i] : p;
            const v = (w) => put(map(s[0], s[1], h), map(w[0] * no, w[1] * no, na));
            return no && mid[i].hard ? [v(e[(i + n - 1) % n]), v(e[i])] : Array(2).fill(v(mid[i].w));
          })
        );
        for (let j = 0; j < rows.length - 1; j++)
          for (let i = 0; i < n; i++) {
            const z = (i + 1) % n;
            const k = [ids[j][i][1], ids[j][z][0], ids[j + 1][z][0], ids[j + 1][i][1]];
            if (mirror) I.push(k[0], k[2], k[1], k[0], k[3], k[2]);
            else I.push(k[0], k[1], k[2], k[0], k[2], k[3]);
          }
        c.forEach((p, i) => {
          flat[0].push(code & 4 ? p : o[i]);
          flat[1].push(code & 8 ? p : o[i]);
        });
      }
      [[a, -1], [b, 1]].forEach(([w, s], side) => {
        const base = P.length / 3;
        flat[side].forEach((p) => put(map(p[0], p[1], w), map(0, 0, s)));
        for (let i = 0; i < tris; i++) {
          const t = [caps[ti + 3 * i], caps[ti + 3 * i + 1], caps[ti + 3 * i + 2]].map((v) => v + base);
          if (s > 0 !== mirror) I.push(t[0], t[1], t[2]);
          else I.push(t[0], t[2], t[1]);
        }
      });
      ti += tris * 3;
    } else if (kind === 1) {
      const [, code, m, g, x, ox, oy, oz, n] = q.subarray(at, at + 9);
      at += 9;
      [mat, grp, move] = [m, g, x < 0 ? null : kit.x[x]];
      const rows = Array.from({ length: n }, () => {
        const r = q.subarray(at, (at += 4));
        return [r[0] / 16, r[1] / 16, r[2] / 8191, r[3] / 8191];
      });
      const big = Math.max(...rows.map((r) => r[0]));
      turnShape(rows, code & 3, [ox / 16, oy / 16, oz / 16], big > 90 ? 72 : big > 40 ? 48 : big > 18 ? 32 : 20, !!(code & 4));
    } else if (kind === 2) {
      const [, plane, m, g, x, u, v, z, d, r16, h16] = q.subarray(at, at + 11);
      at += 11;
      [mat, grp, move] = [m, g, x < 0 ? null : kit.x[x]];
      const [r, h] = [r16 / 16, h16 / 16];
      const o = PLANES[plane](u / 16, v / 16, z / 16);
      const axis = [2, 0, 1][plane];
      const k = Math.min(1.2, h * 0.3);
      const up = (rows) => rows.map(([a, b, c, e]) => [a, b * d, c, e * d]);
      const flip = d < 0;
      turnShape(up([[r, -0.5, 1, 0], [r, h - k, 1, 0], [r - k, h, 0, 1], [r * 0.56, h, 0, 1]]), axis, o, 12, flip);
      mat = kit.dark;
      turnShape(up([[r * 0.56, h, -1, 0], [r * 0.52, h * 0.45, 0, 1], [0, h * 0.45, 0, 1]]), axis, o, 6, flip);
    } else {
      const [, smooth, m, g, x, nv, nt] = q.subarray(at, at + 7);
      at += 7;
      [mat, grp, move] = [m, g, x < 0 ? null : kit.x[x]];
      const v = read(nv, 3);
      const T = Array.from({ length: nt }, () => [caps[ti++], caps[ti++], caps[ti++]]);
      const face = ([i, j, k]) => {
        const [a, b] = [j, k].map((y) => v[y].map((s, c) => s - v[i][c]));
        return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      };
      if (smooth) {
        const n = v.map(() => [0, 0, 0]);
        T.forEach((f) => {
          const w = face(f);
          f.forEach((i) => w.forEach((y, c) => (n[i][c] += y)));
        });
        const base = P.length / 3;
        v.forEach((p, i) => put(p, n[i]));
        T.forEach((f) => I.push(...f.map((i) => base + i)));
      } else T.forEach((f) => { const w = face(f); I.push(...f.map((i) => put(v[i], w))); });
    }
  }
  const n = P.length / 3;
  const nn = new Int8Array(n * 4);
  const aa = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(N[3 * i], N[3 * i + 1], N[3 * i + 2]) || 1;
    for (let c = 0; c < 3; c++) nn[4 * i + c] = Math.round((N[3 * i + c] / l) * 127);
    aa[4 * i] = A[2 * i];
    aa[4 * i + 1] = A[2 * i + 1];
  }
  return { p: new Float32Array(P), n: nn, a: aa, i: new Uint32Array(I) };
}

/* ── A3, the character ──────────────────────────────────────────────────── */
/**
 * The body with its bones, in its own size (height 1). keep: only the part that
 * hangs on these bones. fine: for close views, twice as many steps along every
 * edge, laid on the curve that the surface directions at its two ends describe.
 */
export function figure(m, { mat, keep, fine = false } = {}) {
  let n = m.count;
  const back = (s, Type, dim) => {
    const d = unpack(s, Type); // stored as differences, one channel after the other
    const o = new Float32Array(n * dim);
    for (let c = 0; c < dim; c++) for (let i = 0, x = 0; i < n; i++) o[i * dim + c] = x = ((x + d[c * n + i]) << 16) >> 16; // 16 bits, going round
    return o;
  };
  let p = back(m.v, Int16Array, 3).map((x, i) => (x / 32767) * 0.5 + (i % 3 === 2 ? 0.5 : 0));
  const oct = back(m.n, Int16Array, 2);
  let nn = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let [x, y] = [oct[2 * i] / 127, oct[2 * i + 1] / 127];
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
    const l = Math.hypot(x, y, z);
    [x, y, z].forEach((v, c) => (nn[3 * i + c] = v / l));
  }
  const split = (s) => {
    const d = unpack(s, Uint8Array);
    const o = new Uint8Array(n * 4);
    for (let c = 0; c < 4; c++) for (let i = 0; i < n; i++) o[i * 4 + c] = d[c * n + i];
    return o;
  };
  let [bi, bw] = [split(m.b), split(m.w)];
  const code = unpack(m.t, Uint16Array);
  let I = new Uint32Array(code.length);
  for (let i = 0, high = 0; i < code.length; i++) {
    I[i] = high - code[i];
    if (!code[i]) high += 1;
  }
  if (keep) {
    const on = new Set(keep.map((b) => m.bones.indexOf(b)));
    const share = (i) => [0, 1, 2, 3].reduce((s, c) => s + (on.has(bi[4 * i + c]) ? bw[4 * i + c] : 0), 0) > 90;
    const o = [];
    for (let t = 0; t < I.length; t += 3) if (share(I[t]) && share(I[t + 1]) && share(I[t + 2])) o.push(I[t], I[t + 1], I[t + 2]);
    I = new Uint32Array(o);
  }
  if (fine) {
    const mids = new Map();
    const [P, N, B, W] = [Array.from(p), Array.from(nn), Array.from(bi), Array.from(bw)];
    const mid = (a, b) => {
      const key = a < b ? a * n + b : b * n + a;
      if (mids.has(key)) return mids.get(key);
      const at = P.length / 3;
      const d = [0, 1, 2].map((c) => p[3 * b + c] - p[3 * a + c]);
      const on = (i) => d[0] * nn[3 * i] + d[1] * nn[3 * i + 1] + d[2] * nn[3 * i + 2];
      const [u, v] = [on(a) / 8, -on(b) / 8];
      const s = [0, 1, 2].map((c) => nn[3 * a + c] + nn[3 * b + c]);
      const l = Math.hypot(...s) || 1;
      for (let c = 0; c < 3; c++) {
        P.push((p[3 * a + c] + p[3 * b + c]) / 2 - u * nn[3 * a + c] - v * nn[3 * b + c]);
        N.push(s[c] / l);
      }
      const share = {};
      [a, b].forEach((i) => { for (let c = 0; c < 4; c++) share[bi[4 * i + c]] = (share[bi[4 * i + c]] || 0) + bw[4 * i + c]; });
      const top = Object.entries(share).sort((x, y) => y[1] - x[1]).slice(0, 4);
      const sum = top.reduce((x, y) => x + y[1], 0);
      for (let c = 0; c < 4; c++) {
        B.push(top[c] ? +top[c][0] : 0);
        W.push(top[c] ? Math.round((top[c][1] / sum) * 255) : 0);
      }
      mids.set(key, at);
      return at;
    };
    const o = [];
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
      const [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)];
      o.push(a, x, z, x, b, y, z, y, c, x, y, z);
    }
    [p, nn, bi, bw, I] = [new Float32Array(P), new Float32Array(N), new Uint8Array(B), new Uint8Array(W), new Uint32Array(o)];
    n = p.length / 3;
  }
  const a = new Uint8Array(n * 4);
  const d = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) {
    [a[4 * i], a[4 * i + 2]] = [mat, 255];
    for (let c = 0; c < 3; c++) d[4 * i + c] = Math.round(nn[3 * i + c] * 127);
  }
  return { p, n: d, a, i: I, bi, bw };
}

/* ── Shaders ────────────────────────────────────────────────────────────── */
const SLOTS = 64; // moves in one draw: groups of a robot, or bones
const VS = (main) => `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec3 p; layout(location=1) in vec4 n; layout(location=2) in vec4 a;   // a: material, group, 1 = body
layout(location=3) in vec4 bi; layout(location=4) in vec4 bw;
uniform sampler2D uM; uniform mat3 uR; uniform vec4 uS; uniform vec4 uFade; uniform mat4 uL; uniform float uGrow;
out vec3 vN,vV; out vec4 vL; out float vF; flat out vec4 vT; flat out float vA;
invariant gl_Position;
mat4 row(float i){ int x=int(i+.5)*4; return mat4(texelFetch(uM,ivec2(x,0),0),texelFetch(uM,ivec2(x+1,0),0),texelFetch(uM,ivec2(x+2,0),0),texelFetch(uM,ivec2(x+3,0),0)); }
void main(){
  mat4 m;
  if(a.z>.5){ m=(row(bi.x*255.)*bw.x+row(bi.y*255.)*bw.y+row(bi.z*255.)*bw.z+row(bi.w*255.)*bw.w)/dot(bw,vec4(1.)); vT=vec4(0.); }
  else { m=row(a.y*255.); vT=m[3]; }
  vec4 q=vec4(p,1.); vec3 w=vec3(dot(m[0],q),dot(m[1],q),dot(m[2],q)), k=normalize(vec3(dot(m[0].xyz,n.xyz),dot(m[1].xyz,n.xyz),dot(m[2].xyz,n.xyz)));
  vN=uR*k; vV=uR*w; vA=a.x*255.;
  vF=dot(uFade.xyz,uFade.xyz)==0.?1.:dot(w,uFade.xyz)+uFade.w;
  vL=uL*vec4(w+k*uGrow,1.);
  ${main}
}`;
const TO_SCREEN = 'gl_Position=vec4((vV.x-uS.x)*uS.z,-(vV.y-uS.y)*uS.w,-vV.z/4000.,1.);';
const SHADE_VS = VS(TO_SCREEN);
const DARK_VS = VS('gl_Position=uL*vec4(w,1.);');
const DARK_FS = `#version 300 es
precision mediump float; in float vF; void main(){ if(vF<.5) discard; }`;
const FORM_FS = `#version 300 es
precision highp float; in vec3 vN; in float vF; out vec4 o;
void main(){ if(vF<.02) discard; vec3 N=normalize(vN); o=vec4(N.xy*.5+.5,0.,1.); }`;
const QUAD_VS = `#version 300 es
void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(q*2.-1.,0.,1.); }`;
/* How open a place is: 16 looks around it on a spiral, near ones in small steps */
const NEAR_FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D t0; uniform highp sampler2D tz; uniform ivec2 uLim; uniform float uPx,uReach; out vec4 o;
float z(ivec2 q){ return (1.-2.*texelFetch(tz,q,0).r)*4000.; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy); vec4 B=texelFetch(t0,p,0); if(B.a<.5){ o=vec4(1.); return; }
  vec2 m=B.xy*2.-1.; vec3 N=vec3(m,sqrt(max(0.,1.-dot(m,m)))); float z0=z(p), sum=0.;
  float turn=float((3*p.x^p.y+p.x*p.y)&15)*.3927, R=uReach*uPx;
  for(int i=0;i<16;i++){
    float k=(float(i)+.5)/16., a=k*7.*6.2832+turn; ivec2 q=p+ivec2(vec2(cos(a),sin(a))*max(1.2,R*k*k));
    if(q.x<0||q.y<0||q.x>uLim.x||q.y>uLim.y) continue;
    if(texelFetch(t0,q,0).a<.5) continue;
    vec3 v=vec3(vec2(q-p)/uPx*vec2(1.,-1.),z(q)-z0); float d=dot(v,v), r2=uReach*uReach, f=max(0.,1.-d/r2);
    sum+=f*f*max(0.,dot(v,N)-.6)/sqrt(d+2.);
  }
  o=vec4(clamp(1.-sum*.175,0.,1.));
}`;
const SOFT_FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D t0; uniform highp sampler2D tz; uniform ivec2 uLim,uStep; uniform float uKeep; out vec4 o;
float z(ivec2 q){ return (1.-2.*texelFetch(tz,q,0).r)*4000.; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy); float z0=z(p), s=texelFetch(t0,p,0).r*1.2, w=1.2;
  for(int i=-3;i<=3;i++){ if(i==0) continue; ivec2 q=clamp(p+uStep*i,ivec2(0),uLim); float k=exp(-float(i*i)*.12)*max(0.,1.-abs(z(q)-z0)/uKeep); s+=texelFetch(t0,q,0).r*k; w+=k; }
  o=vec4(s/w);
}`;
const SHADE_FS = (taps) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec3 vN,vV; in vec4 vL; in float vF; flat in vec4 vT; flat in float vA;
uniform vec4 uMat[16]; uniform sampler2D tn; uniform sampler2DShadow ts,tw; uniform highp sampler2D td; uniform vec2 uCell; uniform float uDeep; uniform ivec2 uLim;
out vec4 o;
const vec3 FILL=vec3(.9343,-.1401,.3270); uniform vec3 KEY;
/* The lamp is large: right behind an edge its shadow is narrow, far away it is
   wide and faint. A small picture from the lamp gives the wide ones. */
vec4 curve(float t){ float i=1.-t; return vec4(i*i*i,4.-6.*t*t+3.*t*t*t,4.-6.*i*i+3.*i*i*i,t*t*t)/6.; }
float light(){
  vec3 q=vL.xyz*.5+.5; if(q.x<.02||q.y<.02||q.x>.98||q.y>.98||q.z>1.) return 1.;
  // how far away the things are that stand in the light: a smooth mean over 4 x 4 cells
  vec2 u=q.xy/uCell.y-.5, f=fract(u); ivec2 b=ivec2(floor(u)); float far=0., n=0.;
  vec4 wx=curve(f.x), wy=curve(f.y);
  for(int y=0;y<4;y++) for(int x=0;x<4;x++){ float g=wx[x]*wy[y], d=q.z-texelFetch(td,b+ivec2(x-1,y-1),0).r; g*=smoothstep(.001,.006,d); far+=g*d; n+=g; }
  const int T=${taps}; float s=0., w=0., k=clamp((far/max(n,.001)*uDeep-40.)/190.,0.,1.);
  if(k<1.) for(int y=0;y<T;y++) for(int x=0;x<T;x++) s+=texture(ts,vec3(q.xy+(vec2(x,y)-float(T-1)*.5)*1.7*uCell.x,q.z-.0012));
  if(k>0.) for(int y=0;y<T;y++) for(int x=0;x<T;x++) w+=texture(tw,vec3(q.xy+(vec2(x,y)-float(T-1)*.5)*1.9*uCell.y,q.z-.004));
  return mix(s,w,k)/float(T*T);
}
void main(){
  vec4 m=uMat[int(vA+.5)]; vec3 base=mix(m.rgb,vT.rgb,vA<1.5?vT.a:0.), N=normalize(vN);
  float near=texelFetch(tn,clamp(ivec2(gl_FragCoord.xy),ivec2(0),uLim),0).r;
  float k=max(0.,dot(N,KEY)), s=k>0.?light():0.; s*=mix(.72,1.,near);
  vec3 H=normalize(KEY+vec3(0.,0.,1.)); float r=m.a*m.a, h=dot(N,H), d=h*h*(r*r-1.)+1., shine=k*s*r*r/(d*d)*.011;
  // light that comes back from the neighbours keeps their colour
  vec3 A=2.0404*base-.3324, B=-4.7951*base+.6417, C=2.7552*base+.6903, amb=max(vec3(near),((near*A+B)*near+C)*near);
  float sky=.92+.10*(-N.y);
  vec3 c=base*(.425*sky*amb*vec3(.97,.99,1.)+1.12*k*s*vec3(1.,.985,.95)+.07*max(0.,dot(N,FILL))*near)+shine+.012*near;
  c=min(c,vec3(1.)); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  float a=smoothstep(0.,1.,vF); if(a<=0.) discard; o=vec4(c*a,a);
}`;
/* Things that are only a color of light: marks on the table */
const FLAT_FS = `#version 300 es
precision mediump float; in vec3 vN; flat in vec4 vT; out vec4 o; void main(){ o=vec4(vT.rgb*(.86-.14*normalize(vN).y),1.)*vT.a; }`;
const FLOOR_VS = `#version 300 es
precision highp float; layout(location=0) in vec3 p; layout(location=1) in vec2 u; uniform mat3 uR; uniform vec4 uS; out vec2 vU;
void main(){ vec3 v=uR*p; vU=u; gl_Position=vec4((v.x-uS.x)*uS.z,-(v.y-uS.y)*uS.w,.999,1.); }`;
const FLOOR_FS = `#version 300 es
precision mediump float; in vec2 vU; uniform sampler2D t0; uniform float uMix; out vec4 o; void main(){ float a=texture(t0,vU).a*uMix; o=vec4(vec3(.10,.13,.12)*a,a); }`;

/* ── The renderer ───────────────────────────────────────────────────────── */
const NONE = [0, 0, 0, 0];
const [LAMP, WIDE_LAMP] = [448, 72]; // the shadow is soft, so its pictures can be small
const LIGHT = [-0.46, -0.68, 0.571]; // where the light comes from: right, down, toward the viewer
/** materials: [hex colour, roughness] */
export function studio({ materials }) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const small = window.matchMedia('(pointer: coarse)').matches;
  const program = (vs, fs) => {
    const q = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(q, s);
    });
    gl.linkProgram(q);
    if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(q) || [vs, fs].map((s, i) => { const k = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(k, s); gl.compileShader(k); return gl.getShaderInfoLog(k); }).join('\n') || 'shader');
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(q, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(q, name);
    }
    return { q, u };
  };
  const linear = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const mats = new Float32Array(64);
  materials.forEach(([c, r], i) => mats.set([...(typeof c === 'string' ? linear(c) : c), r], i * 4));
  let P, T, F, plain, floorAt, W, H;
  const texture = (filter) => {
    const x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, filter));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
    return x;
  };
  function setup() {
    P = { shade: program(SHADE_VS, SHADE_FS(small ? 4 : 5)), dark: program(DARK_VS, DARK_FS), form: program(SHADE_VS, FORM_FS), near: program(QUAD_VS, NEAR_FS), soft: program(QUAD_VS, SOFT_FS), floor: program(FLOOR_VS, FLOOR_FS), flat: program(SHADE_VS, FLAT_FS) };
    T = { form: texture(gl.NEAREST), depth: texture(gl.NEAREST), near: texture(gl.NEAREST), half: texture(gl.NEAREST), moves: texture(gl.NEAREST), lamp: texture(gl.LINEAR), wide: texture(gl.LINEAR) };
    F = { form: gl.createFramebuffer(), near: gl.createFramebuffer(), half: gl.createFramebuffer(), lamp: gl.createFramebuffer(), wide: gl.createFramebuffer() };
    gl.bindTexture(gl.TEXTURE_2D, T.moves);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SLOTS * 4, 1, 0, gl.RGBA, gl.FLOAT, null);
    [['lamp', LAMP], ['wide', WIDE_LAMP]].forEach(([n, size]) => {
      gl.bindTexture(gl.TEXTURE_2D, T[n]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, size, size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, F[n]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, T[n], 0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
    });
    plain = gl.createSampler(); // the same picture, read as a distance
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.samplerParameteri(plain, f, gl.NEAREST));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.samplerParameteri(plain, f, gl.CLAMP_TO_EDGE));
    gl.samplerParameteri(plain, gl.TEXTURE_COMPARE_MODE, gl.NONE);
    floorAt = null;
    [W, H] = [0, 0];
  }
  setup();
  function room(w, h) {
    if (w <= W && h <= H) return;
    W = canvas.width = Math.max(W, w);
    H = canvas.height = Math.max(H, h);
    const size = (x, inner, format, type) => {
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texImage2D(gl.TEXTURE_2D, 0, inner, W, H, 0, format, type, null);
    };
    size(T.form, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    size(T.depth, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    size(T.near, gl.R8, gl.RED, gl.UNSIGNED_BYTE);
    size(T.half, gl.R8, gl.RED, gl.UNSIGNED_BYTE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.form);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.form, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, T.depth, 0);
    ['near', 'half'].forEach((n) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, F[n]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T[n], 0);
    });
  }
  const all = [];
  function upload(m) {
    const { g } = m;
    m.vao = gl.createVertexArray();
    gl.bindVertexArray(m.vao);
    [[g.p, 3, gl.FLOAT, false], [g.n, 4, gl.BYTE, true], [g.a, 4, gl.UNSIGNED_BYTE, true], [g.bi, 4, gl.UNSIGNED_BYTE, true], [g.bw, 4, gl.UNSIGNED_BYTE, true]].forEach(([d, n, type, unit], i) => {
      if (!d) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, type, unit, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return m;
  }
  const mesh = (g) => {
    const m = { g, n: g.i.length };
    all.push(m);
    return upload(m);
  };
  // phones may drop the graphics context while the tab is away: build it again
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    setup();
    all.forEach(upload);
    lost = false;
  });
  const bind = (unit, x) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, x);
  };
  function floor(f, view, S) {
    if (!f.image.complete || !f.image.naturalWidth) return;
    if (!floorAt) {
      floorAt = { vao: gl.createVertexArray(), b: gl.createBuffer(), x: texture(gl.LINEAR), image: null };
      gl.bindVertexArray(floorAt.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, floorAt.b);
      [0, 1].forEach((i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, i ? 2 : 3, gl.FLOAT, false, 20, i ? 12 : 0);
      });
    }
    bind(0, floorAt.x);
    if (floorAt.image !== f.image) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f.image);
      floorAt.image = f.image;
    }
    gl.useProgram(P.floor.q);
    gl.uniformMatrix3fv(P.floor.u.uR, true, new Float32Array(view.cam.flat()));
    gl.uniform4f(P.floor.u.uS, ...S);
    gl.uniform1i(P.floor.u.t0, 0);
    gl.uniform1f(P.floor.u.uMix, f.mix ?? 1);
    const [x0, z0, x1, z1] = f.box;
    gl.bindVertexArray(floorAt.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, floorAt.b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, f.y, z0, 0, 0, x1, f.y, z0, 1, 0, x0, f.y, z1, 0, 1, x1, f.y, z1, 1, 1]), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /**
   * items: { mesh, groups, tints, bones, fade, flat }
   * view: { cam, at, scale, w, h, reach, near, key, floor } in drawing units; px: canvas pixels per unit of the picture
   */
  function draw(ctx, items, view, px) {
    if (lost || gl.isContextLost()) return; // keep the last picture
    const [w, h] = [Math.round(view.w * px), Math.round(view.h * px)];
    room(w, h);
    const c = look(view.cam, view.at);
    const S = [c[0], c[1], (2 * view.scale) / view.w, (2 * view.scale) / view.h];
    // the lamp sees a square round the middle of the picture
    const R = (view.reach || 0.56 * Math.hypot(view.w, view.h)) / view.scale;
    const K = view.key || LIGHT;
    const back = (v) => [0, 1, 2].map((i) => view.cam[0][i] * v[0] + view.cam[1][i] * v[1] + view.cam[2][i] * v[2]);
    const l = back(K);
    const side = [l[2], 0, -l[0]].map((v, _, a) => v / Math.hypot(...a));
    const up = [l[1] * side[2] - l[2] * side[1], l[2] * side[0] - l[0] * side[2], l[0] * side[1] - l[1] * side[0]];
    const o = view.at;
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const lampM = new Float32Array([side, up, l].flatMap((a, i) => { const k = i < 2 ? 1 / R : -1 / (3 * R); return [a[0] * k, a[1] * k, a[2] * k, -dot(a, o) * k]; }).concat([0, 0, 0, 1]));
    items.forEach((it) => {
      const m = (it.mesh.moves ||= new Float32Array(SLOTS * 16));
      const rows = it.bones || it.groups || [];
      for (let i = 0; i < SLOTS; i++) {
        m.set(rows[i] || UNIT, i * 16);
        m.set((!it.bones && it.tints && it.tints[i]) || NONE, i * 16 + 12);
      }
    });
    const things = items.filter((it) => !it.flat);
    const pass = (prog, set, list = things) => {
      gl.useProgram(prog.q);
      gl.uniformMatrix3fv(prog.u.uR, true, new Float32Array(view.cam.flat()));
      gl.uniform4f(prog.u.uS, ...S);
      gl.uniformMatrix4fv(prog.u.uL, true, lampM);
      gl.uniform1i(prog.u.uM, 0);
      set?.(prog.u);
      list.forEach((it) => {
        bind(0, T.moves);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SLOTS * 4, 1, gl.RGBA, gl.FLOAT, it.mesh.moves);
        gl.uniform4fv(prog.u.uFade, it.fade || [0, 0, 0, 0]);
        gl.bindVertexArray(it.mesh.vao);
        gl.drawElements(gl.TRIANGLES, it.mesh.n, gl.UNSIGNED_INT, 0);
      });
    };
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    // 1. what the lamp sees
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    [['lamp', LAMP], ['wide', WIDE_LAMP]].forEach(([n, size]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, F[n]);
      gl.viewport(0, 0, size, size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      pass(P.dark);
    });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CW); // the axes of the drawings are mirrored
    // 2. directions and depth, then how open every place is
    gl.viewport(0, 0, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.form);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    pass(P.form);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    const upx = view.scale * px;
    const reach = view.near || 70;
    gl.bindFramebuffer(gl.FRAMEBUFFER, F.near);
    gl.useProgram(P.near.q);
    bind(0, T.form);
    bind(1, T.depth);
    gl.uniform1i(P.near.u.t0, 0);
    gl.uniform1i(P.near.u.tz, 1);
    gl.uniform2i(P.near.u.uLim, w - 1, h - 1);
    gl.uniform1f(P.near.u.uPx, upx);
    gl.uniform1f(P.near.u.uReach, reach);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(P.soft.q);
    gl.uniform1i(P.soft.u.t0, 0);
    gl.uniform1i(P.soft.u.tz, 1);
    gl.uniform2i(P.soft.u.uLim, w - 1, h - 1);
    gl.uniform1f(P.soft.u.uKeep, reach * 0.35);
    [['half', T.near, [1, 0]], ['near', T.half, [0, 1]]].forEach(([to, from, d]) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, F[to]);
      bind(0, from);
      gl.uniform2i(P.soft.u.uStep, ...d);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    // 3. the picture
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (view.floor) floor(view.floor, view, S);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    bind(1, T.near);
    bind(2, T.lamp);
    bind(3, T.wide);
    bind(4, T.wide);
    gl.bindSampler(4, plain);
    const paints = (u) => {
      gl.uniform4fv(u.uMat, mats);
      gl.uniform3fv(u.KEY, K);
      gl.uniform1i(u.tn, 1);
      gl.uniform1i(u.ts, 2);
      gl.uniform1i(u.tw, 3);
      gl.uniform1i(u.td, 4);
      gl.uniform2f(u.uCell, 1 / LAMP, 1 / WIDE_LAMP);
      gl.uniform1f(u.uDeep, 6 * R);
      gl.uniform1f(u.uGrow, (2 * R * 1.6) / LAMP);
      gl.uniform2i(u.uLim, w - 1, h - 1);
    };
    things.forEach((it) => {
      // where a body fades out only its outside may show: depth first, then color
      const thin = it.fade && it.bones;
      if (thin) {
        gl.colorMask(false, false, false, false);
        pass(P.form, null, [it]);
        gl.colorMask(true, true, true, true);
        gl.depthFunc(gl.LEQUAL);
      }
      pass(P.shade, paints, [it]);
      if (thin) gl.depthFunc(gl.LESS);
    });
    gl.bindSampler(4, null);
    const marks = items.filter((it) => it.flat);
    if (marks.length) pass(P.flat, null, marks);
    gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE0);
    if (gl.isContextLost()) return;
    const out = ctx.canvas;
    if (out.width !== w || out.height !== h) {
      out.width = w;
      out.height = h;
    } else ctx.clearRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, H - h, w, h, 0, 0, w, h);
  }
  return { mesh, draw };
}
