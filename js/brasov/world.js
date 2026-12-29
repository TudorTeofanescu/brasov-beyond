// The interactive relief of Brasov. mountWorld(el) fills an empty element.
// Places and facts come from data/brasov.js; the ground from relief.js.

import { places as spots, cabins, hikes, bikeTrails } from '../../data/brasov.js';

// A route that shows a place in full takes its entry over.
const taken = new Set([...hikes, ...bikeTrails].map((r) => r.replaces).filter(Boolean));
const places = [...spots.filter((p) => !taken.has(p.id)), ...cabins, ...hikes, ...bikeTrails];
const NOT_FOR_NAV = 'Routes are drawn approximately. Not for navigation.';

const GROUPS = [
  { id: 'all', label: 'Everything', kinds: null },
  { id: 'old-town', label: 'City', kinds: ['oldtown', 'market'], ids: ['pietonala'] },
  { id: 'mountains', label: 'Mountains', kinds: ['mountain'] },
  { id: 'cabins', label: 'Cabins', kinds: ['cabin'] },
  { id: 'hiking', label: 'Hiking', kinds: ['hike', 'walk'], not: ['pietonala'] },
  { id: 'biking', label: 'Biking', kinds: ['bike'] },
  { id: 'ski', label: 'Ski', kinds: ['ski'] },
  { id: 'day-trips', label: 'Day trips', kinds: ['daytrip'] },
  { id: 'arrive', label: 'Arrive', kinds: ['airport'] },
];
const inGroup = (g, p) => !g.kinds || g.ids?.includes(p.id) || (g.kinds.includes(p.kind) && !g.not?.includes(p.id));
const KIND_LABEL = {
  home: 'The apartment', oldtown: 'Old town', market: 'Old town, winter', mountain: 'Mountain',
  ski: 'Ski', walk: 'Walk', daytrip: 'Day trip', airport: 'Arrive',
  cabin: 'Mountain cabin', hike: 'Hiking', bike: 'Mountain biking',
};
// Camera for each view. az: compass bearing the camera stands at, el: height angle, both in degrees. dist in km.
const VIEWS = {
  start: { at: [45.6150, 25.5830], az: 24, el: 15.5, dist: 13.2 },
  startPhone: { at: [45.6100, 25.5890], az: 24, el: 17, dist: 10.6 },
  'old-town': { at: [45.6405, 25.5885], az: 10, el: 40, dist: 4.2 },
  mountains: { at: [45.565, 25.500], az: 22, el: 28, dist: 56 },
  mountainsPhone: { at: [45.565, 25.500], az: 58, el: 27, dist: 52 },
  'day-tripsPhone': { at: [45.490, 25.455], az: 34, el: 46, dist: 72 },
  ski: { at: [45.5845, 25.5560], az: -14, el: 27, dist: 9 },
  cabins: { at: [45.540, 25.470], az: 30, el: 36, dist: 54 },
  cabinsPhone: { at: [45.525, 25.470], az: 42, el: 42, dist: 60 },
  hiking: { at: [45.6000, 25.5950], az: 30, el: 38, dist: 21 },
  biking: { at: [45.6060, 25.5900], az: 28, el: 38, dist: 18 },
  'day-trips': { at: [45.520, 25.455], az: 24, el: 40, dist: 64 },
  arrive: { at: [45.560, 25.540], az: 20, el: 44, dist: 68 },
  'cabin-postavaru': { az: -8, el: 30, dist: 8 },
  'cabin-piatra-mare': { az: 320, el: 34, dist: 9 },
  'cabin-bunloc': { az: 325, el: 32, dist: 7 },
  'cabin-curmatura': { az: 105, el: 36, dist: 11 },
  'cabin-malaiesti': { az: 25, el: 36, dist: 12 },
  'cabin-diham': { az: 30, el: 34, dist: 11 },
  'cabin-omu': { az: 30, el: 32, dist: 15 },
  home: { az: 58, el: 15, dist: 4.4 },
  pietonala: { az: 70, el: 40, dist: 2.6 },
  tampa: { az: 6, el: 20, dist: 5.6 },
  serpentine: { az: 340, el: 30, dist: 3.6 },
  solomon: { az: 25, el: 34, dist: 5 },
  poiana: { az: -12, el: 25, dist: 8 },
  postavaru: { az: -20, el: 24, dist: 11 },
  'piatra-mare': { az: 330, el: 26, dist: 14 },
  'seven-ladders': { az: 330, el: 34, dist: 7 },
  'piatra-craiului': { az: 60, el: 24, dist: 19 },
  bran: { az: 20, el: 30, dist: 4.4 },
  rasnov: { az: 30, el: 30, dist: 4.4 },
  peles: { az: 40, el: 32, dist: 5 },
  'airport-otopeni': { az: 15, el: 38, dist: 24 },
  oldtown: { az: 5, el: 38, dist: 2.7 },
  fallback: { az: 20, el: 34, dist: 8 },
};
// Which labels win when they would overlap.
const PRIORITY = ['home', 'poiana', 'tampa', 'council-square', 'bran', 'postavaru', 'peles', 'pietonala', 'piatra-craiului', 'rasnov',
  'black-church', 'piatra-mare', 'airport-brasov', 'christmas-market', 'solomon', 'schei', 'bastions', 'airport-otopeni', 'seven-ladders',
  'racadau-poiana', 'poiana-peak', 'seven-ladders-cabin', 'zarnesti-loop', 'tampa-racadau', 'bike-park', 'racadau-bike'];
