/**
 * Moving figures, redrawn from the papers and patents.
 * - Numbers come from the cited paper; nothing here is illustrative data.
 * - Linkages are solved from the pivot positions in the patent drawings, so
 *   they move the way the mechanism moves.
 * - Each figure: svg() returns the markup; init(svg) returns { scroll(p), live(t) }.
 *   scroll(p) takes scroll progress 0..1. live(t) takes real seconds.
 * - Colour marks which movement is which. Red, blue and green are the colours
 *   the VR game itself uses for its three gestures.
 */
const INK = '#0b0d12';
const SEC = '#4a5160';
const MUTED = '#8a93a3';
const GRID = '#d5dbe4';
const FILL = '#e4e9f0';
export const BLUE = '#1f5fbf';
export const RED = '#c43d3d';
export const GREEN = '#17804a';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const seg = (p, a, b) => smooth(clamp((p - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;
const rad = (d) => (d * Math.PI) / 180;
const f1 = (n) => n.toFixed(1);
const set = (el, attrs) => Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));

const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size || 16}" font-weight="${o.w || 500}" fill="${o.c || SEC}" text-anchor="${
    o.a || 'middle'
  }"${o.k ? ` data-k="${o.k}"` : ''}>${s}</text>`;
const wrap = (label, h, body) =>
  `<svg class="paper-fig" viewBox="0 0 480 ${h}" role="img" aria-label="${label}">${body}</svg>`;
