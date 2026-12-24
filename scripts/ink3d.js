/**
 * A small WebGL2 renderer for line drawings of solid models: flat fill, one
 * shade, and an ink line where a part ends or a surface turns.
 * One hidden canvas draws every figure and copies the picture out, so the page
 * never holds more than one graphics context.
 *
 * Axes of a model: X right, Y down, Z toward the viewer of a side view.
 */

/* ── Shaders ───────────────────────────────────────────────────────────── */
const SOLID_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 a;                 // material, group, part, 1 = skin or cloth
layout(location=3) in vec4 bi; layout(location=4) in vec4 bw;
uniform mat3 uR; uniform vec4 uS; uniform vec4 uG[72]; uniform vec4 uB[54];
uniform bool uSkin; uniform vec4 uFade; uniform float uId;
out vec3 vN; flat out vec4 vA; out float vF,vO;
vec3 mul(vec4 r0, vec4 r1, vec4 r2, vec4 q){ return vec3(dot(r0,q),dot(r1,q),dot(r2,q)); }
void main(){
  vec4 q=vec4(p,1.), m=vec4(n,0.);
  if(uSkin){
    vec4 r0=vec4(0.),r1=vec4(0.),r2=vec4(0.);
    for(int i=0;i<4;i++){ int b=int(bi[i]+.5)*3; r0+=uB[b]*bw[i]; r1+=uB[b+1]*bw[i]; r2+=uB[b+2]*bw[i]; }
    q=vec4(mul(r0,r1,r2,q),1.); m=vec4(mul(r0,r1,r2,m),0.);
  }
  int g=int(a.y+.5)*3;
  vec3 w=mul(uG[g],uG[g+1],uG[g+2],q), v=uR*w;
  vN=uR*mul(uG[g],uG[g+1],uG[g+2],m);
  vO=length(n); vA=vec4(a.x,a.y,a.z+uId,a.w);
  vF=dot(uFade.xyz,uFade.xyz)==0.?1.:clamp(dot(w,uFade.xyz)+uFade.w,0.,1.);
  gl_Position=vec4((v.x-uS.x)*uS.z,-(v.y-uS.y)*uS.w,-v.z/4000.,1.);
}`;
const SOLID_FS = `#version 300 es
precision highp float;
in vec3 vN; flat in vec4 vA; in float vF,vO;
uniform vec3 uMat[36]; uniform vec4 uTint[24]; uniform vec3 uL;
layout(location=0) out vec4 c0; layout(location=1) out vec4 c1; layout(location=2) out vec4 c2;
/* a square window of light, mirrored in glossy plastic */
float window(vec3 r, vec3 l, vec2 h){
  vec3 u=normalize(cross(vec3(0.,1.,0.),l)), v=cross(l,u); float d=dot(r,l); if(d<.1) return 0.;
  vec2 q=smoothstep(vec2(-.03),vec2(.03),h-abs(vec2(dot(r,u),dot(r,v))/d)); return q.x*q.y;
}
void main(){
  vec3 N=normalize(vN); int m=int(vA.x+.5)*3; float l=dot(N,uL), lit=smoothstep(.2,.26,l);
  vec3 c=mix(mix(uMat[m+2],uMat[m+1],smoothstep(-.42,-.36,l)),uMat[m],lit);
  if(vA.w>.5){                                 // a person: soft studio light, darker where the form turns away
    vec3 U=vec3(N.x,-N.y,N.z), K=normalize(vec3(-.5,.62,.6)); float o=clamp(vO,0.,1.);
    float d=clamp((dot(U,K)+.42)/1.42,0.,1.), x=(.26+.1*U.y)*o+.58*d*(.35+.65*o)+.1*max(dot(U,normalize(vec3(.75,.1,.45))),0.)*o;
    x+=.09*pow(max(dot(U,normalize(K+vec3(0.,0.,1.))),0.),28.)*o; x*=1.-.42*pow(1.-clamp(U.z,0.,1.),3.2); x=clamp(x*1.08,0.,1.);
    c=mix(uMat[m+2]*.62,uMat[m+2],smoothstep(0.,.5,x)); c=mix(c,uMat[m+1],smoothstep(.42,.72,x)); c=mix(c,uMat[m],smoothstep(.66,.98,x));
    if(vA.x>7.5&&vA.x<8.5){                    // the round toy is glossy
      vec3 r=vec3(2.*U.z*U.xy,2.*U.z*U.z-1.);
      c+=(1.-c)*(.72*window(r,normalize(vec3(-.62,.6,.62)),vec2(.26,.34))+.3*window(r,normalize(vec3(.9,.16,.42)),vec2(.17,.34)))*o;
    }
  }
  vec4 t=uTint[int(vA.y+.5)]; c=mix(c,t.rgb*mix(.74,1.,lit),t.a);
  c0=vec4(c,vF);
  c1=vec4(N.xy*.5+.5,mod(vA.z,256.)/255.,floor(vA.z/256.)/255.);
  c2=vec4(vA.x/255.,vA.w/255.,0.,1.);
}`;
const QUAD_VS = `#version 300 es
void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(q*2.-1.,0.,1.); }`;
const INK_FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D t0,t1,t2; uniform highp sampler2D tz;
uniform vec2 uW; uniform ivec2 uLim; uniform vec3 uLine[12]; uniform float uGap,uPx,uMix;
out vec4 o;
const vec2 D[12]=vec2[](vec2(1,0),vec2(.866,.5),vec2(.5,.866),vec2(0,1),vec2(-.5,.866),vec2(-.866,.5),vec2(-1,0),vec2(-.866,-.5),vec2(-.5,-.866),vec2(0,-1),vec2(.5,-.866),vec2(.866,-.5));
float depth(ivec2 q){ return texelFetch(tz,q,0).r*8000.; }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  vec4 A=texelFetch(t0,p,0), B=texelFetch(t1,p,0), C=texelFetch(t2,p,0);
  float z=depth(p); bool s=C.a>.5, soft=C.g>.5;
  vec2 nn=B.xy*2.-1.; vec3 N=vec3(nn,sqrt(max(0.,1.-dot(nn,nn))));
  float e=0., fade=A.a; vec3 ink=vec3(0.);
  // outline: this pixel lies just behind something nearer
  for(int i=0;i<12;i++){
    ivec2 q=clamp(p+ivec2(round(D[i]*uW.x)),ivec2(0),uLim);
    vec4 c=texelFetch(t2,q,0); if(c.a<.5) continue;
    if(!s){ e=1.; ink=uLine[int(c.r*255.+.5)]; fade=texelFetch(t0,q,0).a; break; }
    vec4 b=texelFetch(t1,q,0); bool same=b.zw==B.zw;
    if(same&&!soft) continue;
    vec2 m=b.xy*2.-1.; float slope=dot(vec2(q-p),vec2(m.x,-m.y)/sqrt(max(.004,1.-dot(m,m))))/uPx;
    if(z-depth(q)>uGap*(same?3.2:1.)+abs(slope)){ e=1.; ink=uLine[int(c.r*255.+.5)]; break; }
  }
  // detail: a border between parts, or a crease
  if(e==0.&&s) for(int i=0;i<12;i++){
    ivec2 q=clamp(p+ivec2(round(D[i]*uW.y)),ivec2(0),uLim);
    vec4 c=texelFetch(t2,q,0); if(c.a<.5) continue;
    vec4 b=texelFetch(t1,q,0); bool same=b.zw==B.zw;
    vec2 m=b.xy*2.-1.; vec3 M=vec3(m,sqrt(max(0.,1.-dot(m,m))));
    if((!same&&!(soft&&c.g>.5))||(same&&!soft&&dot(N,M)<.82)){ e=.88; ink=uLine[int(C.r*255.+.5)]; break; }
  }
  if(!s&&e==0.){ o=vec4(0.); return; }
  vec3 col=s?mix(A.rgb,ink,e):ink;
  o=vec4(col*fade,fade)*uMix;
}`;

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

