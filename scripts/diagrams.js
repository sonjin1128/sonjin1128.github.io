/**
 * Bespoke, hover-interactive Swiss engineering schematics tailored to each of
 * Dr. Sungjin Bae's four Contributions to Science.
 */

export function renderDiagramSVG(type) {
  if (type === 'spasticity') {
    return `
      <svg viewBox="0 0 280 170" class="research-svg svg-spasticity" role="img"
           aria-label="Schematic of tendon indentation depth and stretch reflex threshold transition">
        <line x1="34" y1="140" x2="254" y2="140" stroke="#151514" stroke-width="1.1"/>
        <line x1="34" y1="22" x2="34" y2="140" stroke="#151514" stroke-width="1.1"/>
        <line x1="34" y1="98" x2="254" y2="98" stroke="#151514" stroke-width="0.6" stroke-dasharray="3 4" opacity="0.25"/>
        <line x1="34" y1="56" x2="254" y2="56" stroke="#151514" stroke-width="0.6" stroke-dasharray="3 4" opacity="0.25"/>
        <path class="svg-baseline" d="M 40 132 L 116 128 L 228 38" fill="none" stroke="#151514" stroke-width="1.5"/>
        <path class="svg-shifted" d="M 40 132 L 154 128 L 246 46" fill="none" stroke="#FF4F17" stroke-width="2" stroke-dasharray="4 3"/>
        <circle cx="116" cy="128" r="4" fill="#151514"/>
        <line class="svg-srt-guide" x1="150" y1="28" x2="150" y2="140" stroke="#FF4F17" stroke-width="1" stroke-dasharray="2 3" opacity="0.72"/>
        <circle class="svg-srt-dot" cx="150" cy="128" r="5" fill="#FF4F17"/>
        <text x="152" y="23" text-anchor="middle" fill="#FF4F17" font-size="8.5" font-family="JetBrains Mono, monospace">SRT SHIFT (+Δmm)</text>
        <text x="252" y="154" text-anchor="end" fill="#63625D" font-size="8" font-family="JetBrains Mono, monospace">INDENTATION DEPTH (mm)</text>
        <text x="38" y="34" fill="#63625D" font-size="8" font-family="JetBrains Mono, monospace">F_REFLEX / T2B</text>
      </svg>`;
  }

  if (type === 'directional-emg') {
    const cx = 140;
    const cy = 86;
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    const radii = [48, 42, 34, 24, 30, 40, 46, 50];
    const spokes = angles
      .map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        return `<line x1="${cx}" y1="${cy}" x2="${(cx + Math.cos(rad) * 64).toFixed(1)}" y2="${(cy + Math.sin(rad) * 64).toFixed(1)}" stroke="#151514" stroke-width="0.7" opacity="0.22"/>`;
      })
      .join('');
    const pts = angles
      .map((deg, i) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        return `${(cx + Math.cos(rad) * radii[i]).toFixed(1)},${(cy + Math.sin(rad) * radii[i]).toFixed(1)}`;
      })
      .join(' ');

    return `
      <svg viewBox="0 0 280 170" class="research-svg svg-polar" role="img"
           aria-label="Polar diagram of 8-direction isometric force and directional EMG vectors">
        <circle cx="${cx}" cy="${cy}" r="60" fill="none" stroke="#151514" stroke-width="0.9" opacity="0.22"/>
        <circle cx="${cx}" cy="${cy}" r="40" fill="none" stroke="#151514" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.28"/>
        <circle cx="${cx}" cy="${cy}" r="20" fill="none" stroke="#151514" stroke-width="0.8" opacity="0.2"/>
        ${spokes}
        <path d="M ${cx} ${cy} L ${cx - 46} ${cy - 40} A 60 60 0 0 0 ${cx - 58} ${cy + 16} Z" fill="rgba(255, 79, 23, 0.14)"/>
        <polygon class="svg-poly" points="${pts}" fill="rgba(21, 21, 20, 0.08)" stroke="#151514" stroke-width="1.5"/>
        <g class="svg-vector" style="transform-origin: ${cx}px ${cy}px;">
          <line x1="${cx}" y1="${cy}" x2="${cx + 40}" y2="${cy - 26}" stroke="#FF4F17" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="${cx + 40}" cy="${cy - 26}" r="4" fill="#FF4F17"/>
        </g>
        <circle cx="${cx}" cy="${cy}" r="3" fill="#151514"/>
        <text x="${cx}" y="16" text-anchor="middle" fill="#63625D" font-size="8" font-family="JetBrains Mono, monospace">0° · ANTERIOR</text>
        <text x="234" y="90" fill="#FF4F17" font-size="8.5" font-family="JetBrains Mono, monospace">V_r (IOF)</text>
        <text x="18" y="90" fill="#63625D" font-size="8" font-family="JetBrains Mono, monospace">270°</text>
      </svg>`;
  }

  if (type === 'vr-rehab') {
    const nodes = [
      { x: 185, y: 52, active: true },
      { x: 212, y: 64, active: true },
      { x: 234, y: 86, active: false },
      { x: 196, y: 88, active: true },
      { x: 172, y: 108, active: false },
      { x: 216, y: 112, active: true },
    ];
    const nodesMarkup = nodes
      .map(
        (n) => `
          ${n.active ? `<circle class="svg-pulse" cx="${n.x}" cy="${n.y}" r="9" fill="rgba(255, 79, 23, 0.18)"/>` : ''}
          <circle cx="${n.x}" cy="${n.y}" r="3.8" fill="${n.active ? '#FF4F17' : '#151514'}" opacity="${n.active ? 1 : 0.45}"/>
        `
      )
      .join('');
    return `
      <svg viewBox="0 0 280 170" class="research-svg svg-vr" role="img"
           aria-label="Schematic of VR rhythm feedback wave synchronized with cortical fNIRS channels">
        <path d="M 22 86 L 44 86 L 52 54 L 62 118 L 72 68 L 80 100 L 88 86 L 112 86 L 120 44 L 130 124 L 138 86 L 154 86"
              fill="none" stroke="#151514" stroke-width="1.6" stroke-linejoin="round"/>
        <circle class="svg-pulse" cx="120" cy="44" r="9" fill="none" stroke="#FF4F17" stroke-width="1.3" opacity="0.7"/>
        <circle cx="120" cy="44" r="3.5" fill="#FF4F17"/>
        <ellipse cx="204" cy="86" rx="46" ry="52" fill="none" stroke="#151514" stroke-width="1.2" opacity="0.4"/>
        <path d="M 204 34 L 204 138" stroke="#151514" stroke-width="0.8" stroke-dasharray="3 3" opacity="0.25"/>
        ${nodesMarkup}
        <text x="22" y="150" fill="#63625D" font-size="8" font-family="JetBrains Mono, monospace">RHYTHM + VIBROTACTILE</text>
        <text x="204" y="150" text-anchor="middle" fill="#FF4F17" font-size="8" font-family="JetBrains Mono, monospace">fNIRS SM1 / PMA</text>
      </svg>`;
  }

  return `
    <svg viewBox="0 0 280 170" class="research-svg svg-exo" role="img"
         aria-label="Kinematic schematic of single-actuator modular upper-limb rehabilitation exoskeleton">
      <path d="M 196 42 A 84 84 0 0 1 228 112" fill="none" stroke="#FF4F17" stroke-width="1.2" stroke-dasharray="3 4"/>
      <rect x="44" y="48" width="22" height="58" rx="4" fill="none" stroke="#151514" stroke-width="1.3"/>
      <line x1="44" y1="62" x2="66" y2="62" stroke="#151514" stroke-width="0.8" opacity="0.35"/>
      <line x1="44" y1="92" x2="66" y2="92" stroke="#151514" stroke-width="0.8" opacity="0.35"/>
      <g class="svg-exo-arm" style="transform-origin: 66px 76px;">
        <line x1="66" y1="76" x2="142" y2="110" stroke="#151514" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="142" y1="110" x2="216" y2="76" stroke="#151514" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="142" cy="110" r="6.5" fill="#FAF9F6" stroke="#151514" stroke-width="2"/>
        <circle cx="216" cy="76" r="5" fill="#151514"/>
      </g>
      <circle cx="66" cy="76" r="8" fill="#FF4F17"/>
      <circle cx="66" cy="76" r="3" fill="#FAF9F6"/>
      <text x="55" y="124" text-anchor="middle" fill="#FF4F17" font-size="8" font-family="JetBrains Mono, monospace">1-MOTOR</text>
      <text x="220" y="148" text-anchor="end" fill="#63625D" font-size="8" font-family="JetBrains Mono, monospace">0.25 / 0.50 / 0.75 Hz PASSIVE ARC</text>
    </svg>`;
}