const mixer = (a, b) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [A, B] = [h(a), h(b)];
  return (k) => `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
};
/** Look up elements marked data-k="name" */
const parts = (svg) => {
  const o = {};
  svg.querySelectorAll('[data-k]').forEach((e) => (o[e.dataset.k] = e));
  return o;
};

/* ── Planar four-bar: P–E is driven, Q–F follows, E–F is the coupler ───── */
const rot = ([x, y], [cx, cy], d) => {
  const [dx, dy, a] = [x - cx, y - cy, rad(d)];
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
};
const ang = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
function fourBar(P, E0, Q, F0) {
  const L = Math.hypot(F0[0] - E0[0], F0[1] - E0[1]);
  const R = Math.hypot(F0[0] - Q[0], F0[1] - Q[1]);
  const side = Math.sign((Q[0] - E0[0]) * (F0[1] - E0[1]) - (Q[1] - E0[1]) * (F0[0] - E0[0]));
  return (d) => {
    const E = rot(E0, P, d);
    const [vx, vy] = [Q[0] - E[0], Q[1] - E[1]];
    const D = Math.hypot(vx, vy);
    const a = (L * L - R * R + D * D) / (2 * D);
    const h = Math.sqrt(Math.max(0, L * L - a * a)) * side;
    const F = [E[0] + (vx * a - vy * h) / D, E[1] + (vy * a + vx * h) / D];
    const r = wrap180(ang(E, F) - ang(E0, F0));
    return {
      E,
      F,
      r,
      follow: wrap180(ang(Q, F) - ang(Q, F0)),
      carry: (p) => rot([p[0] + E[0] - E0[0], p[1] + E[1] - E0[1]], E, r),
      matrix: `translate(${f1(E[0])} ${f1(E[1])}) rotate(${r.toFixed(2)}) translate(${-E0[0]} ${-E0[1]})`,
    };
  };
}
const poly = (pts) => `M${pts.map((q) => `${f1(q[0])} ${f1(q[1])}`).join('L')}`;

/* ══ 1. Spasticity — Bae 2025, Table 1 + Fig. 3C, participant S1 ═════════ */
const SPAS = [
  ['Before', 13.78, 13.55, 14.18, 3],
  ['2 h', 17.76, 17.58, 17.93, 3],
  ['4 h', 17.57, 17.33, 17.76, 3],
  ['6 h', 17.74, 17.12, 18.44, 3],
];
const depth = (mm) => 58 + mm * 9.4;
const spasticity = {
  svg() {
    let b = `<line x1="84" y1="58" x2="470" y2="58" stroke="${INK}" stroke-width="2"/>${t(76, 63, 'Skin', { a: 'end' })}`;
    [5, 10, 15, 20].forEach((mm) => {
      b += `<line x1="84" y1="${depth(mm)}" x2="470" y2="${depth(mm)}" stroke="${GRID}"/>${t(76, depth(mm) + 5, mm === 20 ? '20 mm' : mm, { a: 'end' })}`;
    });
    SPAS.forEach(([name, v, lo, hi, mas], i) => {
      const x = 126 + i * 92;
      const c = i ? BLUE : INK;
      b += `${t(x, 40, name, { c: INK, w: 600 })}
        <line data-k="rod${i}" x1="${x}" y1="58" x2="${x}" y2="${depth(v)}" stroke="${c}" stroke-width="3"/>
        <rect data-k="tap${i}" x="${x - 12}" y="${depth(v) - 7}" width="24" height="8" rx="4" fill="${c}"/>
        <g data-k="hit${i}">
          <path d="M${x - 9} ${depth(lo)}H${x + 9}M${x - 9} ${depth(hi)}H${x + 9}" stroke="${c}" stroke-width="1.5"/>
          <circle cx="${x}" cy="${depth(v)}" r="5.5" fill="${c}"/>
          ${t(x + 14, depth(v) - 14, v.toFixed(1), { a: 'start', c, w: 600 })}
          ${t(x, 303, mas, { c: INK, w: 600 })}
        </g>`;
    });
    b += t(76, 303, 'MAS', { a: 'end' });
    return wrap(
      'Depth at which the stretch reflex begins in one stroke survivor: 13.8 mm before cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. The Modified Ashworth Scale grade stays at 3 throughout.',
      320,
      b
    );
  },
  init(svg) {
    const k = parts(svg);
    return {
      scroll(p) {
        SPAS.forEach(([, v], i) => {
          const q = clamp((p - i * 0.22) / 0.28);
          const y = 58 + (depth(v) - 58) * smooth(q);
          k[`rod${i}`].setAttribute('y2', f1(y));
          k[`tap${i}`].setAttribute('y', f1(y - 7));
          k[`tap${i}`].style.opacity = q > 0 && q < 1 ? 1 : 0;
          k[`hit${i}`].style.opacity = q >= 1 ? 1 : 0;
        });
      },
    };
  },
};

/* ══ 2. Force direction — Bae 2026 (JNER), Fig. 4, 8 stroke survivors ════ */
const ERR = [8.8, 7.6, 17.8, 24.5, 46.6, 21.8, 24.3, 11.8];
const [CX, CY, CR] = [240, 160, 112];
const pol = (deg, r) => [CX + r * Math.cos(rad(deg)), CY - r * Math.sin(rad(deg))];
const fan = (d, e) => {
  const [a, b] = [pol(d + e, CR), pol(d - e, CR)];
  return `M${CX} ${CY}L${f1(a[0])} ${f1(a[1])}A${CR} ${CR} 0 0 1 ${f1(b[0])} ${f1(b[1])}Z`;
};
const directional = {
  svg() {
    let fans = '';
    let rays = '';
    ERR.forEach((e, i) => {
      const d = i * 45;
      fans += `<path data-k="fan${i}" d="${fan(d, e)}" fill="${SEC}" fill-opacity="0.16"/>`;
      const [lx, ly] = pol(d, CR + 14);
      const a = d === 90 || d === 270 ? 'middle' : d > 90 && d < 270 ? 'end' : 'start';
      const dy = d === 90 ? 0 : d === 270 ? 12 : 5;
      const [xr, yr] = pol(d, CR);
      rays += `<line data-k="ray${i}" x1="${CX}" y1="${CY}" x2="${f1(xr)}" y2="${f1(yr)}" stroke="${INK}" stroke-width="1.5"/>${t(
        f1(lx),
        f1(ly + dy),
        `${e}°`,
        { a, k: `val${i}` }
      )}`;
    });
    return wrap(
      'Mean angular error for eight force directions in eight stroke survivors: medial 8.8 degrees, 45 degrees 7.6, up 17.8, 135 degrees 24.5, lateral 46.6, 225 degrees 21.8, down 24.3, 315 degrees 11.8.',
      320,
      `<circle cx="${CX}" cy="${CY}" r="${CR}" fill="none" stroke="${GRID}"/>${fans}${rays}
      <circle cx="${CX}" cy="${CY}" r="5" fill="${INK}"/>
      ${t(46, 190, 'Lateral', { a: 'start', c: INK })}${t(434, 190, 'Medial', { a: 'end', c: INK })}
      ${t(CX, 16, 'Up', { c: INK })}${t(CX, 314, 'Down', { c: INK })}`
    );
  },
  init(svg) {
    const k = parts(svg);
    const toBlue = mixer(SEC, BLUE);
    return {
      scroll(p) {
        ERR.forEach((e, i) => {
          const aim = seg(p, i * 0.09, i * 0.09 + 0.08);
          const open = seg(p, i * 0.09 + 0.05, i * 0.09 + 0.2);
          const [x, y] = pol(i * 45, CR * aim);
          set(k[`ray${i}`], { x2: f1(x), y2: f1(y) });
          k[`fan${i}`].setAttribute('d', fan(i * 45, Math.max(0.01, e * open)));
          k[`val${i}`].style.opacity = open;
        });
        const w = seg(p, 0.84, 1);
        const c = toBlue(w);
        set(k.fan4, { fill: c, 'fill-opacity': (0.16 + 0.14 * w).toFixed(2) });
        set(k.ray4, { stroke: w > 0 ? c : INK, 'stroke-width': 1.5 + w });
        set(k.val4, { fill: c, 'font-weight': w > 0.5 ? 700 : 500, 'font-size': 16 + 4 * w });
      },
    };
  },
};

/* ══ 3. Hand robot — Patent KR 10-1866253, drawings 5 and 7 ══════════════
   One motor turns one shaft. A handle on each side slides a gear in or out:
   left gear in = four fingers, right gear in = thumb, both in = pinch. */
const HF = { P: [556, 480], E: [344, 407], Q: [516, 433], F: [317, 472] };
const HT = { P: [650, 240], E: [619, 663], Q: [710, 181], F: [574, 606] };
const handBar = fourBar(HF.P, HF.E, HF.Q, HF.F);
const thumbBar = fourBar(HT.P, HT.E, HT.Q, HT.F);
const KNUCKLE = [455, 452];
const hand = {
  svg() {
    const pin = ([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${INK}" stroke-width="5"/>`;
    const side = `<g transform="translate(2 40) scale(0.34)" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${KNUCKLE.join(' ')}L640 472" stroke="${FILL}" stroke-width="74"/>
      <path data-k="finger" stroke-width="50"/>
      <path d="M385 200H690V420L596 532H506L385 330Z" stroke="${GRID}" stroke-width="5"/>
      <path data-k="beltF" d="M438 292L532 486M486 282L580 474" stroke-width="5"/>
      <circle cx="462" cy="288" r="26" fill="#fff" stroke="${SEC}" stroke-width="6"/>
      <g data-k="l430"><path d="M556 480L486 402L415 380L344 407" stroke-width="13"/></g>
      <g data-k="l420"><path d="M516 433L460 405L317 472" stroke-width="13"/></g>
      <g data-k="frame"><path d="M107 356L262 370L317 472L344 407" stroke-width="13"/>${pin(HF.E)}${pin(HF.F)}</g>
      <circle data-k="hubF" cx="556" cy="480" r="26" stroke="${INK}" stroke-width="5"/>${pin(HF.Q)}
    </g>`;
    const front = `<g transform="translate(184 90) scale(0.335)" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <rect x="655" y="372" width="212" height="70" rx="34" fill="${FILL}"/>
      ${[0, 1, 2, 3].map((i) => `<path data-k="end${i}" stroke-width="44"/>`).join('')}
      <path d="M413 275L550 138H738L760 180L690 304H413ZM413 304V435H550V304" stroke="${GRID}" stroke-width="5"/>
      <path data-k="beltT" d="M440 366L484 236M502 380L544 250M514 206H650M514 274H650" stroke-width="5"/>
      <circle cx="470" cy="371" r="30" fill="#fff" stroke="${SEC}" stroke-width="6"/><circle cx="514" cy="240" r="30" fill="#fff" stroke="${SEC}" stroke-width="6"/>
      <g data-k="l830"><path d="M650 240L520 130Q430 64 350 160L252 390Q236 470 330 566L619 663" stroke-width="13"/></g>
      <g data-k="l820"><path d="M710 181L486 42Q376 -4 322 108L218 372Q206 500 330 554L574 606" stroke-width="13"/></g>
      <circle data-k="hubT" cx="650" cy="240" r="30" stroke="${INK}" stroke-width="5"/>${pin(HT.Q)}
      <path data-k="thumb" stroke-width="52"/>
      <g data-k="seat"><path d="M574 606L619 663" stroke-width="13"/>${pin(HT.E)}${pin(HT.F)}</g>
    </g>`;
    const gear = (x) => `<rect x="${x - 7}" y="28" width="14" height="36" rx="3"/>`;
    const top = `<line x1="96" y1="46" x2="384" y2="46" stroke="${GRID}" stroke-width="8" stroke-linecap="round"/>
      <g data-k="outF">${gear(112)}</g><g data-k="outT">${gear(368)}</g>
      <g data-k="gearF">${gear(128)}</g><g data-k="gearT">${gear(352)}</g>
      <circle cx="240" cy="46" r="25" fill="${INK}"/><g data-k="motor"><line x1="240" y1="46" x2="240" y2="27" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
      ${t(240, 94, 'One motor', { c: INK, w: 600 })}`;
    return wrap(
      'Hand rehabilitation robot. One motor turns one shaft. Sliding the left gear in moves the four fingers, sliding the right gear in moves the thumb, and sliding both in makes a pinch.',
      376,
      `${side}${front}${top}
      ${t(96, 364, 'Four fingers', { k: 'm0' })}${t(240, 364, 'Thumb', { k: 'm1' })}${t(384, 364, 'Pinch', { k: 'm2' })}`
    );
  },
  init(svg) {
    const k = parts(svg);
    const paint = (names, attr, c) => names.forEach((n) => k[n].setAttribute(attr, c));
    return {
      scroll(p) {
        // Four fingers, then thumb, then both together
        const once = (a, b) => Math.sin(Math.PI * clamp((p - a) / (b - a))) ** 2;
        const both = seg(p, 0.74, 0.97);
        const uF = Math.max(once(0.06, 0.34), both);
        const uT = Math.max(once(0.4, 0.68) * 0.9, both * 0.78); // pinch: thumb stops at the fingertips
        const inF = Math.max(seg(p, 0, 0.05) * (1 - seg(p, 0.34, 0.38)), seg(p, 0.69, 0.74));
        const inT = seg(p, 0.35, 0.4);
        const mode = p < 0.36 ? 0 : p < 0.7 ? 1 : 2;

        const cF = inF > 0.6 ? BLUE : SEC;
        const cT = inT > 0.6 ? RED : SEC;
        k.motor.setAttribute('transform', `rotate(${f1(p * 1080)} 240 46)`);
        k.gearF.setAttribute('transform', `translate(${f1(lerp(26, 0, inF))} 0)`);
        k.gearT.setAttribute('transform', `translate(${f1(lerp(-26, 0, inT))} 0)`);
        paint(['gearF', 'outF', 'hubF'], 'fill', cF);
        paint(['gearT', 'outT', 'hubT'], 'fill', cT);
        paint(['beltF'], 'stroke', cF === SEC ? GRID : cF);
        paint(['beltT'], 'stroke', cT === SEC ? GRID : cT);
        paint(['l430', 'l420', 'frame'], 'stroke', INK);
        paint(['l830', 'l820', 'seat'], 'stroke', INK);

        const dF = 8 - 52 * uF;
        const h = handBar(dF);
        k.l430.setAttribute('transform', `rotate(${dF.toFixed(2)} ${HF.P.join(' ')})`);
        k.l420.setAttribute('transform', `rotate(${h.follow.toFixed(2)} ${HF.Q.join(' ')})`);
        k.frame.setAttribute('transform', h.matrix);
        set(k.finger, { d: poly([KNUCKLE, h.carry([122, 408])]), stroke: cF === SEC ? '#c9d2de' : BLUE });
        const drop = Math.max(0, h.carry([122, 408])[1] - KNUCKLE[1]) * 0.52;
        [0, 1, 2, 3].forEach((i) =>
          set(k[`end${i}`], { d: `M${682 + i * 52} 408V${f1(409 + drop)}`, stroke: cF === SEC ? '#c9d2de' : BLUE })
        );

        const dT = 12 - 40 * uT;
        const m = thumbBar(dT);
        k.l830.setAttribute('transform', `rotate(${dT.toFixed(2)} ${HT.P.join(' ')})`);
        k.l820.setAttribute('transform', `rotate(${m.follow.toFixed(2)} ${HT.Q.join(' ')})`);
        k.seat.setAttribute('transform', m.matrix);
        set(k.thumb, { d: poly([[668, 424], m.carry([632, 605])]), stroke: cT === SEC ? '#c9d2de' : RED });

        [BLUE, RED, INK].forEach((c, i) =>
          set(k[`m${i}`], { fill: i === mode ? c : MUTED, 'font-weight': i === mode ? 700 : 500 })
        );
      },
    };
  },
};

