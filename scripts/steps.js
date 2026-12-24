/**
 * Stepped figures: one push of the scroll, one step.
 *
 * The figure waits in its place over a long stretch of empty page. A push (a
 * flick, a turn of the wheel, a key) shows the next step, however far it
 * carries, and a step plays to its end before the next one begins. Between two
 * pushes the page is put back towards the start of the empty stretch, which
 * nobody can see. After the last step the next push leads on. Nothing is ever
 * blocked: one long scroll passes through, and every step can be pressed as
 * well. A figure that was only passed by shows its last step, and starts again
 * when the reader comes back to it from above.
 */
const NARROW = 680;
const quick = { passive: true };
const stretches = []; // all figures with an empty stretch
let way = 1; // the last push: 1 down, -1 up

/**
 * How far somebody has read, for progress marks: the page position without the
 * empty stretches. A figure with steps counts as one screen, filled step by step.
 */
export const storyAt = (y) =>
  stretches.reduce((sum, it) => {
    if (!it.pin || !it.track.offsetHeight || it.track.classList.contains('is-free')) return sum;
    const start = it.track.getBoundingClientRect().top + window.scrollY - it.top;
    if (y <= start) return sum;
    const passed = y >= start + it.pin ? 1 : it.done && way < 0 ? (y - start) / it.pin : (it.step + 1) / (it.last + 1);
    return sum - Math.min(y - start, it.pin) + passed * window.innerHeight;
  }, y);

