// The router. One page, several views; only one view's sections are shown at a
// time. Which section belongs to which view is decided in data/content.js.
import { views, shared, BRAND } from '../../data/content.js';

const main = document.querySelector('main');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const watchers = [];
const places = new Map(); // hash -> { view, y }, so Back returns to the same spot
let current = views[0];
let lastHash = location.hash;
let viaLink = false; // a link was followed, as opposed to Back or Forward
let handled = null; // a hash we set ourselves and have already scrolled to

export const currentView = () => current;
export const onView = (fn) => { watchers.push(fn); fn(current); };

const sectionOf = (el) => [...main.children].find((s) => s.contains(el));

function resolve(hash) {
  let el = null;
  try { el = document.getElementById(decodeURIComponent(hash.replace(/^#/, ''))); } catch { /* malformed hash */ }
  const section = el && sectionOf(el);
  if (!section) return null;
  const has = (v) => v.sections.includes(section.id);
  const view = has(current) ? current : views.find(has) || current; // shared sections stay in this view
  return { el, section, view };
}

function show(view) {
  current = view;
  const listed = new Set(views.flatMap((v) => v.sections));
  for (const s of main.children) s.hidden = listed.has(s.id) && !view.sections.includes(s.id);
  document.documentElement.dataset.view = view.id;
  document.title = view.title ? `${view.title} · ${BRAND}` : BRAND;
  watchers.forEach((fn) => fn(view));
}

function scrollToPlace({ el, section, view }, behavior) {
  if (el === section && view.sections[0] === section.id) scrollTo({ top: 0, behavior });
  else el.scrollIntoView({ block: 'start', behavior });
}

function focusHeading(node) {
  const heading = node.querySelector('h1, h2, h3') || sectionOf(node).querySelector('h1, h2, h3') || node;
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function go(place, y) {
  const changed = place.view !== current;
  if (changed) show(place.view);
  if (y != null) scrollTo({ top: y, behavior: 'instant' });
  else scrollToPlace(place, changed || reduced.matches ? 'instant' : 'smooth');
  if (changed) focusHeading(place.el);
}

const remember = (hash) => places.set(hash || '', { view: current, y: scrollY });

/** Open the right view and go to a section, or to a node inside it. */
export function scrollToSection(id, node) {
  const place = resolve(id);
  if (!place) return;
  if (node) place.el = node;
  if (location.hash !== `#${id}`) {
    remember(location.hash);
    handled = `#${id}`;
    location.hash = id;
  }
  go(place);
}

export function initViews() {
  // The page follows the order of the lists.
  for (const id of new Set([...views.flatMap((v) => v.sections), ...shared])) {
    const section = document.getElementById(id);
    if (section) main.append(section);
    else console.warn(`[carpenului] views: no section "${id}"`);
  }

  // We restore positions ourselves: the browser cannot, across views.
  const restoration = (v) => { try { history.scrollRestoration = v; } catch { /* not allowed here */ } };
  restoration('manual');
  addEventListener('pagehide', () => restoration('auto'));
  addEventListener('pageshow', () => restoration('manual'));

  addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    viaLink = a.hash !== location.hash;
    if (viaLink) remember(location.hash);
  }, true);

  addEventListener('hashchange', () => {
    const hash = location.hash;
    const back = !viaLink && hash !== handled;
    if (back) remember(lastHash);
    const seen = back && places.get(hash);
    const skip = hash === handled;
    lastHash = hash;
    viaLink = false;
    handled = null;
    if (skip) return;
    const place = resolve(hash || '#top');
    if (place) go(seen ? { ...place, view: seen.view } : place, seen ? seen.y : null);
  });

  // First visit
  const first = resolve(location.hash);
  show(first ? first.view : current);
  if (first) {
    let moved = false;
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => { moved = true; }, { once: true, passive: true });
    const settle = () => { if (!moved && location.hash === lastHash) scrollToPlace({ ...first, view: current }, 'instant'); };
    settle();
    // Late fonts change heights above the target: correct once, unless the visitor has moved.
    document.fonts?.ready.then(settle);
    addEventListener('load', settle, { once: true });
  }
}