/* ══ 4. Shoulder robot — Patent KR 10-2084168, drawings 2 to 5 ═══════════
   One drive shaft. Coupled to the four-bar linkage it raises and lowers the
   arm; coupled to the crank alone it slides the hand in and out. */
const SO = [803, 478];
const SA = [793, 167];
const SG = [858, 466];
const SD = [313, 542];
const CR0 = [801, 393];
const ROD = Math.hypot(CR0[0] - 313, CR0[1] - 468);
const shoulderBar = fourBar(SO, SA, SG, SD);
/** Slider position along the guide bar for linkage angle d and crank angle c */
function shoulderPose(d, c) {
  const link = shoulderBar(d);
  const crank = rot(CR0, SO, c);
  const back = rot([crank[0] - link.E[0] + SA[0], crank[1] - link.E[1] + SA[1]], SA, -link.r);
  const x = back[0] - Math.sqrt(ROD * ROD - (468 - back[1]) ** 2);
  return { link, crank, x, pin: link.carry([x, 468]), grip: link.carry([x - 243, 468]) };
}
const shoulder = {
  svg() {
    const pin = ([x, y], k) => `<circle ${k ? `data-k="${k}"` : ''} cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${INK}" stroke-width="7"/>`;
    return wrap(
      'Shoulder rehabilitation robot. One drive shaft gives two movements: through a four-bar linkage it raises and lowers the arm, and through a crank and slider it moves the hand in and out.',
      420,
      `<circle cx="318" cy="132" r="29" fill="${FILL}"/>
      <path d="M322 216L330 392" stroke="${FILL}" stroke-width="66" stroke-linecap="round" fill="none"/>
      <g transform="translate(112.3 97.3) scale(0.24)" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path data-k="trail1" stroke="${BLUE}" stroke-width="13" stroke-opacity="0.32"/>
        <g data-k="l400"><path d="M313 542H720V368H907V468H858" stroke-width="16"/></g>
        <g data-k="l300">
          <path d="M620 468H410" stroke-width="16"/>
          <path data-k="trail2" stroke="${GREEN}" stroke-width="13"/>
          <path d="M793 167H620V542H313" stroke-width="16"/>
          <g data-k="slider"><path d="M-347 449H-264V434H-125V421H14V515H-125V502H-264V487H-347Z" stroke="none"/><circle cx="-243" cy="468" r="13" fill="#fff" stroke="none"/></g>
          ${pin(SA)}
        </g>
        <g data-k="l200"><path d="M${SO.join(' ')}L${SA.join(' ')}" stroke-width="16"/></g>
        <path data-k="rod" stroke-width="16"/><path data-k="crank" stroke-width="24"/>
        <circle data-k="jD" r="13" fill="#fff" stroke="${INK}" stroke-width="7"/><circle data-k="jC" r="13" fill="#fff" stroke="${INK}" stroke-width="7"/><circle data-k="jP" r="13" fill="#fff" stroke="${INK}" stroke-width="7"/>${pin(SG)}
        <circle cx="${SO[0]}" cy="${SO[1]}" r="60" fill="${INK}"/><g data-k="motor"><path d="M803 478V434" stroke="#fff" stroke-width="16"/></g>
      </g>
      ${t(372, 240, 'One motor', { c: INK, w: 600, a: 'start' })}
      ${t(0, 384, 'Flexion · extension', { a: 'start', k: 'm0' })}
      ${t(0, 410, 'Abduction · adduction', { a: 'start', k: 'm1' })}`
    );
  },
  init(svg) {
    const k = parts(svg);
    const arc = [];
    for (let d = -100; d <= 80; d += 4) arc.push(shoulderPose(d, d).grip);
    return {
      scroll(p) {
        // 1) arm down → up → forward   2) crank only: hand out → in → rest
        const up = seg(p, 0.04, 0.38);
        const level = seg(p, 0.4, 0.54);
        const d = lerp(lerp(-100, 80, up), 0, level);
        const q = clamp((p - 0.58) / 0.4);
        const c = p < 0.56 ? d : -57 * Math.sin(q * 2 * Math.PI);
        const second = p >= 0.56;
        const s = shoulderPose(d, c);
        const m = s.link.matrix;
        const lift = second ? SEC : BLUE;
        const slide = second ? GREEN : SEC;

        k.l200.setAttribute('transform', `rotate(${d.toFixed(2)} ${SO.join(' ')})`);
        k.l400.setAttribute('transform', `rotate(${s.link.follow.toFixed(2)} ${SG.join(' ')})`);
        k.l300.setAttribute('transform', m);
        k.slider.setAttribute('transform', `translate(${f1(s.x)} 0)`);
        ['l200', 'l300', 'l400'].forEach((n) => k[n].setAttribute('stroke', lift));
        k.slider.setAttribute('fill', second ? GREEN : BLUE);
        set(k.crank, { d: poly([SO, s.crank]), stroke: slide });
        set(k.rod, { d: poly([s.crank, s.pin]), stroke: slide });
        set(k.jC, { cx: f1(s.crank[0]), cy: f1(s.crank[1]) });
        set(k.jP, { cx: f1(s.pin[0]), cy: f1(s.pin[1]) });
        set(k.jD, { cx: f1(s.link.F[0]), cy: f1(s.link.F[1]) });
        k.motor.setAttribute('transform', `rotate(${f1(c)} ${SO.join(' ')})`);
        const n = Math.round(up * (arc.length - 1));
        k.trail1.setAttribute('d', n > 0 ? poly(arc.slice(0, n + 1)) : '');
        k.trail1.style.opacity = second ? 0.35 : 1;
        k.trail2.setAttribute('d', second ? 'M-6 372H132M22 344L-6 372L22 400M104 344L132 372L104 400' : '');
        set(k.m0, { fill: second ? MUTED : BLUE, 'font-weight': second ? 500 : 700 });
        set(k.m1, { fill: second ? GREEN : MUTED, 'font-weight': second ? 700 : 500 });
      },
    };
  },
};

