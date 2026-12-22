/**
 * Simplified redraws of published figures. Every number below is taken from
 * the cited paper; nothing here is illustrative data. Projects without a
 * published figure have no entry and are shown as text only.
 */
const INK = '#0b0d12';
const SEC = '#4a5160';
const GRID = '#d5dbe4';
const FILL = '#e4e9f0';
const BLUE = '#1f5fbf';

const t = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-size="${o.size || 16}" font-weight="${o.w || 500}" fill="${o.c || SEC}" text-anchor="${
    o.a || 'middle'
  }">${s}</text>`;
const wrap = (label, body) =>
  `<svg class="paper-fig" viewBox="0 0 480 320" role="img" aria-label="${label}">${body}</svg>`;

/* Bae 2025, Table 1 + Fig. 3C, participant S1: reflex-force threshold (mm), 95% CI, MAS */
function spasticity() {
  const rows = [
    ['Before', 13.78, 13.55, 14.18, 3],
    ['2 h', 17.76, 17.58, 17.93, 3],
    ['4 h', 17.57, 17.33, 17.76, 3],
    ['6 h', 17.74, 17.12, 18.44, 3],
  ];
  const y = (mm) => 58 + mm * 9.4;
  let b = `<line x1="84" y1="58" x2="470" y2="58" stroke="${INK}" stroke-width="2"/>${t(76, 63, 'Skin', { a: 'end' })}`;
  [5, 10, 15, 20].forEach((mm) => {
    b += `<line x1="84" y1="${y(mm)}" x2="470" y2="${y(mm)}" stroke="${GRID}"/>${t(76, y(mm) + 5, mm === 20 ? '20 mm' : mm, { a: 'end' })}`;
  });
  rows.forEach(([name, v, lo, hi, mas], i) => {
    const x = 126 + i * 92;
    const c = i ? BLUE : INK;
    b += `<line x1="${x}" y1="58" x2="${x}" y2="${y(v)}" stroke="${c}" stroke-width="3"/>
      <line x1="${x - 9}" y1="${y(lo)}" x2="${x + 9}" y2="${y(lo)}" stroke="${c}" stroke-width="1.5"/>
      <line x1="${x - 9}" y1="${y(hi)}" x2="${x + 9}" y2="${y(hi)}" stroke="${c}" stroke-width="1.5"/>
      <circle cx="${x}" cy="${y(v)}" r="5.5" fill="${c}"/>
      ${t(x, 40, name, { c: INK, w: 600 })}
      ${t(x + 12, y(v) - 14, v.toFixed(1), { a: 'start', c, w: 600 })}
      ${t(x, 303, mas, { c: INK, w: 600 })}`;
  });
  b += t(76, 303, 'MAS', { a: 'end' });
  return wrap(
    'Depth at which the stretch reflex begins in one stroke survivor: 13.8 mm before cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. The Modified Ashworth Scale grade stays at 3 throughout.',
    b
  );
}

/* Bae 2026 (JNER), Fig. 4: mean angular error per instructed direction, 8 stroke survivors */
function directional() {
  const err = [8.8, 7.6, 17.8, 24.5, 46.6, 21.8, 24.3, 11.8];
  const [cx, cy, R] = [240, 160, 112];
  const p = (deg, r) => {
    const a = (deg * Math.PI) / 180;
    return [(cx + r * Math.cos(a)).toFixed(1), (cy - r * Math.sin(a)).toFixed(1)];
  };
  let wedges = '';
  let rays = '';
  err.forEach((e, k) => {
    const d = k * 45;
    const worst = d === 180;
    const [x0, y0] = p(d + e, R);
    const [x1, y1] = p(d - e, R);
    wedges += `<path d="M${cx} ${cy}L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}Z" fill="${worst ? BLUE : SEC}" fill-opacity="${
      worst ? 0.28 : 0.16
    }"/>`;
    const [xr, yr] = p(d, R);
    rays += `<line x1="${cx}" y1="${cy}" x2="${xr}" y2="${yr}" stroke="${worst ? BLUE : INK}" stroke-width="${worst ? 2.5 : 1.5}"/>`;
    const [lx, ly] = p(d, R + 14);
    const a = d === 90 || d === 270 ? 'middle' : d > 90 && d < 270 ? 'end' : 'start';
    const dy = d === 90 ? 0 : d === 270 ? 12 : 5;
    rays += t(lx, +ly + dy, `${e}°`, { a, c: worst ? BLUE : SEC, w: worst ? 700 : 500, size: worst ? 20 : 16 });
  });
  const b = `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${GRID}"/>${wedges}${rays}
    <circle cx="${cx}" cy="${cy}" r="5" fill="${INK}"/>
    ${t(46, 190, 'Lateral', { a: 'start', c: INK })}${t(434, 190, 'Medial', { a: 'end', c: INK })}
    ${t(cx, 16, 'Up', { c: INK })}${t(cx, 314, 'Down', { c: INK })}`;
  return wrap(
    'Mean angular error for eight force directions in eight stroke survivors: medial 8.8 degrees, 45 degrees 7.6, up 17.8, 135 degrees 24.5, lateral 46.6, 225 degrees 21.8, down 24.3, 315 degrees 11.8.',
    b
  );
}

