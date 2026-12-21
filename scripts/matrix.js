/**
 * Opal-inspired tactile outro field: spring-damped Dieter Rams dot matrix
 * with pointer displacement, Signal Orange illumination, and click ripples.
 */

export function initTactileMatrix(canvas, coordsEl) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cw = 0;
  let ch = 0;
  let dots = [];
  const ripples = [];
  const pointer = { x: -999, y: -999, active: false };
  let rafId = 0;

  function buildGrid() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    cw = rect.width;
    ch = rect.height;
    canvas.width = Math.max(1, Math.floor(cw * dpr));
    canvas.height = Math.max(1, Math.floor(ch * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dots = [];
    const gap = 22;
    const cols = Math.floor(cw / gap);
    const rows = Math.floor(ch / gap);
    const ox = (cw - (cols - 1) * gap) / 2;
    const oy = (ch - (rows - 1) * gap) / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = ox + c * gap;
        const by = oy + r * gap;
        dots.push({ bx, by, x: bx, y: by, vx: 0, vy: 0 });
      }
    }
  }

  function drawStatic() {
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(240, 238, 232, 0.24)';
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(d.bx, d.by, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function tick() {
    ctx.clearRect(0, 0, cw, ch);

    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].r += 6.5;
      ripples[i].alpha *= 0.94;
      if (ripples[i].alpha < 0.03) ripples.splice(i, 1);
    }

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      let fx = 0;
      let fy = 0;
      let heat = 0;

      if (pointer.active) {
        const dx = d.bx - pointer.x;
        const dy = d.by - pointer.y;
        const dist = Math.hypot(dx, dy);
        const radius = 115;
        if (dist < radius && dist > 0.1) {
          const force = 1 - dist / radius;
          fx += (dx / dist) * force * 16;
          fy += (dy / dist) * force * 16;
          heat = Math.max(heat, force);
        }
      }

      for (let j = 0; j < ripples.length; j++) {
        const rp = ripples[j];
        const dx = d.bx - rp.x;
        const dy = d.by - rp.y;
        const dist = Math.hypot(dx, dy);
        const band = Math.abs(dist - rp.r);
        if (band < 28 && dist > 0.1) {
          const wave = (1 - band / 28) * rp.alpha;
          fx += (dx / dist) * wave * 20;
          fy += (dy / dist) * wave * 20;
          heat = Math.max(heat, wave);
        }
      }

      d.vx = (d.vx + (d.bx + fx - d.x) * 0.16) * 0.72;
      d.vy = (d.vy + (d.by + fy - d.y) * 0.16) * 0.72;
      d.x += d.vx;
      d.y += d.vy;

      const r = 1.6 + heat * 2.7;
      ctx.beginPath();
      ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.fillStyle =
        heat > 0.12
          ? `rgba(120, 170, 240, ${0.35 + heat * 0.65})`
          : 'rgba(240, 238, 232, 0.24)';
      ctx.fill();
    }

    rafId = requestAnimationFrame(tick);
  }

  function onMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
    if (coordsEl) {
      coordsEl.textContent = `X: ${String(Math.round(pointer.x)).padStart(3, '0')} · Y: ${String(
        Math.round(pointer.y)
      ).padStart(3, '0')} · CLICK FOR RIPPLE`;
    }
  }

  function onLeave() {
    pointer.active = false;
    pointer.x = -999;
    pointer.y = -999;
  }

  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    ripples.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      r: 0,
      alpha: 1,
    });
  }

  function onResize() {
    buildGrid();
    if (reducedMotion) drawStatic();
  }

  buildGrid();
  if (reducedMotion) {
    drawStatic();
  } else {
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', onLeave);
    canvas.addEventListener('click', onClick);
    rafId = requestAnimationFrame(tick);
  }
  window.addEventListener('resize', onResize);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mouseleave', onLeave);
    canvas.removeEventListener('click', onClick);
  };
}