/* ══ 5. VR gestures — Bae & Park 2023 (TNSRE), Figs. 1 and 2 ═════════════
   Match the gesture and the hand takes the target's colour; on contact the
   target bursts into cubes. Colours are the ones used in the game. */
const POSES = {
  open: [[[38, 118], [26, 92], [18, 74], [12, 58]], [[52, 108], [44, 74], [40, 52], [36, 34]], [[68, 104], [67, 66], [67, 42], [67, 20]], [[84, 108], [90, 76], [94, 54], [98, 36]], [[88, 156], [110, 138], [125, 124], [138, 112]]],
  wrap: [[[38, 120], [31, 94], [33, 80], [41, 92]], [[52, 112], [47, 80], [50, 65], [58, 79]], [[68, 108], [65, 74], [69, 59], [76, 75]], [[84, 112], [85, 80], [89, 66], [95, 82]], [[88, 156], [110, 136], [114, 116], [104, 100]]],
  pinch: [[[40, 124], [35, 104], [41, 94], [50, 107]], [[54, 116], [50, 90], [56, 79], [64, 94]], [[68, 112], [66, 78], [73, 66], [81, 83]], [[84, 112], [88, 74], [99, 58], [112, 64]], [[88, 156], [110, 134], [117, 106], [116, 80]]],
};
const PALM = 'M38 120L52 110L68 106L84 110L90 156L86 190L56 190Z';
const GEST = [
  ['Finger extension', 'wrap', 'open', RED],
  ['Medium wrap', 'open', 'wrap', BLUE],
  ['Lateral pinch', 'open', 'pinch', GREEN],
];
const TIPS_BEHIND = '#ffffff';
const handShape = (pose, prefix) =>
  `<path d="${PALM}" stroke-width="18" ${prefix ? `data-k="${prefix}palm"` : ''}/>${pose
    .map(
      (c, j) =>
        `<path d="${poly(c)}" fill="none" class="gap" stroke-width="20" ${prefix ? `data-k="${prefix}g${j}"` : ''}/><path d="${poly(
          c
        )}" fill="none" stroke-width="15.5" ${prefix ? `data-k="${prefix}f${j}"` : ''}/>`
    )
    .join('')}`;
const CUBES = Array.from({ length: 12 }, (_, i) => [((i * 137.5) % 360) - 90, 34 + ((i * 29) % 40), 5 + ((i * 7) % 6)]);
const gestures = {
  svg() {
    const b = GEST.map(([name, , to, c], i) => {
      const ox = 10 + i * 160;
      return `<g transform="translate(${ox} 106)">
          <g data-k="h${i}" stroke-linecap="round" stroke-linejoin="round">${handShape(POSES[to], `h${i}`)}</g>
          <g data-k="lines${i}" stroke="#fff" stroke-width="1.8">${[0, 1, 2, 3, 4]
            .map((j) => `<line data-k="ln${i}${j}" x1="70" y1="184"/><circle data-k="tp${i}${j}" r="3.6" fill="#fff" stroke="none"/>`)
            .join('')}<circle cx="70" cy="184" r="4.5" fill="#fff" stroke="none"/></g>
          ${t(70, 230, name, { c: INK, w: 600, k: `lb${i}` })}
        </g>
        <g data-k="tg${i}" fill="${c}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">${handShape(POSES[to])}</g>
        <g data-k="cb${i}" fill="${c}">${CUBES.map(() => '<rect/>').join('')}</g>`;
    }).join('');
    return wrap(
      'Three hand gestures used in the VR game: finger extension in red, medium wrap in blue and lateral pinch in green. When the gesture matches, the hand takes the colour of the target, and the target bursts on contact.',
      348,
      `<circle cx="240" cy="14" r="9" fill="${GRID}"/>${b}`
    );
  },
  init(svg) {
    const k = parts(svg);
    svg.querySelectorAll('.gap').forEach((g) => g.setAttribute('stroke', TIPS_BEHIND));
    const cubes = GEST.map((_, i) => [...k[`cb${i}`].children]);
    const mixes = GEST.map(([, , , c]) => mixer('#c9d2de', c));
    return {
      scroll(p) {
        GEST.forEach(([, from, to], i) => {
          const q = clamp((p - i * 0.32) / 0.34);
          const morph = seg(q, 0.1, 0.5);
          const known = seg(q, 0.48, 0.58);
          const fly = clamp((q - 0.05) / 0.75);
          const burst = clamp((q - 0.8) / 0.2);
          const c = mixes[i](known);
          set(k[`h${i}`], { fill: c, stroke: c });
          POSES[to].forEach((joints, j) => {
            const now = joints.map(([x, y], n) => [lerp(POSES[from][j][n][0], x, morph), lerp(POSES[from][j][n][1], y, morph)]);
            const d = poly(now);
            k[`h${i}g${j}`].setAttribute('d', d);
            k[`h${i}f${j}`].setAttribute('d', d);
            set(k[`ln${i}${j}`], { x2: f1(now[3][0]), y2: f1(now[3][1]) });
            set(k[`tp${i}${j}`], { cx: f1(now[3][0]), cy: f1(now[3][1]) });
          });
          k[`lines${i}`].style.opacity = 0.35 + 0.65 * known;
          k[`lb${i}`].setAttribute('fill', known > 0.5 ? GEST[i][3] : INK);
          // Target: from the generator at the top to the hand
          const [tx, ty] = [80 + i * 160, 196];
          const e = fly * fly;
          const s = lerp(0.1, 0.5, e);
          const [x, y] = [lerp(240, tx, e), lerp(14, ty, e)];
          k[`tg${i}`].setAttribute('transform', `translate(${f1(x - 70 * s)} ${f1(y - 110 * s)}) scale(${s.toFixed(3)})`);
          k[`tg${i}`].style.opacity = q > 0.05 && burst === 0 ? 1 : 0;
          cubes[i].forEach((r, n) => {
            const [a, reach, size] = CUBES[n];
            const g = 1 - (1 - burst) ** 2;
            set(r, {
              x: f1(tx + Math.cos(rad(a)) * reach * (0.4 + g) - size / 2),
              y: f1(ty - 40 + Math.sin(rad(a)) * reach * (0.4 + g) - size / 2),
              width: size,
              height: size,
              transform: `rotate(${f1(a + g * 120)} ${f1(tx + Math.cos(rad(a)) * reach * (0.4 + g))} ${f1(ty - 40 + Math.sin(rad(a)) * reach * (0.4 + g))})`,
            });
            r.style.opacity = burst > 0 ? 1 - burst : 0;
          });
        });
      },
    };
  },
};

/* ══ 6. Movement speed — Bae 2017 (Front Hum Neurosci), Fig. 3 ═══════════
   Three wrists moving at the real 0.25, 0.5 and 0.75 Hz through the robot's
   range (80° flexion to 75° extension). Bars: HbO in left SM1, mean and SE. */
const SPEED = [
  [0.25, 0.0001, 0.0003],
  [0.5, 0.0037, 0.0023],
  [0.75, 0.0004, 0.00075],
];
const ZERO = 316;
const KB = 20000;
const wristAt = (hz, s) => 2.5 + 77.5 * Math.sin(2 * Math.PI * hz * s);
const speed = {
  svg() {
    const b = SPEED.map(([hz, v, se], i) => {
      const x = 88 + i * 152;
      const best = hz === 0.5;
      const c = best ? BLUE : SEC;
      return `<path d="M${x - 62} 62H${x}" stroke="${FILL}" stroke-width="24" stroke-linecap="round"/>
        <g data-k="w${i}" stroke="${best ? BLUE : '#a3aab6'}" stroke-linecap="round"><path d="M${x} 62H${x + 20}" stroke-width="20"/><path d="M${x + 20} 58H${x + 46}M${x + 20} 65H${x + 43}" stroke-width="8.5"/><path d="M${x + 10} 55L${x + 26} 46" stroke-width="7"/></g>
        <circle cx="${x}" cy="62" r="7" fill="${INK}"/>
        <path data-k="wave${i}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-opacity="${best ? 1 : 0.7}"/>
        <circle data-k="dot${i}" r="5" fill="${c}"/>
        <rect data-k="bar${i}" x="${x - 26}" width="52" fill="${c}" fill-opacity="${best ? 1 : 0.55}"/>
        <line data-k="se${i}" x1="${x}" y1="${f1(ZERO - (v + se) * KB)}" x2="${x}" y2="${f1(ZERO - (v - se) * KB)}" stroke="${INK}" stroke-width="1.5"/>
        ${t(x, 344, `${hz} Hz`, { c: best ? BLUE : INK, w: best ? 700 : 600 })}`;
    }).join('');
    return wrap(
      'Three wrists moved by a robot at 0.25, 0.5 and 0.75 hertz, with the oxy-hemoglobin change in the left sensorimotor cortex: 0.0001 at 0.25 hertz, 0.0037 at 0.5 hertz and 0.0004 at 0.75 hertz.',
      356,
      `${t(0, 214, 'Cortical response', { a: 'start' })}<line x1="20" y1="${ZERO}" x2="460" y2="${ZERO}" stroke="${INK}" stroke-width="1.5"/>${b}`
    );
  },
  init(svg) {
    const k = parts(svg);
    const live = (time) => {
      SPEED.forEach(([hz], i) => {
        const x = 88 + i * 152;
        k[`w${i}`].setAttribute('transform', `rotate(${f1(wristAt(hz, time))} ${x} 62)`);
        const pts = [];
        for (let n = 0; n <= 56; n++) pts.push([x - 60 + n * 2, 152 + (wristAt(hz, time - ((56 - n) / 56) * 4) / 80) * 19]);
        k[`wave${i}`].setAttribute('d', poly(pts));
        const end = pts[pts.length - 1];
        set(k[`dot${i}`], { cx: f1(end[0]), cy: f1(end[1]) });
      });
    };
    live(4.35);
    return {
      live,
      scroll(p) {
        SPEED.forEach(([, v], i) => {
          const g = seg(p, 0.3 + i * 0.15, 0.6 + i * 0.15);
          const h = Math.max(1, v * KB * g);
          set(k[`bar${i}`], { y: f1(ZERO - h), height: f1(h) });
          k[`se${i}`].style.opacity = clamp((g - 0.8) * 5);
        });
      },
    };
  },
};

export const FIGURES = {
  'res-spasticity': [
    {
      ...spasticity,
      caption: 'The tapper presses deeper until the reflex starts. After medication it starts deeper, while the clinical score (MAS) does not change. One participant.',
      source: 'Bae et al. 2025, Table 1',
      url: 'https://doi.org/10.3389/fstro.2025.1534600',
    },
  ],
  'res-directional-emg': [
    {
      ...directional,
      caption: 'How far force strays from each target direction. Pushing outward is hardest. Mean of eight stroke survivors.',
      source: 'Bae et al. 2026, Fig. 4',
      url: 'https://doi.org/10.1186/s12984-026-02165-6',
    },
  ],
  'res-exoskeleton': [
    {
      ...hand,
      pin: true,
      caption: 'Sliding a gear in or out chooses what the motor moves: four fingers, thumb, or both. Side view, left. Front view, right.',
      source: 'Patent KR 10\u20111866253',
      url: 'https://patents.google.com/patent/KR101866253B1/en?oq=KR101866253',
    },
    {
      ...shoulder,
      pin: true,
      caption: 'A linkage raises and lowers the arm. A crank on the same shaft slides the hand out and in.',
      source: 'Patent KR 10\u20112084168',
      url: 'https://patents.google.com/patent/KR102084168B1/en',
    },
  ],
  'res-vr-rehab': [
    {
      ...gestures,
      pin: true,
      caption: 'Match the gesture and the hand takes the target’s color. On contact, the target bursts.',
      source: 'Bae & Park 2023, Figs. 1 and 2',
      url: 'https://doi.org/10.1109/TNSRE.2023.3312336',
    },
  ],
  'res-cortical': [
    {
      ...speed,
      caption: 'The hands move at the real speeds. The sensorimotor cortex responds most to the middle one. Mean ± SE, 23 healthy participants.',
      source: 'Bae et al. 2017, Fig. 3',
      url: 'https://doi.org/10.3389/fnhum.2017.00194',
    },
  ],
};
