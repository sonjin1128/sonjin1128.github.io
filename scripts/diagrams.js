/**
 * Research schematics that draw themselves as the reader scrolls.
 *
 * Markup conventions read by scripts/motion.js:
 *   class="draw" data-from="0" data-to="0.5"  → stroke draws between those
 *                                              scroll-progress values (0–1)
 *   class="pop"  data-at="0.6"                → fades/scales in at that progress
 *   class="turn" data-deg="-16"               → rotates with progress
 * Every drawable path uses pathLength="1" so the dash math is the same.
 * Without motion (reduced motion or no script) everything shows complete.
 */

const INK = '#0B0D12';
const MUTED = '#4A5160';
const ACCENT = '#1F5FBF';
const FONT = 'Inter, -apple-system, Segoe UI, sans-serif';

const label = (x, y, text, { anchor = 'start', color = MUTED, at, size = 11, weight = 500 } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}" font-family="${FONT}"${
    at !== undefined ? ` class="pop" data-at="${at}"` : ''
  }>${text}</text>`;

let diagramCount = 0;

export function renderDiagramSVG(type) {
  const uid = `d${(diagramCount += 1)}`;
  if (type === 'spasticity') {
    return `
      <svg viewBox="0 0 300 190" class="research-svg" role="img"
           aria-label="Schematic: reflex response against tendon indentation depth, with the stretch reflex threshold shifting after cyproheptadine">
        <line x1="40" y1="156" x2="282" y2="156" stroke="${INK}" stroke-width="1.1"/>
        <line x1="40" y1="20" x2="40" y2="156" stroke="${INK}" stroke-width="1.1"/>
        <line x1="40" y1="110" x2="282" y2="110" stroke="${INK}" stroke-width="0.6" stroke-dasharray="3 4" opacity="0.22"/>
        <line x1="40" y1="64" x2="282" y2="64" stroke="${INK}" stroke-width="0.6" stroke-dasharray="3 4" opacity="0.22"/>
        <path class="draw" data-from="0.05" data-to="0.45" pathLength="1"
              d="M 46 148 L 120 144 L 250 42" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
        <circle class="pop" data-at="0.42" cx="120" cy="144" r="4.5" fill="${INK}"/>
        ${label(254, 40, 'Baseline', { at: 0.42, color: INK })}
        <path class="draw" data-from="0.5" data-to="0.85" pathLength="1"
              d="M 46 148 L 166 144 L 270 58" fill="none" stroke="${ACCENT}" stroke-width="2.2" stroke-linecap="round"/>
        <line class="pop" data-at="0.82" x1="166" y1="12" x2="166" y2="156" stroke="${ACCENT}" stroke-width="1" stroke-dasharray="2 3"/>
        <circle class="pop" data-at="0.82" cx="166" cy="144" r="5.5" fill="${ACCENT}"/>
        ${label(171, 20, 'Stretch reflex threshold', { at: 0.86, color: ACCENT, weight: 600 })}
        <path class="pop" data-at="0.9" d="M 126 132 L 158 132" stroke="${ACCENT}" stroke-width="1.4" marker-end="url(#arrow-${uid})"/>
        <defs><marker id="arrow-${uid}" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="${ACCENT}"/></marker></defs>
        ${label(282, 174, 'Indentation depth', { anchor: 'end' })}
        ${label(44, 16, 'Reflex response')}
      </svg>`;
  }

  if (type === 'directional-emg') {
    const cx = 150;
    const cy = 96;
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    const radii = [54, 47, 38, 27, 33, 44, 51, 56];
    const pt = (deg, r) => {
      const rad = ((deg - 90) * Math.PI) / 180;
      return [(cx + Math.cos(rad) * r).toFixed(1), (cy + Math.sin(rad) * r).toFixed(1)];
    };
    const spokes = angles
      .map((deg, i) => {
        const [x, y] = pt(deg, 70);
        return `<line class="draw" data-from="${(i * 0.06).toFixed(2)}" data-to="${(i * 0.06 + 0.1).toFixed(2)}" pathLength="1"
                      x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${INK}" stroke-width="0.8" opacity="0.35"/>`;
      })
      .join('');
    const dots = angles
      .map((deg, i) => {
        const [x, y] = pt(deg, radii[i]);
        return `<circle class="pop" data-at="${(0.12 + i * 0.06).toFixed(2)}" cx="${x}" cy="${y}" r="3" fill="${INK}"/>`;
      })
      .join('');
    const poly = angles.map((deg, i) => pt(deg, radii[i]).join(',')).join(' L ');
    const [wx1, wy1] = pt(225, 66);
    const [wx2, wy2] = pt(270, 66);
    return `
      <svg viewBox="0 0 300 190" class="research-svg" role="img"
           aria-label="Schematic: force and EMG response across eight force directions, with a direction-specific vulnerable zone">
        <circle cx="${cx}" cy="${cy}" r="66" fill="none" stroke="${INK}" stroke-width="0.9" opacity="0.18"/>
        <circle cx="${cx}" cy="${cy}" r="44" fill="none" stroke="${INK}" stroke-width="0.8" stroke-dasharray="3 3" opacity="0.22"/>
        ${spokes}
        <path class="pop" data-at="0.78" d="M ${cx} ${cy} L ${wx1} ${wy1} A 66 66 0 0 1 ${wx2} ${wy2} Z" fill="rgba(31, 95, 191, 0.14)"/>
        <path class="draw" data-from="0.55" data-to="0.8" pathLength="1" d="M ${poly} Z"
              fill="none" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/>
        ${dots}
        <circle cx="${cx}" cy="${cy}" r="3" fill="${INK}"/>
        ${label(cx, 22, '0°', { anchor: 'middle' })}
        ${label(cx + 74, cy + 4, '90°')}
        ${label(cx, cy + 82, '180°', { anchor: 'middle' })}
        ${label(cx - 74, cy + 4, '270°', { anchor: 'end' })}
        ${label(28, 176, 'Vulnerable zone', { at: 0.84, color: ACCENT, weight: 600 })}
      </svg>`;
  }

  if (type === 'vr-rehab') {
    const nodes = [
      [208, 62],
      [236, 76],
      [254, 100],
      [218, 102],
      [196, 124],
      [240, 128],
    ];
    const nodesMarkup = nodes
      .map(
        ([x, y], i) => `
        <circle class="pop" data-at="${(0.55 + i * 0.06).toFixed(2)}" cx="${x}" cy="${y}" r="10" fill="rgba(31, 95, 191, 0.14)"/>
        <circle class="pop" data-at="${(0.55 + i * 0.06).toFixed(2)}" cx="${x}" cy="${y}" r="4" fill="${ACCENT}"/>`
      )
      .join('');
    return `
      <svg viewBox="0 0 300 190" class="research-svg" role="img"
           aria-label="Schematic: a rhythm and vibrotactile cue followed by activation across cortical fNIRS channels">
        <path class="draw" data-from="0.05" data-to="0.5" pathLength="1"
              d="M 16 96 L 40 96 L 48 62 L 58 130 L 68 74 L 76 110 L 84 96 L 106 96 L 114 50 L 124 138 L 132 96 L 160 96"
              fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
        <circle class="pop" data-at="0.3" cx="114" cy="50" r="4" fill="${ACCENT}"/>
        <path class="draw" data-from="0.4" data-to="0.55" pathLength="1" d="M 160 96 L 178 96"
              stroke="${INK}" stroke-width="1.2" stroke-dasharray="1"/>
        <ellipse cx="226" cy="96" rx="50" ry="56" fill="none" stroke="${INK}" stroke-width="1.2" opacity="0.35"/>
        <path d="M 226 40 L 226 152" stroke="${INK}" stroke-width="0.8" stroke-dasharray="3 3" opacity="0.22"/>
        ${nodesMarkup}
        ${label(16, 172, 'Rhythm + vibrotactile cue')}
        ${label(226, 172, 'fNIRS channels', { anchor: 'middle', color: ACCENT, at: 0.6, weight: 600 })}
      </svg>`;
  }

  return `
    <svg viewBox="0 0 300 190" class="research-svg" role="img"
         aria-label="Schematic: single-actuator modular upper-limb exoskeleton moving through a passive arc">
      <path class="draw" data-from="0.1" data-to="0.9" pathLength="1" d="M 222 66 A 96 96 0 0 1 246 140"
            fill="none" stroke="${ACCENT}" stroke-width="1.4" stroke-dasharray="1" stroke-linecap="round"/>
      <rect x="44" y="56" width="24" height="64" rx="4" fill="none" stroke="${INK}" stroke-width="1.3"/>
      <g class="turn" data-deg="18" style="transform-origin: 68px 88px; transform-box: view-box;">
        <line x1="68" y1="88" x2="148" y2="122" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
        <line x1="148" y1="122" x2="226" y2="86" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="148" cy="122" r="7" fill="#FFFFFF" stroke="${INK}" stroke-width="2"/>
        <circle cx="226" cy="86" r="5.5" fill="${INK}"/>
      </g>
      <circle cx="68" cy="88" r="9" fill="${ACCENT}"/>
      <circle cx="68" cy="88" r="3.2" fill="#FFFFFF"/>
      ${label(56, 142, 'Single actuator', { anchor: 'middle', color: ACCENT, weight: 600 })}
      ${label(282, 176, 'Passive range of motion', { anchor: 'end', at: 0.5 })}
    </svg>`;
}
