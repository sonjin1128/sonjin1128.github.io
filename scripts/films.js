/**
 * The robot films. A film is fetched when the reader comes near, plays once
 * while it is on the screen, rests when it is not, and can be pressed: play,
 * pause, again. Phones get the smaller file. Without motion, or when the reader
 * saves data, it waits for a press.
 */
import { reducedMotion } from './motion.js?v=20261229a';
import { whenNear } from './draw.js?v=20261229a';

export function initFilms(root = document) {
  root.querySelectorAll('.film').forEach((film) => {
    const video = film.querySelector('video');
    const button = film.querySelector('.film-button');
    const line = film.querySelector('.film-line');
    const calm = reducedMotion || navigator.connection?.saveData;
    let hand = calm; // the reader decides: started or stopped by a press
    let seen = false;
    const load = () => {
      if (video.src) return;
      const wide = video.clientWidth * Math.min(2, window.devicePixelRatio || 1) > 900;
      video.src = `assets/films/${film.dataset.film}-${wide ? 1080 : 720}.mp4`;
      video.preload = 'auto';
    };
    const say = () => {
      const now = video.ended ? 'again' : video.paused ? 'play' : 'pause';
      film.dataset.now = now;
      button.setAttribute('aria-label', { again: 'Play the film again', play: 'Play the film', pause: 'Pause the film' }[now]);
    };
    const play = () => {
      load();
      video.play().catch(say); // a phone that saves power may refuse: the button stays
    };
    const tick = () => {
      line.style.transform = `scaleX(${video.duration ? video.currentTime / video.duration : 0})`;
      if (!video.paused) requestAnimationFrame(tick);
    };
    ['play', 'pause', 'ended'].forEach((e) => video.addEventListener(e, say));
    // some servers cannot send a film in pieces, which some phones insist on: then it is fetched whole, once
    video.addEventListener(
      'error',
      async () => {
        try {
          const whole = await (await fetch(video.src)).blob();
          video.src = URL.createObjectURL(whole);
          if (seen && !calm) play();
        } catch {
          say();
        }
      },
      { once: true }
    );
    video.addEventListener('play', tick);
    const press = () => {
      hand = true;
      if (video.paused) play();
      else video.pause();
    };
    button.addEventListener('click', press);
    video.addEventListener('click', press);
    if (!calm) whenNear(film, load);
    new IntersectionObserver(
      ([e]) => {
        const on = e.intersectionRatio > 0.55;
        if (on === seen) return;
        seen = on;
        if (on && !hand && !video.ended) play();
        if (!on && e.intersectionRatio < 0.5 && !video.paused) {
          video.pause();
          hand = false; // it goes on by itself when the reader is back
        }
      },
      { threshold: [0, 0.2, 0.4, 0.56, 0.8] }
    ).observe(film.querySelector('.film-box'));
    say();
  });
}