// Otopeni lies far beyond the model: its pin stands where the road leaves the southern edge.
const PIN_AT = { 'airport-otopeni': [45.345, 25.565] };

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((k) => k != null));
  return n;
};
const minutes = (m) => (m < 90 ? `${m} min` : `${String(Math.round((m / 60) * 2) / 2).replace('.5', '½')} h`);
const metres = (m) => `${m.toLocaleString('en-GB')} m`;
const isRoute = (p) => !!p.path;
const factText = (f) => (f.approx && !/about|some |;/.test(f.value) ? `about ${f.value}` : f.value);

/** Places carry their facts; cabins and routes have fields of their own. */
function factsOf(p) {
  if (p.facts) return p.facts;
  const f = (label, value, approx = false) => (value == null ? null : { label, value, approx });
  if (p.kind === 'cabin') {
    return [f('Altitude', metres(p.altitude), true), f('Mountains', p.massif), f('Meals', p.meals ?? 'not confirmed'), f('Overnight', p.overnight), f('Open?', p.status)].filter(Boolean);
  }
  return [f('From', p.start), f('To', p.end), f('Length', p.lengthKm && `${p.lengthKm} km`, p.lengthApprox), f('Climb', p.ascentM && metres(p.ascentM), true),
    f('Descent', p.descentM > 60 ? metres(p.descentM) : null, true), f('Time', p.time), f('Difficulty', p.difficulty), f('Trail mark', p.marking),
    p.kind === 'bike' ? f('Lift', p.liftServed ? 'yes, in the bike season' : 'no') : null, f('Season', p.season)].filter(Boolean);
}
const line = (cls, strong, text) => h('p', { class: `world__notice ${cls}` }, h('strong', {}, `${strong} `), text);

function details(p, { heading = 'h3' } = {}) {
  const facts = h('dl', { class: 'world__facts' });
  const row = (k, v) => facts.append(h('div', {}, h('dt', {}, k), h('dd', {}, v)));
  factsOf(p).forEach((f) => row(f.label, factText(f)));
  const travel = [];
  if (p.walkMinutes) travel.push(`about ${minutes(p.walkMinutes)} on foot`);
  if (p.driveMinutes) travel.push(`about ${minutes(p.driveMinutes)} by car`);
  return [
    h('p', { class: 'world__kind' }, KIND_LABEL[p.kind]),
    h(heading, { class: 'world__name', tabindex: '-1' }, p.name),
    h('p', { class: 'world__blurb' }, p.blurb),
    p.kind === 'bike' ? line('world__inwinter', 'Summer only.', 'In winter these trails lie under snow. Plan them for a summer stay.') : null,
    p.winter ? line('world__inwinter', p.winter.advised === false ? 'Not advised in snow.' : 'In winter.', p.winter.text || p.winter) : null,
    p.notice ? line('', 'Good to know.', p.notice) : null,
    travel.length ? h('div', { class: 'world__travel' },
      h('p', { class: 'world__label' }, 'Getting there'),
      h('p', { class: 'world__time' }, travel.join(', ')),
      h('p', { class: 'world__small' }, `${p.distanceFromHomeKm} km from the apartment in a straight line. ${p.travelNote || ''}`)) : null,
    facts,
    isRoute(p) ? h('p', { class: 'world__small' }, NOT_FOR_NAV) : null,
    h('button', { class: 'btn btn--solid world__ask', type: 'button', onclick: () => ask(p) }, p.kind === 'home' ? 'Request your stay' : 'Add to my request'),
    p.kind === 'home' ? null : h('p', { class: 'world__small world__source' }, `Source: ${new URL(p.source).hostname.replace('www.', '')}`),
  ].filter(Boolean);
}
const ask = (p) => window.dispatchEvent(new CustomEvent('c11:request-stay', { detail: { interest: p.interest } }));

// ---------------------------------------------------------------------------
export function mountWorld(el) {
  // In a box with its own height the map fills it; otherwise it brings its own height.
  const fill = el.clientHeight > 0;
  const root = h('div', { class: fill ? 'world world--fill' : 'world' });
  el.append(root);
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) throw new Error('WebGL unavailable');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return mountMap(root);
  } catch {
    return mountList(root);
  }
}