/* Bae & Park 2023 (TNSRE), Fig. 2: three gestures recognised from hand-point distances */
function gestures() {
  const G = [
    ['Finger extension', [[[38, 118], [26, 92], [18, 74], [12, 58]], [[52, 108], [44, 74], [40, 52], [36, 34]], [[68, 104], [67, 66], [67, 42], [67, 20]], [[84, 108], [90, 76], [94, 54], [98, 36]], [[92, 158], [112, 138], [126, 124], [138, 112]]]],
    ['Medium wrap', [[[38, 120], [31, 94], [34, 82], [42, 92]], [[52, 112], [47, 80], [51, 68], [58, 80]], [[68, 108], [65, 74], [70, 62], [76, 76]], [[84, 112], [85, 80], [90, 70], [95, 84]], [[92, 158], [112, 138], [116, 118], [106, 102]]]],
    ['Lateral pinch', [[[40, 124], [35, 104], [42, 97], [50, 108]], [[54, 116], [50, 90], [57, 82], [64, 95]], [[68, 112], [66, 78], [74, 69], [81, 84]], [[84, 112], [88, 74], [100, 60], [112, 66]], [[92, 158], [112, 134], [118, 106], [116, 80]]]],
  ];
  const b = G.map(([name, f], i) => {
    const ox = 6 + i * 160;
    const line = (pts) => pts.map((q) => q.join(' ')).join('L');
    const palm = '<path d="M38 120L52 110L68 106L84 110L92 156L86 186L56 186Z" stroke-width="18" stroke-linejoin="round"/>';
    return `<g transform="translate(${ox} 42)">
      <g fill="${FILL}" stroke="${FILL}" stroke-linecap="round" stroke-linejoin="round">${palm}
        ${f.map((c) => `<path d="M${line(c)}" fill="none" stroke-width="16"/>`).join('')}</g>
      ${f.map((c) => `<line x1="70" y1="180" x2="${c[3][0]}" y2="${c[3][1]}" stroke="${BLUE}" stroke-width="1.8"/>`).join('')}
      ${f.map((c) => `<circle cx="${c[3][0]}" cy="${c[3][1]}" r="4.5" fill="${BLUE}"/>`).join('')}
      <circle cx="70" cy="180" r="5.5" fill="${INK}"/>
      ${t(70, 232, name, { c: INK, w: 600 })}</g>`;
  }).join('');
  return wrap(
    'Three hand gestures used in the VR game, finger extension, medium wrap and lateral pinch, each recognised from distances between points on the hand and a reference point at the wrist.',
    b
  );
}

/* Patent KR 10\u20112084168, drawing 2: one motor, linkage in two positions */
function linkage() {
  const q = (x, y) => `${x - 548} ${y - 204}`;
  const seg = (a, b, w, c, extra = '') =>
    `<path d="M${q(...a)}L${q(...b)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none" ${extra}/>`;
  const [m, m2, c] = [[858, 447], [864, 465], [886, 443]];
  const [u1, u2, h1, h2] = [[847, 295], [824, 297], [705, 443], [705, 467]];
  const pin = ([x, y], r = 4, f = '#fff') =>
    `<circle cx="${x - 548}" cy="${y - 204}" r="${r}" fill="${f}" stroke="${INK}" stroke-width="2"/>`;
  const dash = 'stroke-dasharray="1 6"';
  const b = `
    ${seg(h1, m, 2.5, SEC, dash)}${seg(h2, m2, 2.5, SEC, dash)}${seg(h1, h2, 2.5, SEC, dash)}${seg([692, 453], [620, 450], 20, FILL)}
    <path d="M${q(836, 388)}L${q(956, 376)}L${q(961, 432)}L${q(...m)}" fill="none" stroke="${SEC}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
    ${seg([842, 284], [834, 222], 20, FILL)}
    ${seg(u2, m2, 5, INK)}${seg(u1, m, 5, INK)}${seg(u1, c, 3, SEC)}${seg(u1, u2, 5, INK)}
    <circle cx="${m[0] - 548}" cy="${m[1] - 204}" r="23" fill="${BLUE}"/>
    ${pin(u1)}${pin(u2)}${pin(c)}${pin([961, 432])}
    <path d="M${q(676, 402)}A190 190 0 0 1 ${q(778, 292)}" fill="none" stroke="${BLUE}" stroke-width="3"/>
    <path d="M${q(763, 291)}L${q(779, 291)}L${q(771, 306)}" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${t(310, 292, 'One motor', { c: BLUE, w: 600 })}
    ${t(310, 34, 'Arm support', { a: 'start', c: INK })}`;
  return wrap('Side view of the shoulder rehabilitation robot: a single motor drives a linkage that lifts the arm support from horizontal to upright.', b);
}