/* ── Models ─────────────────────────────────────────────────────────────── */
export const unpack = (s, Type) => {
  const b = atob(s);
  const u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new Type(u.buffer);
};
const PLANES = [(u, v, w) => [u, v, w], (u, v, w) => [w, v, u], (u, v, w) => [u, w, v]];

/** Extrusions (outline, holes, two planes) to triangles */
export function solids(kit) {
  const h = unpack(kit.h, Int16Array);
  const r = unpack(kit.r, Int16Array);
  const t = unpack(kit.t, kit.w ? Uint16Array : Uint8Array);
  const [P, N, A, I] = [[], [], [], []];
  let [hi, ri, ti] = [0, 0, 0];
  const put = (p, n, at) => {
    P.push(p[0], p[1], p[2]);
    N.push(n[0], n[1], n[2]);
    A.push(at[0], at[1], at[2], 0);
    return P.length / 3 - 1;
  };
  for (let c = 0; c < kit.n; c++) {
    const [plane, mat, grp, id, a2, b2, rings] = h.subarray(hi, hi + 7);
    hi += 7;
    const map = PLANES[plane];
    const [a, b] = [a2 / 2, b2 / 2];
    const at = [mat, grp, id];
    const flat = [];
    for (let q = 0; q < rings; q++) {
      const n = h[hi++];
      const pt = (i) => { const j = ri + 2 * ((i + n) % n); return [r[j] / 4, r[j + 1] / 4]; };
      const out = (i) => { const [u, v] = [pt(i), pt(i + 1)]; const [dx, dy] = [v[0] - u[0], v[1] - u[1]]; const l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
      for (let i = 0; i < n; i++) {
        flat.push(pt(i));
        const m = out(i);
        // round corners share a normal, sharp ones keep their own
        const ends = [out(i - 1), out(i + 1)].map((k) => {
          if (k[0] * m[0] + k[1] * m[1] < 0.8) return m;
          const s = [k[0] + m[0], k[1] + m[1]];
          const l = Math.hypot(s[0], s[1]);
          return [s[0] / l, s[1] / l];
        });
        const [u, v] = [pt(i), pt(i + 1)];
        const k = [
          put(map(u[0], u[1], a), map(ends[0][0], ends[0][1], 0), at),
          put(map(v[0], v[1], a), map(ends[1][0], ends[1][1], 0), at),
          put(map(v[0], v[1], b), map(ends[1][0], ends[1][1], 0), at),
          put(map(u[0], u[1], b), map(ends[0][0], ends[0][1], 0), at),
        ];
        I.push(k[0], k[1], k[2], k[0], k[2], k[3]);
      }
      ri += 2 * n;
    }
    const tris = h[hi++] * 3;
    [[a, -1], [b, 1]].forEach(([w, s]) => {
      const base = P.length / 3;
      flat.forEach((f) => put(map(f[0], f[1], w), map(0, 0, s), at));
      for (let i = 0; i < tris; i++) I.push(base + t[ti + i]);
    });
    ti += tris;
  }
  return { p: new Float32Array(P), n: new Float32Array(N), a: new Float32Array(A), i: new Uint32Array(I) };
}

/** A body mesh with bones. smooth: one round of Loop subdivision */
export function skin(m, { mat, id, bones, smooth = false }) {
  const v = Float32Array.from(unpack(m.v, Int16Array), (x) => x / 16);
  let T = Array.from(unpack(m.t, Uint16Array));
  const bi = unpack(m.bi, Uint8Array);
  const bw = unpack(m.bw, Uint8Array);
  let n = v.length / 3;
  const ao = m.ao ? unpack(m.ao, Uint8Array) : null;
  const K = 4 + bones; // position, bones, how open the place is
  let D = new Float32Array(n * K);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 3; c++) D[i * K + c] = v[3 * i + c];
    for (let c = 0; c < 4; c++) D[i * K + 3 + bi[4 * i + c]] += bw[4 * i + c] / 255;
    D[i * K + K - 1] = ao ? ao[i] / 255 : 1;
  }
  if (smooth) {
    const E = new Map();
    const near = Array.from({ length: n }, () => new Set());
    const key = (a, b) => (a < b ? a * n + b : b * n + a);
    for (let t = 0; t < T.length; t += 3)
      for (let c = 0; c < 3; c++) {
        const [a, b, o] = [T[t + c], T[t + ((c + 1) % 3)], T[t + ((c + 2) % 3)]];
        near[a].add(b);
        near[b].add(a);
        const e = E.get(key(a, b));
        if (e) e.o.push(o);
        else E.set(key(a, b), { a, b, o: [o], i: 0 });
      }
    const rim = Array.from({ length: n }, () => []);
    let q = n;
    E.forEach((e) => {
      e.i = q++;
      if (e.o.length === 1) {
        rim[e.a].push(e.b);
        rim[e.b].push(e.a);
      }
    });
    const F = new Float32Array(q * K);
    for (let i = 0; i < n; i++) {
      const r = rim[i];
      const k = near[i].size;
      const u = k === 3 ? 3 / 16 : 3 / (8 * k);
      for (let c = 0; c < K; c++) {
        if (r.length === 2) F[i * K + c] = 0.75 * D[i * K + c] + 0.125 * (D[r[0] * K + c] + D[r[1] * K + c]);
        else {
          let x = 0;
          near[i].forEach((j) => (x += D[j * K + c]));
          F[i * K + c] = (1 - k * u) * D[i * K + c] + u * x;
        }
      }
    }
    E.forEach((e) => {
      for (let c = 0; c < K; c++) {
        const mid = D[e.a * K + c] + D[e.b * K + c];
        F[e.i * K + c] = e.o.length === 2 ? 0.375 * mid + 0.125 * (D[e.o[0] * K + c] + D[e.o[1] * K + c]) : 0.5 * mid;
      }
    });
    const T2 = [];
    for (let t = 0; t < T.length; t += 3) {
      const [a, b, c] = [T[t], T[t + 1], T[t + 2]];
      const [x, y, z] = [E.get(key(a, b)).i, E.get(key(b, c)).i, E.get(key(c, a)).i];
      T2.push(a, x, z, x, b, y, z, y, c, x, y, z);
    }
    [D, T, n] = [F, T2, q];
  }
  const p = new Float32Array(n * 3);
  const a = new Float32Array(n * 4);
  const B = new Float32Array(n * 4);
  const W = new Float32Array(n * 4);
  let N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p.set(D.subarray(i * K, i * K + 3), i * 3);
    a.set([mat, 0, id, 1], i * 4);
    const w = Array.from(D.subarray(i * K + 3, i * K + K - 1), (x, j) => [x, j]).sort((x, y) => y[0] - x[0]).slice(0, 4);
    const s = w.reduce((x, y) => x + y[0], 0) || 1;
    w.forEach(([x, j], c) => {
      B[i * 4 + c] = j;
      W[i * 4 + c] = x / s;
    });
  }
  if (m.n && !smooth) N = Float32Array.from(unpack(m.n, Int8Array), (x) => x / 127);
  else {
    for (let t = 0; t < T.length; t += 3) {
      const [i, j, k] = [T[t] * 3, T[t + 1] * 3, T[t + 2] * 3];
      const u = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
      const w = [p[k] - p[i], p[k + 1] - p[i + 1], p[k + 2] - p[i + 2]];
      const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      [i, j, k].forEach((g) => {
        N[g] += c[0];
        N[g + 1] += c[1];
        N[g + 2] += c[2];
      });
    }
  }
  // the length of a normal carries how open the place is
  for (let i = 0; i < n; i++) {
    const s = Math.max(0.02, D[i * K + K - 1]) / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1);
    for (let c = 0; c < 3; c++) N[i * 3 + c] *= s;
  }
  return { p, n: N, a, i: new Uint32Array(T), bi: B, bw: W };
}