/** The same places as a quiet printed list, for browsers without WebGL. */
function mountList(root) {
  root.classList.add('world--list');
  root.replaceChildren();
  const groups = [{ id: 'home', label: 'Home', kinds: ['home'] }, ...GROUPS.slice(1)];
  for (const g of groups) {
    root.append(h('section', { class: 'world__group' }, h('h3', { class: 'world__grouptitle' }, g.label),
      g.kinds.some((k) => k === 'hike' || k === 'bike') ? h('p', { class: 'world__small world__groupnote' }, 'Figures are for one way unless stated. Follow the trail marks and a proper map.') : null,
      h('div', { class: 'world__articles' }, ...places.filter((p) => inGroup(g, p)).map((p) => h('article', {}, ...details(p, { heading: 'h4' }))))));
  }
  return { dispose() { root.remove(); } };
}

function mountMap(root) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = () => root.clientWidth < 760;
  let season = 'winter', evening = 1, group = GROUPS[0], selected = null, engine = null, dead = false;

  // --- interface ------------------------------------------------------------
  const canvas = h('canvas', { class: 'world__canvas', tabindex: '0', role: 'img',
    'aria-label': 'Relief model of Brașov and the mountains around it. Arrow keys turn it, plus and minus zoom. Every place is also in the list.' });
  const pins = h('div', { class: 'world__pins' });
  const hint = h('p', { class: 'world__hint', 'aria-hidden': 'true' });
  const loading = h('p', { class: 'world__loading', role: 'status' }, 'Shaping the mountains');
  const needle = h('span', { class: 'world__needle', 'aria-hidden': 'true' }, 'N');
  const card = h('section', { class: 'world__card', 'aria-label': 'Place details', hidden: true });
  const chips = h('div', { class: 'world__chips', role: 'group', 'aria-label': 'Show on the map' },
    ...GROUPS.map((g) => h('button', { type: 'button', class: 'world__chip', 'data-group': g.id, 'aria-pressed': String(g === group), onclick: () => setGroup(g) }, g.label)));
  const seasonBtns = ['winter', 'summer'].map((s) => h('button', { type: 'button', class: 'world__chip', 'data-season': s, 'aria-pressed': String(s === season), onclick: () => setSeason(s) }, s === 'winter' ? 'Winter' : 'Summer'));
  const list = h('ul', { class: 'world__list', 'aria-label': 'Places' });
  const items = new Map(places.map((p) => {
    const time = p.kind === 'cabin' ? metres(p.altitude) : isRoute(p) ? (p.liftServed ? 'by lift' : `${p.lengthApprox ? 'about ' : ''}${p.lengthKm} km`) : p.kind === 'home' ? 'Home' : p.walkMinutes && p.walkMinutes <= 40 ? `${p.walkMinutes} min walk` : `${minutes(p.driveMinutes)} by car`;
    const b = h('button', { type: 'button', class: 'world__item', 'data-id': p.id, 'data-kind': p.kind, onclick: (e) => select(p, e.currentTarget) },
      h('span', {}, p.name), h('small', {}, time, p.kind === 'bike' ? h('i', { class: 'world__inwinter' }, ', summer') : p.winter?.advised === false ? h('i', { class: 'world__inwinter' }, ', not in snow') : null));
    const li = h('li', {}, b); list.append(li);
    return [p.id, { li, b }];
  }));
  const labels = new Map(places.map((p) => {
    const b = h('button', { type: 'button', class: `world__pin world__pin--${p.kind}`, tabindex: '-1', 'data-id': p.id, onclick: () => select(p, canvas) }, p.name);
    pins.append(b);
    return [p.id, b];
  }));
  const note = h('p', { class: 'world__note', role: 'status', hidden: true });
  const stage = h('div', { class: 'world__stage' }, canvas, pins, loading, hint, needle, note, card);
  root.append(
    h('div', { class: 'world__bar' }, chips, h('div', { class: 'world__chips world__seasons', role: 'group', 'aria-label': 'Season' }, ...seasonBtns)),
    stage, list,
    h('p', { class: 'world__caption' }, 'Illustrative relief, not to scale. Travel times are approximate. ' + NOT_FOR_NAV + ' ',
      h('span', {}, 'Elevation: EU-DEM, produced using Copernicus data and information funded by the European Union; SRTM courtesy of the U.S. Geological Survey.')),
  );

  const visible = (p) => p.kind === 'home' || inGroup(group, p);
  // With everything on, routes are quiet lines without pins of their own.
  const pinned = (p) => visible(p) && !(isRoute(p) && !group.kinds);
  /** 0 hidden, 1 quiet, 2 plain. The chosen route is drawn strongly by the engine. */
  function routeState(r) {
    if (selected?.routes) return selected.routes.includes(r.id) ? 2 : group.id === 'cabins' || !group.kinds ? 1 : 0;
    if (group.id === 'hiking' || group.id === 'biking') return visible(r) ? (selected && isRoute(selected) ? 1 : 2) : 0;
    if (selected && isRoute(selected)) return 0;
    return group.id === 'cabins' ? (r.kind === 'hike' ? 1 : 0) : group.kinds ? 0 : 1;
  }
  function tellRoutes() {
    const bikes = group.id === 'biking' || selected?.kind === 'bike', on = bikes || group.id === 'hiking' || (selected && isRoute(selected));
    note.hidden = !on;
    if (on) note.replaceChildren(...[bikes && season === 'winter' ? h('strong', {}, 'Bike trails are for summer. ') : null, NOT_FOR_NAV].filter(Boolean));
  }
  function setGroup(g) {
    group = g;
    chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.group === g.id)));
    places.forEach((p) => { items.get(p.id).li.hidden = !visible(p); });
    const chip = chips.querySelector('[aria-pressed="true"]');
    chips.scrollTo({ left: chip.offsetLeft - chips.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2 });
    list.scrollTo({ left: 0, top: 0 });
    close(false);
    tellRoutes();
    engine?.show(g.id === 'all' ? 'start' : g.id);
  }
  function setSeason(s) {
    season = s;
    seasonBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.season === s)));
    root.classList.toggle('world--winter', s === 'winter');
    tellRoutes();
    engine?.setSeason(s);
  }
  root.classList.add('world--winter');
  let opener = null;
  function select(p, from) {
    selected = p; opener = from;
    if (!visible(p)) setGroup(GROUPS[0]), (selected = p);
    items.forEach((it, id) => { if (id === p.id) it.b.setAttribute('aria-current', 'true'); else it.b.removeAttribute('aria-current'); });
    card.replaceChildren(h('button', { type: 'button', class: 'world__close', 'aria-label': 'Close', onclick: () => close(true) }), h('div', { class: 'world__cardbody' }, ...details(p)));
    card.hidden = false; card.dataset.id = p.id;
    root.classList.add('world--open');
    requestAnimationFrame(() => card.classList.add('is-open'));
    card.querySelector('.world__name').focus({ preventScroll: true });
    const li = items.get(p.id).li;
    if (phone()) {
      list.scrollTo({ left: li.offsetLeft - 16, behavior: still.matches ? 'auto' : 'smooth' });
      const r = stage.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
    } else if (li.offsetTop < list.scrollTop || li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop - 60;
    tellRoutes();
    engine?.go(p);
  }
  function close(back) {
    if (!selected) return;
    selected = null;
    card.classList.remove('is-open'); card.hidden = true;
    root.classList.remove('world--open');
    items.forEach((it) => it.b.removeAttribute('aria-current'));
    tellRoutes();
    engine?.release();
    if (back) opener?.focus({ preventScroll: true });
  }
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && selected) { e.stopPropagation(); close(true); } });

  let hintTimer;
  const showHint = (t) => { hint.textContent = t; hint.classList.add('is-on'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.remove('is-on'), 1800); };

  const onTime = (e) => { evening = Math.min(1, Math.max(0, Number(e.detail?.value) || 0)); engine?.setEvening(evening); };
  window.addEventListener('c11:time-of-day', onTime);

  // --- start the 3D part only when it is close to view -----------------------
  const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); start(); } }, { rootMargin: '500px' });
  near.observe(stage);
  async function start() {
    try {
      const { createEngine } = await import('./engine.js');
      if (dead) return;
      await new Promise((r) => setTimeout(r, 30)); // let the loading line paint
      engine = createEngine({
        canvas, stage, labels, places, views: VIEWS, priority: PRIORITY, pinAt: PIN_AT, touch, still, phone, needle, showHint,
        isPinned: pinned, routeState, onPick: (p) => select(p, canvas), onLost: fallback,
        season, evening,
        listBox: () => (list.offsetHeight ? [0, list.offsetTop - stage.offsetTop, list.offsetLeft + list.offsetWidth + 4, stage.offsetHeight] : null),
      });
      loading.remove();
      stage.classList.add('is-ready');
      if (selected) engine.go(selected); 
      else if (group !== GROUPS[0]) engine.show(group.id);
    } catch (err) {
      console.warn('World map: showing the list instead.', err);
      fallback();
    }
  }
  function fallback() { if (dead) return; teardown(); mountList(root); }
  function teardown() {
    near.disconnect(); clearTimeout(hintTimer);
    window.removeEventListener('c11:time-of-day', onTime);
    engine?.dispose(); engine = null;
  }
  return { dispose() { dead = true; teardown(); root.remove(); } };
}