export function initSteps(items, screen) {
  if (!items.length) return { place() {}, update() {} };
  let finger = false; // a finger is on the screen
  let pushed = false; // the page moves because somebody pushed it
  let resting = 0;

  stretches.push(...items);
  items.forEach((it) => {
    it.last = it.api.stops - 1;
    it.step = it.want = -1;
    it.wait = 0;
    it.track.querySelectorAll('[data-stop]').forEach((b) => b.addEventListener('click', () => press(it, +b.dataset.stop)));
  });

  const into = (it) => it.top - it.track.getBoundingClientRect().top; // px since the figure came to its place
  const free = (it) => it.track.classList.contains('is-free');
  const held = () =>
    items.find((it) => {
      if (!it.box.offsetHeight || free(it) || it.top === undefined) return false;
      const p = into(it);
      return p >= -12 && p <= it.pin + 12;
    });

  function show(it, n) {
    clearTimeout(it.wait);
    it.wait = 0;
    it.step = n;
    it.track.dataset.step = n;
    it.api.step(n);
    requestAnimationFrame(() => window.dispatchEvent(new Event('scroll'))); // the progress marks move on
    if (n < 0) return;
    it.wait = setTimeout(() => {
      it.wait = 0;
      if (n < it.last) return void next(it);
      it.done = true;
      it.passed = false;
      soon();
    }, it.api.dwell(n) * 1000);
  }
  function next(it) {
    if (!it.wait && it.step < it.want) show(it, it.step + 1);
  }
  function ask(it, n) {
    it.want = Math.min(it.last, Math.max(it.want, n));
    next(it);
  }
  function press(it, n) {
    it.want = n;
    show(it, n);
  }

  /** Some figures walk on by themselves: go on from where they are */
  function catchUp(it) {
    const n = it.api.at?.() ?? it.step;
    if (it.step >= 0 && n > it.step) {
      it.step = n;
      it.want = Math.max(it.want, n);
    }
  }
  function push(d, it) {
    way = d;
    pushed = true;
    if (it) catchUp(it);
    // while a step plays, one more can wait its turn
    if (d > 0 && it && it.step >= 0 && !it.done) ask(it, Math.min(it.want, it.step) + 1);
  }

  /** Put the page where the next push has all the room, or where it leads on */
  function rewind(it) {
    if (!it) return;
    const p = into(it);
    const [low, high] = [it.top, it.top + it.room];
    if (p < low - 1 || p > high + 1) return; // the neighbours are in view
    const on = way > 0;
    if (on && !it.done && p - low < it.room * 0.42) return; // room enough for another push
    const goal = on && it.done ? high : low;
    if (Math.abs(goal - p) > 2) window.scrollBy({ top: goal - p, behavior: 'instant' });
  }
  function settle() {
    const y = window.scrollY;
    // a busy moment looks like the end of a move: two more pictures must show the same place
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (finger) return;
        if (Math.abs(window.scrollY - y) > 1) return void soon();
        pushed = false;
        const it = held();
        rewind(it);
        if (it) it.rest = into(it); // the page was put down here
      })
    );
  }
  function soon() {
    clearTimeout(resting);
    resting = setTimeout(settle, 150);
  }

  // a finger
  let y0 = 0;
  let from = null;
  let counted = false;
  window.addEventListener(
    'touchstart',
    (e) => {
      finger = true;
      counted = e.touches.length > 1;
      y0 = e.touches[0].clientY;
      from = held();
      rewind(from);
      clearTimeout(resting);
    },
    quick
  );
  window.addEventListener(
    'touchmove',
    (e) => {
      if (counted) return;
      const d = y0 - e.touches[0].clientY;
      if (Math.abs(d) < 14) return;
      counted = true;
      push(Math.sign(d), from);
    },
    quick
  );
  ['touchend', 'touchcancel'].forEach((n) =>
    window.addEventListener(
      n,
      (e) => {
        finger = e.touches.length > 0;
        soon();
      },
      quick
    )
  );

  // a wheel or a trackpad: one swipe is a long run of events that fades out
  let last = 0;
  let turn = 0;
  let mean = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      const size = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1);
      if (!size || e.ctrlKey) return;
      const t = performance.now();
      const d = Math.sign(e.deltaY);
      const gap = t - last > 180;
      const again = t - turn > 320 && size > 24 && size > mean * 1.9; // a new swipe inside the old one
      const still = t - turn > 1100 && size > 40; // a wheel that keeps turning
      last = t;
      mean = gap ? size : mean * 0.7 + size * 0.3;
      pushed = true;
      if (!gap && !again && !still && d === way) return;
      turn = t;
      const it = held();
      push(d, it);
      if (it && d > 0) rewind(it);
    },
    quick
  );

  // the keys that scroll
  window.addEventListener('keydown', (e) => {
    const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key];
    if (!d || e.target.closest?.('button, a, input, summary')) return;
    const t = performance.now();
    if (e.repeat && t - turn < 900) return;
    turn = t;
    push(d, held());
  });

  window.addEventListener('scroll', soon, quick);

  return {
    /** The figure has its size and place: lay out the empty stretch */
    place(it) {
      it.top = +it.track.dataset.top || 0;
      it.room = Math.round(screen() * (window.innerWidth <= NARROW ? 4 : 1.8));
      it.pin = it.room + Math.max(0, screen() - it.box.offsetHeight);
      it.track.style.setProperty('--pin', `${it.pin}px`);
    },
    update(it) {
      if (free(it)) {
        // no room to hold it, such as a phone on its side: the steps follow the scroll
        const r = it.box.getBoundingClientRect();
        const share = Math.min(1, Math.max(0, (screen() * 0.85 - r.top) / Math.max(1, r.height - 40)));
        const n = Math.min(it.last, Math.floor(share * (it.last + 2)) - 1);
        if (n > it.want) ask(it, n);
        return;
      }
      const p = into(it);
      if (p > it.pin + it.box.offsetHeight * 0.6) {
        // scrolled past
        if (it.done) return;
        clearTimeout(it.wait);
        it.wait = 0;
        it.step = it.want = it.track.dataset.step = it.last;
        it.done = it.passed = true;
        it.api.finish();
      } else if (p > screen() * -0.18) {
        if (it.step < 0) ask(it, 0);
        // the page moves without a push, such as a dragged scroll bar
        else if (!pushed && !finger && !it.done && p > it.top && Math.abs(p - (it.rest ?? it.top)) > 3) ask(it, Math.floor(((p - it.top) / it.room) * (it.last + 1)));
      } else if (it.step >= 0 && (!it.done || it.passed) && (p < screen() * -1.5 || (window.scrollY < 2 && it.top - p > screen() * 0.45))) {
        // far above it, or back at the top of the page
        it.done = it.passed = false;
        it.want = -1;
        it.rest = undefined;
        show(it, -1);
      }
    },
  };
}
