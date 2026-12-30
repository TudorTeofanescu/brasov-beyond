// The router. One page, several views; only one view's sections are shown at a
// time. Which section belongs to which view is decided in data/content.js; the
// map belongs to two, Home and The City, and is the same element in both.
// Every view also has a page of its own (stays.html and so on, written by
// tools/build-pages.mjs), which opens straight into it. Moving between views
// never reloads: the address is changed to the other page's instead. Old
// addresses such as #stays or #rooms work from every page.
// Moving between views stays in the page's language; the EN | RO links follow the view.
import { views, shared, pages } from '../../data/content.js';
import { LANG, HOME, homeOf } from './site.js';

const main = document.querySelector('main');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const watchers = [];
const places = new Map(); // address -> { view, y }, so Back returns to the same spot

// Which view an address without a hash stands for.
const byId = (id) => views.find((v) => v.id === id);
const own = byId(document.documentElement.dataset.view) || views[0]; // the page we were loaded as
// Preview frames only allow hashes; there the address keeps its file name.
const paths = location.protocol.startsWith('http') && !/claude/.test(location.hostname);
// Vercel serves stays.html as /stays; a plain local server needs the ending.
const ending = /^(localhost|127\.|\[::1\])/.test(location.hostname) || /\.html$/.test(location.pathname) ? '.html' : '';
const nameOf = (view) => pages[view.id].path && pages[view.id].path + ending;
const pathOf = (view) => (!paths ? location.pathname : HOME + nameOf(view));
const viewAt = (pathname) => (paths && views.find((v) => pathOf(v) === pathname)) || own;

let current = own;
let here = ''; // the address we have already shown

const address = () => location.pathname + location.hash;
/** The address of a place. A view's own first section needs no hash. */
const addressOf = ({ el, view }) => pathOf(view) + (paths && el.id === view.sections[0] ? '' : `#${el.id}`);

export const currentView = () => current;
export const onView = (fn) => { watchers.push(fn); fn(current); };

const sectionOf = (el) => [...main.children].find((s) => s.contains(el));

/** A hash or an id -> the node, its section and the view to show it in: `from`
 *  if the section stands there (or in no view of its own), else `under`, the view
 *  the link is listed in, else the first view that has it. */
function resolve(hash, from = current, under) {
  let el = null;
  try { el = document.getElementById(decodeURIComponent(hash.replace(/^#/, ''))); } catch { /* malformed hash */ }
  const section = el && sectionOf(el);
  if (!section) return null;
  const has = (v) => v.sections.includes(section.id);
  const view = [from, under].find((v) => v && has(v)) || views.find(has) || from;
  return { el, section, view };
}

/** Put this view's sections in the order of its list, the shared ones last. A
 *  section moves only if it stands before the one it should follow: moving
 *  resets scroll positions inside it. With the order index.html has now, nothing moves. */
function arrange(view) {
  let last = null;
  for (const id of [...view.sections, ...shared]) {
    const section = document.getElementById(id);
    if (!section) { console.warn(`[carpenului] views: no section "${id}"`); continue; }
    if (last && !(last.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING)) last.after(section);
    last = section;
  }
}

function show(view) {
  current = view;
  arrange(view);
  const listed = new Set(views.flatMap((v) => v.sections));
  for (const s of main.children) s.hidden = listed.has(s.id) && !view.sections.includes(s.id);
  document.documentElement.dataset.view = view.id;
  document.title = pages[view.id].title;
  // The same view in the other language. js/ui/lang.js adds the hash.
  if (paths) document.querySelectorAll('a[data-lang]').forEach((a) => { if (a.dataset.lang !== LANG) a.href = homeOf(a.dataset.lang) + nameOf(view); });
  watchers.forEach((fn) => fn(view));
}

function scrollToPlace({ el, section, view }, behavior) {
  if (el === section && view.sections[0] === section.id) scrollTo({ top: 0, behavior });
  else el.scrollIntoView({ block: 'start', behavior });
}

function focusHeading(node) {
  const heading = node.querySelector('h1') || node.querySelector('h2, h3') || sectionOf(node).querySelector('h1, h2, h3') || node;
  if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function go(place, y) {
  const changed = place.view !== current;
  if (changed) show(place.view);
  const move = (behavior) => (y != null ? scrollTo({ top: y, behavior: 'instant' }) : scrollToPlace(place, behavior));
  if (changed || y != null) {
    move('instant');
    // A smooth scroll that was still running can push us on for a frame: settle again.
    requestAnimationFrame(() => { if (place.view === current) move('instant'); });
  } else move(reduced.matches ? 'instant' : 'smooth');
  if (changed) focusHeading(place.el);
}

const remember = (at) => places.set(at, { view: current, y: scrollY });

/** Follow a link: new history entry, then the move itself. */
function follow(place, focus) {
  const next = addressOf(place);
  if (next !== address()) {
    remember(here);
    here = next;
    if (paths) history.pushState(null, '', next);
    else location.hash = place.el.id; // the hashchange that follows finds it already shown
  }
  const changed = place.view !== current;
  go(place);
  if (focus && !changed) focusHeading(place.el);
}

/** Open the right view and go to a section, or to a node inside it. */
export function scrollToSection(id, node) {
  const place = resolve(id);
  if (!place) return;
  follow(place);
  if (node) go({ ...place, el: node });
}

// The address changed under us: Back, Forward, or a hash typed by hand.
function arrive() {
  const at = address();
  if (at === here) return;
  remember(here);
  here = at;
  const seen = places.get(at);
  const from = paths ? viewAt(location.pathname) : current; // /city#brasov and /city#request are shown in The City
  const place = resolve(location.hash || viewAt(location.pathname).sections[0], from);
  if (!place) return;
  go(seen ? { ...place, view: seen.view } : place, seen ? seen.y : null);
  tidy(place);
}

// /stays#seasons shows The City, so call it /city#seasons.
function tidy(place) {
  if (!paths) return;
  const proper = addressOf({ ...place, view: current });
  if (proper !== address()) history.replaceState(null, '', proper);
  here = proper;
}

export function initViews() {
  // We restore positions ourselves: the browser cannot, across views.
  const restoration = (v) => { try { history.scrollRestoration = v; } catch { /* not allowed here */ } };
  restoration('manual');
  addEventListener('pagehide', () => restoration('auto'));
  addEventListener('pageshow', () => restoration('manual'));

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"], a[data-view-link]');
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    const place = resolve(a.dataset.viewLink ? byId(a.dataset.viewLink).sections[0] : a.hash, current, byId(a.dataset.under));
    if (!place) return;
    e.preventDefault();
    follow(place, true);
  });
  addEventListener('popstate', arrive);
  addEventListener('hashchange', arrive);

  // First visit
  const first = location.hash ? resolve(location.hash) : null;
  show(first ? first.view : own);
  here = address();
  if (first) {
    tidy(first);
    const at = here;
    let moved = false;
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(type, () => { moved = true; }, { once: true, passive: true });
    const settle = () => { if (!moved && address() === at) scrollToPlace({ ...first, view: current }, 'instant'); };
    settle();
    // Late fonts change heights above the target: correct once, unless the visitor has moved.
    document.fonts?.ready.then(settle);
    addEventListener('load', settle, { once: true });
  }
}
