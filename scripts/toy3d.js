/**
 * A small WebGL2 studio for the round toy: glossy plastic under two windows of
 * light, a soft shadow, a clear background. Everything is drawn as copies of a
 * mesh: a copy is three rows of a matrix and a colour.
 * Axes: x to the viewer's right, y up, z toward the viewer.
 */
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Rows of a move: turn R (rows), then bring the point `from` to `to` */
export const pose = (R, from = [0, 0, 0], to = from) => R.map((r, i) => [...r, to[i] - dot(r, from)]);
export const STILL = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** The shortest turn from direction a to direction b, as rows */
export function swing(a, b) {
  const v = cross(a, b);
  const c = dot(a, b);
  const k = 1 / Math.max(1e-6, 1 + c);
  return [
    [c + v[0] * v[0] * k, v[0] * v[1] * k - v[2], v[0] * v[2] * k + v[1]],
    [v[0] * v[1] * k + v[2], c + v[1] * v[1] * k, v[1] * v[2] * k - v[0]],
    [v[0] * v[2] * k - v[1], v[1] * v[2] * k + v[0], c + v[2] * v[2] * k],
  ];
}
/** A turn by `a` radians about the direction u */
export function turn(u, a) {
  const [x, y, z] = unit(u);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}
export const times = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));

/* ── Meshes ─────────────────────────────────────────────────────────────── */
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
/** A round string through points; r: one radius for each */
export function string(pts, r, seg = 10, out = { p: [], n: [], i: [] }) {
  let u = null;
  const base = out.p.length / 3;
  pts.forEach((q, j) => {
    const t = unit(sub(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)]));
    u = u ? unit(sub(u, t.map((x) => x * dot(u, t)))) : unit(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const w = cross(t, u);
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * 2 * Math.PI;
      const d = [0, 1, 2].map((c) => Math.cos(a) * u[c] + Math.sin(a) * w[c]);
      out.p.push(...add(q, d, r[j]));
      // the ends are round: the surface looks along the string there
      const tip = j === pts.length - 1 ? 0.9 : j === pts.length - 2 ? 0.45 : 0;
      out.n.push(...unit(add(d, t, tip)));
      if (j) {
        const [a0, a1] = [base + (j - 1) * seg + k, base + (j - 1) * seg + ((k + 1) % seg)];
        out.i.push(a0, a1, a1 + seg, a0, a1 + seg, a0 + seg);
      }
    }
  });
  return out;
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

