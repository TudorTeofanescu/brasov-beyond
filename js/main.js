// Page shell: renders the lists, opens the view the hash asks for (the views
// and their sections are listed in data/content.js), wires the interface, then mounts each 3D
// feature when its section comes within 600px. A feature that is missing or
// fails leaves the designed fallback in place.
import './ui/lang.js';
import { render } from './ui/render.js';
import { initViews, scrollToSection } from './ui/views.js';
import { initNav } from './ui/nav.js';
import { initTime, currentTime } from './ui/time.js';
import { initMedia } from './ui/media.js';
import { initPanos } from './ui/pano.js';
import { initRequest } from './ui/request.js';
import { initEvents } from './ui/events.js';

render();
initViews();
initTime();
initNav();
initRequest();
initMedia();
initPanos();
initEvents();

let wantedRoom = null;

const FEATURES = {
  hero: {
    load: () => import('./hero/flight.js'),
    mount: (m, el) => m.mountHero(el, { scroller: el.closest('[data-scroller]') }),
  },
  viewer: {
    load: () => import('./apartment/viewer.js'),
    mount: (m, el) => m.mountViewer(el, { startRoom: wantedRoom || 'living' }),
  },
  world: {
    load: () => import('./brasov/world.js'),
    mount: (m, el) => m.mountWorld(el),
  },
};

const state = {}; // name -> 'loading' | 'mounted' | 'failed'
const handles = {};

// Keep our picture up until the feature has put something on screen.
function reveal(stage, el) {
  const show = () => stage.classList.add('is-live');
  if (el.childElementCount) { requestAnimationFrame(() => requestAnimationFrame(show)); return; }
  const mo = new MutationObserver(() => { if (el.childElementCount) { mo.disconnect(); show(); } });
  mo.observe(el, { childList: true });
}

async function mount(el) {
  const name = el.dataset.mount;
  if (state[name]) return;
  state[name] = 'loading';
  const stage = el.closest('[data-stage]');
  try {
    const feature = FEATURES[name];
    handles[name] = await feature.mount(await feature.load(), el);
    state[name] = 'mounted';
    reveal(stage, el);
    // Events fired while the module was still loading.
    const { value, touched } = currentTime();
    if (touched) dispatchEvent(new CustomEvent('c11:time-of-day', { detail: { value, replay: true } }));
    if (name === 'viewer' && wantedRoom) {
      dispatchEvent(new CustomEvent('c11:enter-room', { detail: { roomId: wantedRoom, replay: true } }));
    }
  } catch (err) {
    state[name] = 'failed';
    const status = stage.querySelector('[data-status]');
    if (status) status.textContent = status.dataset.failed;
    console.warn(`[carpenului] "${name}" did not load; showing the fallback.`, err?.message || err);
  }
}

// A mount inside a hidden view has no box, so it waits here until its view opens.
const mounts = document.querySelectorAll('[data-mount]');
const nearby = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { nearby.unobserve(e.target); mount(e.target); }
}, { rootMargin: '600px 0px' });
mounts.forEach((el) => nearby.observe(el));

// Anyone may ask for a room, from any view. This listener is registered before
// the viewer's own, so the viewer is on screen by the time it hears the event.
addEventListener('c11:enter-room', (e) => {
  if (!e.detail?.roomId) return;
  wantedRoom = e.detail.roomId;
  if (e.detail.replay) return;
  const viewer = document.querySelector('[data-mount="viewer"]');
  scrollToSection('apartment', viewer.closest('[data-stage]'));
  mount(viewer);
});
document.getElementById('rooms-list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-enter]');
  if (!b) return;
  dispatchEvent(new CustomEvent('c11:enter-room', { detail: { roomId: b.dataset.enter } }));
});