/* Bae 2017 (Front Hum Neurosci), Fig. 3: HbO in left SM1, mean and SE, 23 healthy participants */
function speed() {
  const D = [[0.25, 0.0001, 0.0003], [0.5, 0.0037, 0.0023], [0.75, 0.0004, 0.00075]];
  const zero = 268;
  const k = 24500;
  let b = `<line x1="104" y1="${zero}" x2="470" y2="${zero}" stroke="${INK}" stroke-width="1.5"/>
    ${t(0, 38, 'Wrist', { a: 'start' })}${t(0, 57, 'movement', { a: 'start' })}
    ${t(0, 196, 'Cortical', { a: 'start' })}${t(0, 215, 'response', { a: 'start' })}${t(0, 234, '(HbO)', { a: 'start' })}`;
  D.forEach(([hz, v, se], i) => {
    const x = 160 + i * 124;
    const best = hz === 0.5;
    const c = best ? BLUE : SEC;
    let d = '';
    for (let n = 0; n <= 100; n++) {
      d += `${n ? 'L' : 'M'}${(x - 50 + n).toFixed(1)} ${(43 - 19 * Math.sin((n / 100) * 4 * hz * 2 * Math.PI)).toFixed(1)}`;
    }
    const top = zero - v * k;
    b += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="${x - 26}" y="${top.toFixed(1)}" width="52" height="${Math.max(1, v * k).toFixed(1)}" fill="${c}" fill-opacity="${best ? 1 : 0.55}"/>
      <line x1="${x}" y1="${(zero - (v + se) * k).toFixed(1)}" x2="${x}" y2="${(zero - (v - se) * k).toFixed(1)}" stroke="${INK}" stroke-width="1.5"/>
      ${t(x, 303, `${hz} Hz`, { c: best ? BLUE : INK, w: 600 })}`;
  });
  return wrap(
    'Oxy-hemoglobin change in the left sensorimotor cortex during robot-driven wrist movement: 0.0001 at 0.25 hertz, 0.0037 at 0.5 hertz and 0.0004 at 0.75 hertz.',
    b
  );
}

export const FIGURES = {
  'res-spasticity': {
    svg: spasticity,
    caption: 'After medication the reflex starts deeper, while the clinical score (MAS) does not change. One participant.',
    source: 'Bae et al. 2025, Table 1',
    url: 'https://doi.org/10.3389/fstro.2025.1534600',
  },
  'res-directional-emg': {
    svg: directional,
    caption: 'How far force strays from each target direction. Pushing outward is hardest. Mean of eight stroke survivors.',
    source: 'Bae et al. 2026, Fig. 4',
    url: 'https://doi.org/10.1186/s12984-026-02165-6',
  },
  'res-vr-rehab': {
    svg: gestures,
    caption: 'The game recognizes three gestures from distances between hand points and the wrist.',
    source: 'Bae & Park 2023, Fig. 2',
    url: 'https://doi.org/10.1109/TNSRE.2023.3312336',
  },
  'res-exoskeleton': {
    svg: linkage,
    caption: 'One motor and a linkage raise the arm in the shoulder robot.',
    source: 'Patent KR 10\u20112084168',
    url: 'https://patents.google.com/patent/KR102084168B1/en',
  },
  'res-cortical': {
    svg: speed,
    caption: 'The sensorimotor cortex responds most at a moderate speed. Mean ± SE, 23 healthy participants.',
    source: 'Bae et al. 2017, Fig. 3',
    url: 'https://doi.org/10.3389/fnhum.2017.00194',
  },
};
