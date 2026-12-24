/**
 * Publications: pictures or a list, and a filter. Nothing jumps: a picture
 * travels from its card to the small picture in its row and back, and the cards
 * that stay glide together when the filter changes.
 */
const GO = 'cubic-bezier(0.3, 0.75, 0.15, 1)';
const PHONE = window.matchMedia('(max-width: 680px)');

export function initPubs({ list, tabs, view, counter, toolbar, calm }) {
  const rows = [...list.querySelectorAll('.pub-row')];
  const art = (row) => row.querySelector('.pub-art');
  const shown = () => rows.filter((r) => !r.classList.contains('is-filtered'));
  const cards = () => list.classList.contains('is-cards');
  const strip = () => cards() && PHONE.matches; // cards side by side, to be swiped
  const near = (r) => r.bottom > -80 && r.top < window.innerHeight + 80 && r.right > -40 && r.left < window.innerWidth + 40;

  /* ── the counter of the strip ── */
  const step = () => {
    const s = shown();
    return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : 1;
  };
  const place = () => Math.min(shown().length - 1, Math.round(list.scrollLeft / Math.max(1, step())));
  const count = () => {
    counter.textContent = `${place() + 1} / ${shown().length}`;
  };
  list.addEventListener('scroll', () => requestAnimationFrame(count), { passive: true });
  document.querySelectorAll('[data-swipe]').forEach((b) => b.addEventListener('click', () => list.scrollBy({ left: step() * +b.dataset.swipe, behavior: calm ? 'auto' : 'smooth' })));

  /* ── the white thumb behind the chosen word ── */
  const thumbs = [
    [tabs, '.filter-indicator'],
    [view, '.pub-view-thumb'],
  ];
  const slide = () =>
    thumbs.forEach(([box, name]) => {
      const on = box.querySelector('[aria-pressed="true"]');
      const thumb = box.querySelector(name);
      if (!on || !thumb) return;
      thumb.style.width = `${on.offsetWidth}px`;
      thumb.style.height = `${on.offsetHeight}px`;
      thumb.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
    });
  const press = (box, btn) => {
    box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    slide();
  };

  /** Make a change, then let everything travel from where it was */
  let busy = [];
  function move(change, whole) {
    busy.forEach((a) => a.finish());
    busy = [];
    const was = new Map(shown().map((r) => [r, (whole ? r : art(r)).getBoundingClientRect()]));
    const bar = toolbar.getBoundingClientRect().top;
    change();
    window.scrollBy({ top: toolbar.getBoundingClientRect().top - bar, behavior: 'instant' });
    count();
    if (calm) return;
    const now = shown().map((r) => [r, (whole ? r : art(r)).getBoundingClientRect()]);
    let n = 0;
    now.forEach(([row, to]) => {
      const from = was.get(row);
      if (!near(to) && !(from && near(from))) return;
      const late = Math.min(n++, 7) * 28;
      const enter = (el, y = 14) => el && busy.push(el.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: late + (whole ? 60 : 150), easing: GO, fill: 'backwards' }));
      const travels = from && near(from) && from.width && to.width;
      if (whole) {
        if (travels) busy.push(row.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }], { duration: 520, easing: GO }));
        else enter(row);
        return;
      }
      [...row.querySelectorAll('.pub-when, .pub-text')].forEach((e) => enter(e));
      const pic = art(row);
      if (!travels) return void enter(pic);
      const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${(from.width / to.width).toFixed(4)})`;
      const opts = { duration: 620, delay: late, easing: GO, fill: 'backwards' };
      if (!strip()) {
        row.style.zIndex = 5;
        pic.style.transformOrigin = '0 0';
        const a = pic.animate([{ transform: start }, { transform: 'none' }], opts);
        a.finished.then(() => (row.style.zIndex = ''), () => {});
        busy.push(a);
        return;
      }
      // the strip cuts off what sticks out, so a copy makes the journey
      const copy = pic.cloneNode(true);
      copy.classList.add('is-flying');
      Object.assign(copy.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` });
      document.body.append(copy);
      pic.style.visibility = 'hidden';
      const a = copy.animate([{ transform: start }, { transform: 'none' }], opts);
      const land = () => {
        pic.style.visibility = '';
        copy.remove();
      };
      a.finished.then(land, land);
      busy.push(a);
    });
  }

  view.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-view]');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    press(view, btn);
    const list2 = btn.dataset.view === 'list';
    // from the list back to the strip: open it at the row that is being read
    const top = shown().find((r) => art(r).getBoundingClientRect().top > toolbar.getBoundingClientRect().bottom - 30);
    move(() => {
      list.classList.toggle('is-cards', !list2);
      counter.parentElement.hidden = list2;
      if (strip()) list.scrollTo({ left: Math.max(0, shown().indexOf(top)) * step(), behavior: 'instant' });
    }, false);
    window.dispatchEvent(new Event('resize'));
  });

  tabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn || btn.getAttribute('aria-pressed') === 'true') return;
    press(tabs, btn);
    move(() => {
      rows.forEach((r) => {
        const on = btn.dataset.filter === 'all' || r.dataset.type === btn.dataset.filter;
        r.classList.toggle('is-filtered', !on);
        r.toggleAttribute('inert', !on);
      });
      list.scrollTo({ left: 0, behavior: 'instant' });
    }, true);
  });

  // pictures move a little, but only while somebody can see them
  if (!calm && 'IntersectionObserver' in window) {
    const eye = new IntersectionObserver((all) => all.forEach((e) => e.target.classList.toggle('is-live', e.isIntersecting && cards())), { threshold: 0.6 });
    rows.forEach((r) => eye.observe(art(r)));
  }
  slide();
  window.addEventListener('resize', () => {
    slide();
    count();
  });
  count();
}