/* ── Shaders ────────────────────────────────────────────────────────────── */
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 k; // openness, two joints, share of the second
layout(location=3) in vec4 r0; layout(location=4) in vec4 r1; layout(location=5) in vec4 r2; layout(location=6) in vec4 c;
uniform mat4 uV,uS; uniform vec4 uB[15]; uniform bool uSkin; uniform float uAo;
out vec3 vP,vN; out vec4 vC; out vec3 vS; out float vA;
void main(){
  vec4 q=vec4(p,1.), m=vec4(n,0.);
  if(uSkin){
    int a=int(k.y+.5)*3, b=int(k.z+.5)*3; vec4 x=mix(uB[a],uB[b],k.w), y=mix(uB[a+1],uB[b+1],k.w), z=mix(uB[a+2],uB[b+2],k.w);
    q=vec4(dot(x,q),dot(y,q),dot(z,q),1.); m=vec4(dot(x,m),dot(y,m),dot(z,m),0.);
  }
  vec4 w=vec4(dot(r0,q),dot(r1,q),dot(r2,q),1.);
  vP=w.xyz; vN=vec3(dot(r0,m),dot(r1,m),dot(r2,m)); vC=c; vA=mix(1.,k.x,uAo); vS=(uS*w).xyz*.5+.5; gl_Position=uV*w;
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP,vN; in vec4 vC; in vec3 vS; in float vA;
uniform sampler2DShadow uMap; uniform vec3 uEye,uL; uniform float uKind,uTexel; uniform int uTap; uniform vec4 uBlob[3];
out vec4 o;
float pane(vec3 r, vec3 l, vec2 h){
  vec3 u=normalize(cross(vec3(0.,1.,0.),l)), v=cross(l,u); float d=dot(r,l); if(d<.1) return 0.;
  vec2 q=smoothstep(vec2(-.035),vec2(.035),h-abs(vec2(dot(r,u),dot(r,v))/d)); return q.x*q.y;
}
float lit(float bias){
  if(vS.x<0.||vS.x>1.||vS.y<0.||vS.y>1.) return 1.;
  float s=0., w=6./float(uTap); for(int y=-uTap;y<=uTap;y++) for(int x=-uTap;x<=uTap;x++) s+=texture(uMap,vec3(vS.xy+vec2(x,y)*uTexel*w,vS.z-bias)); return s/float((2*uTap+1)*(2*uTap+1));
}
void main(){
  vec3 N=normalize(vN), V=normalize(uEye-vP), c=pow(vC.rgb,vec3(2.2));
  if(uKind>1.5){ o=vec4(vC.rgb*vC.a,vC.a); return; }             // a mark: flat and see-through
  float nl=dot(N,uL), s=lit(.0016+.003*(1.-max(nl,0.)));
  if(uKind>.5){                                                  // the table
    float a=1.; for(int i=0;i<3;i++){ vec2 d=(vP.xz-uBlob[i].xy)/uBlob[i].z; a*=1.-uBlob[i].w*exp(-dot(d,d)); }
    float up=smoothstep(.2,.95,N.y); vec3 t=c*mix(vec3(.60,.68,.84),vec3(1.),up);
    float dark=mix(1.,s,up)*a; t*=mix(vec3(.50,.60,.80),vec3(1.),dark*.86+.14);
    o=vec4(pow(t,vec3(1./2.2)),1.); return;
  }
  float d=clamp((nl+.30)/1.30,0.,1.); d*=mix(1.,mix(.42,1.,s),smoothstep(-.1,.25,nl));
  vec3 sky=mix(vec3(.50,.56,.70),vec3(.74,.80,.92),N.y*.5+.5), t=c*(sky*vA*.92+vec3(1.02,.99,.95)*d*.80*mix(.55,1.,vA));
  vec3 R=reflect(-V,N); float g=mix(.35,1.,s)*vA;
  t+=(pane(R,normalize(vec3(-.52,.70,.55)),vec2(.27,.36))*.85+pane(R,normalize(vec3(.90,.30,.45)),vec2(.17,.34))*.32)*g*(1.-vC.a*.4);
  float f=pow(1.-clamp(dot(N,V),0.,1.),4.); t=mix(t,vec3(.80,.89,1.),f*.42*vA);
  t+=c*vC.a*1.1;                                                 // glows by itself
  o=vec4(pow(clamp(t,0.,1.),vec3(1./2.2)),1.);
}`;
const NIL = `#version 300 es
precision mediump float; void main(){}`;

const SIZE = 2048; // the shadow picture
export function room(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = (fs) => {
    const q = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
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
  const all = [];
  let [paint, cast, map, fbo] = [];
  function setup() {
    paint = program(FS);
    cast = program(NIL);
    map = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SIZE, SIZE, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function upload(m) {
    m.vao = gl.createVertexArray();
    gl.bindVertexArray(m.vao);
    m.buf = [m.g.p, m.g.n, m.g.k].map((d, i) => {
      if (!d) {
        gl.vertexAttrib4f(i, 1, 0, 0, 0);
        return null;
      }
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), m.live ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i < 2 ? 3 : 4, gl.FLOAT, false, 0, 0);
      return b;
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.g.i), gl.STATIC_DRAW);
    m.copies = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, m.copies);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(3 + i);
      gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16);
      gl.vertexAttribDivisor(3 + i, 1);
    }
    gl.bindVertexArray(null);
    m.size = m.g.i.length;
    return m;
  }
  setup();
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    setup();
    all.forEach(upload);
    lost = false;
    canvas.dispatchEvent(new Event('again'));
  });

  const L = unit([-0.42, 0.8, 0.34]); // where the light comes from
  /** A straight view along the light that holds everything on the table */
  const shade = (() => {
    const z = L;
    const x = unit(cross([0, 1, 0], z));
    const y = cross(z, x);
    const [s, d, mid] = [4.6, 8, [0, 1.6, 2.1]];
    const row = (v, k) => [v[0] * k, v[1] * k, v[2] * k, -dot(v, mid) * k];
    const [a, b, c] = [row(x, 1 / s), row(y, 1 / s), row(z, -1 / d)];
    return new Float32Array([0, 1, 2, 3].flatMap((i) => [a[i], b[i], c[i], i === 3 ? 1 : 0]));
  })();
  /** eye: where the camera is, at: what it looks at, view: height of the picture at that distance */
  function lens(eye, at, view, aspect, shift = [0, 0]) {
    const z = unit(sub(eye, at));
    const x = unit(cross([0, 1, 0], z));
    const y = cross(z, x);
    const dist = Math.hypot(...sub(eye, at));
    const f = (2 * dist) / view;
    const [near, far] = [dist * 0.3, dist * 3];
    const V = [[...x, -dot(x, eye)], [...y, -dot(y, eye)], [...z, -dot(z, eye)]];
    const [A, B] = [(near + far) / (near - far), (2 * near * far) / (near - far)];
    // columns of projection x view
    return new Float32Array([0, 1, 2, 3].flatMap((i) => [(f / aspect) * V[0][i] - shift[0] * V[2][i], f * V[1][i] - shift[1] * V[2][i], A * V[2][i] + (i === 3 ? B : 0), -V[2][i]]));
  }

  return {
    gl,
    mesh(g, live = false) {
      const m = { g, live };
      all.push(m);
      return upload(m);
    },
    /** New points for a mesh that changes shape */
    reshape(m, g) {
      m.g = { ...m.g, p: g.p, n: g.n };
      [g.p, g.n].forEach((d, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, m.buf[i]);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(d));
      });
    },
    lens,
    /**
     * items: { mesh, copies: [[row, row, row, colour], …], kind, bones, ao, shadow }
     * kind 0: plastic, 1: the table, 2: a see-through mark
     */
    draw(items, { eye, at, view, shift, blobs, fine = true }, w, h) {
      if (lost || gl.isContextLost()) return;
      if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
      items.forEach((it) => {
        it.data = new Float32Array(it.copies.flat(2));
        gl.bindBuffer(gl.ARRAY_BUFFER, it.mesh.copies);
        gl.bufferData(gl.ARRAY_BUFFER, it.data, gl.DYNAMIC_DRAW);
      });
      const run = ({ q, u }, V, list) => {
        gl.useProgram(q);
        gl.uniformMatrix4fv(u.uV, false, V);
        if (u.uS) gl.uniformMatrix4fv(u.uS, false, shade);
        list.forEach((it) => {
          if (!it.copies.length) return;
          gl.uniform1i(u.uSkin, it.bones ? 1 : 0);
          if (it.bones) gl.uniform4fv(u.uB, it.bones);
          if (u.uKind) gl.uniform1f(u.uKind, it.kind || 0);
          if (u.uAo) gl.uniform1f(u.uAo, it.mesh.g.k ? 1 : 0);
          if (it.kind === 2) {
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
            gl.depthMask(false);
          }
          gl.bindVertexArray(it.mesh.vao);
          if (!it.mesh.g.k) gl.vertexAttrib4f(2, 1, 0, 0, 0);
          gl.drawElementsInstanced(gl.TRIANGLES, it.mesh.size, gl.UNSIGNED_INT, 0, it.copies.length);
          if (it.kind === 2) {
            gl.disable(gl.BLEND);
            gl.depthMask(true);
          }
        });
        gl.bindVertexArray(null);
      };
      gl.enable(gl.DEPTH_TEST);
      // what the light sees
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, SIZE, SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 2);
      run(cast, shade, items.filter((it) => !it.kind));
      gl.disable(gl.POLYGON_OFFSET_FILL);
      // what the reader sees
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(paint.q);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.uniform1i(paint.u.uMap, 0);
      gl.uniform1f(paint.u.uTexel, 1 / SIZE);
      gl.uniform1i(paint.u.uTap, fine ? 2 : 1); // how softly a shadow ends
      gl.uniform3fv(paint.u.uEye, eye);
      gl.uniform3fv(paint.u.uL, L);
      gl.uniform4fv(paint.u.uBlob, blobs.flat());
      run(paint, lens(eye, at, view, w / h, shift), items);
    },
  };
}
