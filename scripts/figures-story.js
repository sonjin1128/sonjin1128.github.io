/**
 * The story of a cup, right after the opening: it takes a second to pick one
 * up; behind that second runs a long chain; one broken link is enough to stop
 * it. The words are here, the dominoes and the toy are in story3d.js, which is
 * loaded when the reader comes near.
 */
import { whenNear } from './draw.js?v=20261224b';

/** Seconds of each step: the cup, the chain, four broken links, and mended again */
export const LONG = [2.6, 9.4, 2.7, 2.9, 4.6, 3.8, 5.4];
/** The chain begins to run this long into its step; the wave reaches a tile (second number) at a time (first) */
export const RUN = 2.05;
export const WAVE = [[0, 0], [0.9, 4], [1.75, 9], [2.55, 14], [3.45, 22], [4.1, 30], [4.75, 36], [5.2, 38.6]];
/** When each word of the chain appears */
const WORDS = [-0.35, 0.9, 1.75, 2.55, 3.45, 4.1, 4.95, 5.75, 6.35].map((t) => t + RUN);
const TITLE = [0, 1, 2, 2, 2, 2, 3]; // the headline of each step

export const story = {
  body: () => '',
  init(svg) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hold = svg.closest('.fig-hold');
    const titles = [...hold.querySelectorAll('.story-title')];
    const notes = [...hold.querySelectorAll('.story-note')];
    const dots = [...hold.querySelectorAll('.story-dots button')];
    let api = null;
    let step = -1;
    let fast = false;
    let auto = 0;
    // pictures that do not move: all words of the chain at once
    const flat = () => calm || svg.dataset.ready === 'still';
    const note = (key) => notes.forEach((e) => e.classList.toggle('is-on', e.dataset.note === key));
    const words = (s) => {
      if (step === 1 && !flat()) note(`w${WORDS.filter((t) => s >= t).length - 1}`);
    };
    const seen = () => {
      const r = hold.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight && !document.hidden;
    };
    function go(n, quick = false) {
      clearTimeout(auto);
      step = n;
      fast = quick;
      hold.dataset.step = n;
      titles.forEach((e, i) => e.classList.toggle('is-on', i === TITLE[Math.max(0, n)]));
      dots.forEach((e, i) => e.classList.toggle('is-on', i === Math.max(0, n)));
      note(n === 1 ? (flat() ? 'all' : '') : `s${n}`);
      api?.play(n, quick || calm);
      // the four broken links follow one another; a push goes faster
      if (n >= 2 && n < 5 && !quick && !calm) auto = setTimeout(() => seen() && go(n + 1), (LONG[n] + 1.1) * 1000);
    }
    whenNear(svg, () =>
      import('./story3d.js?v=20261224b')
        .then((m) => {
          api = m.story(svg);
          api.on(words);
          api.play(step, fast || calm);
          svg.dataset.ready = '1';
          if (window.matchMedia('(hover: hover)').matches && !calm) watch();
        })
        .catch(() => {
          // no WebGL2: a still picture
          const { width, height } = svg.viewBox.baseVal;
          svg.innerHTML = `<image href="assets/figures/story.webp" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"/>`;
          svg.dataset.ready = 'still';
          if (step === 1) note('all');
        })
    );
    // pressing the scene plays the step once more
    hold.addEventListener('click', (e) => e.target.closest('.fig-stage') && step >= 0 && !calm && go(step));
    /** The toy looks toward the pointer */
    function watch() {
      let goal = [0, 0];
      const face = [0, 0];
      let raf = 0;
      const follow = () => {
        const gap = goal.map((g, i) => g - face[i]);
        gap.forEach((d, i) => (face[i] += d * 0.12));
        api.gaze(...face);
        raf = Math.hypot(...gap) > 0.004 && seen() ? requestAnimationFrame(follow) : 0;
      };
      const toward = (x, y) => {
        goal = [x, y];
        raf = raf || requestAnimationFrame(follow);
      };
      hold.addEventListener('pointermove', (e) => {
        const r = svg.getBoundingClientRect();
        toward(((e.clientX - r.left) / r.width - 0.5) * 0.9, ((e.clientY - r.top) / r.height - 0.32) * 0.34);
      });
      hold.addEventListener('pointerleave', () => toward(0, 0));
    }
    return {
      stops: LONG.length,
      told: true, // the steps are the story: they stay without motion too
      dwell: (n) => (calm ? 0.5 : [1.7, 5.4, 2.2, 2.4, 3.4, 2.9, 2.4][n]),
      at: () => step,
      step: (n) => go(n),
      finish: () => go(LONG.length - 1, true),
    };
  },
};
