// Bar, menu, progress hairline, settling-in motion. Routing is in views.js.
import { onView } from './views.js';
import { S } from './strings.js';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n) => Math.min(1, Math.max(0, n));

export function initNav() {
  const bar = document.getElementById('bar');
  const progress = document.getElementById('progress');
  const hero = document.querySelector('.hero'); // the opening of Stays
  const copy = hero.querySelector('.hero__copy');
  const name = hero.querySelector('.name');
  const dusk = document.querySelector('.dusk');
  const menu = document.getElementById('menu');

  // Scroll state
  let queued = false;
  const update = () => {
    queued = false;
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    const tall = hero.offsetHeight; // 0 when another view is open
    const into = -hero.getBoundingClientRect().top; // how far we have scrolled through it
    bar.classList.toggle('is-solid', !menu.hidden || !tall || into > tall - innerHeight * 0.4);
    if (!tall || into > tall) return;
    // The name is gone before it reaches the links in the bar.
    const top = name.getBoundingClientRect().top + into;
    const reach = Math.max(1, Math.min(innerHeight * 0.3, top - bar.offsetHeight - 12));
    const seen = clamp((top - into - bar.offsetHeight - 12) / reach);
    copy.style.opacity = seen.toFixed(3);
    copy.style.visibility = seen ? '' : 'hidden';
    if (dusk?.isConnected) dusk.style.setProperty('--p', clamp(into / Math.max(1, tall - innerHeight)).toFixed(3));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);

  // Menu
  const button = document.getElementById('menu-button');
  const behind = [document.querySelector('main'), document.querySelector('.foot')];
  const setMenu = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? S.close : S.menu;
    document.body.classList.toggle('is-locked', open);
    behind.forEach((n) => { n.inert = open; });
    update();
  };
  button.addEventListener('click', () => setMenu(menu.hidden));
  // Unlock before the browser follows the link.
  document.addEventListener('click', (e) => {
    if (!menu.hidden && e.target.closest('a[href^="#"], a[data-view-link]')) setMenu(false);
  }, true);
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setMenu(false); button.focus(); }
  });
  matchMedia('(min-width: 1081px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  // Which view is open
  const skip = document.querySelector('.skip');
  onView((view) => {
    document.querySelectorAll('[data-view-link]').forEach((a) => {
      if (a.dataset.viewLink === view.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    skip.href = `#${view.sections[view.id === 'home' ? 1 : 0]}`;
    queue();
  });
  update();

  // Content below the first screen rests 28px low and settles. Never hidden.
  if (!reduced.matches) {
    const items = document.querySelectorAll('.head, .room__text, .exp, .host li, .facts div, .foot__name');
    const settle = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); settle.unobserve(e.target); }
    }, { rootMargin: '0px 0px -6% 0px' });
    items.forEach((n) => { n.classList.add('settle'); settle.observe(n); });
  }
}