/* ── The renderer ───────────────────────────────────────────────────────── */
export function studio({ materials, lines }) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = (vs, fs) => {
    const q = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(q, s);
    });
    gl.linkProgram(q);
    if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(q) || 'shader');
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(q, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(q, name);
    }
    return { q, u };
  };
  let [solid, ink, tex, fbo, W, H] = [];
  function setup() {
    solid = program(SOLID_VS, SOLID_FS);
    ink = program(QUAD_VS, INK_FS);
    tex = [0, 1, 2, 3].map(() => gl.createTexture());
    fbo = gl.createFramebuffer();
    [W, H] = [0, 0];
  }
  setup();
  function room(w, h) {
    if (w <= W && h <= H) return;
    W = canvas.width = Math.max(W, w);
    H = canvas.height = Math.max(H, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    tex.forEach((x, i) => {
      gl.bindTexture(gl.TEXTURE_2D, x);
      if (i < 3) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, W, H, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((f) => gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE));
      gl.framebufferTexture2D(gl.FRAMEBUFFER, i < 3 ? gl.COLOR_ATTACHMENT0 + i : gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, x, 0);
    });
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mats = new Float32Array(materials.flatMap((m) => m.flatMap(rgb)));
  const inks = new Float32Array(lines.flatMap(rgb));
  const L = [-0.42, -0.74, 0.53].map((x, _, a) => x / Math.hypot(...a));

  const all = [];
  function upload(m) {
    const { g } = m;
    m.vao = gl.createVertexArray();
    gl.bindVertexArray(m.vao);
    [g.p, g.n, g.a, g.bi, g.bw].forEach((d, i) => {
      if (!d) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i < 2 ? 3 : 4, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.i, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return m;
  }
  const mesh = (g) => {
    const m = { g, n: g.i.length, skin: !!g.bi };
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

  /**
   * layers: [{ items, mix }], drawn over each other; mix < 1 lets the one below show through.
   * item: { mesh, groups, tints, bones, fade, id }
   * view: { cam, at, scale, w, h } in drawing units; px: canvas pixels per unit
   */
  function draw(ctx, layers, view, px, weights) {
    if (lost || gl.isContextLost()) return; // keep the last picture
    const [w, h] = [Math.round(view.w * px), Math.round(view.h * px)];
    room(w, h);
    gl.viewport(0, 0, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const c = look(view.cam, view.at);
    layers.forEach(({ items, mix = 1 }) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(solid.q);
      gl.uniformMatrix3fv(solid.u.uR, true, new Float32Array(view.cam.flat()));
      gl.uniform4f(solid.u.uS, c[0], c[1], (2 * view.scale) / view.w, (2 * view.scale) / view.h);
      gl.uniform3fv(solid.u.uMat, mats);
      gl.uniform3fv(solid.u.uL, L);
      items.forEach((it) => {
        const g = new Float32Array(288);
        const t = new Float32Array(96);
        for (let i = 0; i < 24; i++) {
          g.set((it.groups && it.groups[i]) || UNIT, i * 12);
          if (it.tints && it.tints[i]) t.set(it.tints[i], i * 4);
        }
        gl.uniform4fv(solid.u.uG, g);
        gl.uniform4fv(solid.u.uTint, t);
        gl.uniform1i(solid.u.uSkin, it.mesh.skin ? 1 : 0);
        if (it.bones) gl.uniform4fv(solid.u.uB, it.bones);
        gl.uniform4fv(solid.u.uFade, it.fade || [0, 0, 0, 0]);
        gl.uniform1f(solid.u.uId, it.id || 0);
        gl.bindVertexArray(it.mesh.vao);
        gl.drawElements(gl.TRIANGLES, it.mesh.n, gl.UNSIGNED_INT, 0);
      });
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(ink.q);
      tex.forEach((x, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, x);
      });
      ['t0', 't1', 't2', 'tz'].forEach((n, i) => gl.uniform1i(ink.u[n], i));
      gl.uniform2f(ink.u.uW, weights[0] * px, weights[1] * px);
      gl.uniform2i(ink.u.uLim, w - 1, h - 1);
      gl.uniform1f(ink.u.uPx, view.scale * px);
      gl.uniform1f(ink.u.uGap, 7);
      gl.uniform1f(ink.u.uMix, mix);
      gl.uniform3fv(ink.u.uLine, inks);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    });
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
