// The interactive relief of Brasov. mountWorld(el) fills an empty element.
// Places and facts come from data/brasov.js; the ground from relief.js.

import { places as spots, cabins, hikes, bikeTrails, neighbourhood, homeBlock, access, arriving } from '../../data/brasov.js';
import { KINDS, SUBS, glyph } from './nearby.js';

// A route that shows a place in full takes its entry over.
const taken = new Set([...hikes, ...bikeTrails].map((r) => r.replaces).filter(Boolean));
// Home first, then the two short walks from its door, then the rest.
const lead = (p) => (p.kind === 'home' ? 0 : p.short ? 1 : 2);
const places = [...spots.filter((p) => !taken.has(p.id)), ...cabins, ...hikes, ...bikeTrails].sort((a, b) => lead(a) - lead(b));
const SHORT = hikes.filter((p) => p.short).map((p) => p.id);
const roadIds = new Set(access.map((p) => p.id)), isRoad = (p) => roadIds.has(p.id);
const nearIds = new Set(neighbourhood.map((p) => p.id)), isNearby = (p) => nearIds.has(p.id);
const CHECKED = 'Places checked on 29 December 2026. Businesses change; confirm before you go.';
const NOT_FOR_NAV = 'Routes are drawn approximately. Not for navigation.';

const GROUPS = [
  { id: 'all', label: 'Everything', kinds: null },
  { id: 'old-town', label: 'City', kinds: ['oldtown', 'market'], ids: ['pietonala'] },
  { id: 'neighbourhood', label: 'Neighbourhood', kinds: Object.keys(KINDS), ids: SHORT },
  { id: 'mountains', label: 'Mountains', kinds: ['mountain'] },
  { id: 'cabins', label: 'Cabins', kinds: ['cabin'] },
  { id: 'hiking', label: 'Hiking', kinds: ['hike', 'walk'], not: ['pietonala'] },
  { id: 'biking', label: 'Biking', kinds: ['bike'] },
  { id: 'ski', label: 'Ski', kinds: ['ski'] },
  { id: 'day-trips', label: 'Day trips', kinds: ['daytrip'] },
  { id: 'arrive', label: 'Getting here', kinds: ['arrival', 'bus', 'regional', 'airport'] },
];
const inGroup = (g, p) => !g.kinds || g.ids?.includes(p.id) || (g.kinds.includes(p.kind) && !g.not?.includes(p.id));
const KIND_LABEL = {
  home: 'The apartment', oldtown: 'Old town', market: 'Old town, winter', mountain: 'Mountain',
  ski: 'Ski', walk: 'Walk', daytrip: 'Day trip', airport: 'Arrive',
  shop: 'Shop', fair: 'Market', pharmacy: 'Pharmacy', sport: 'Sport', church: 'Church', cross: 'Wayside cross (troiță)', park: 'Park', play: 'Playground', school: 'School', stop: 'Bus and trolleybus stop', trail: 'Trail head',
  arrival: 'Getting here, by car', bus: 'Getting here, by bus', regional: 'Road to the region',
  schei: 'Șchei', racadau: 'Răcădău', cabin: 'Mountain cabin', hike: 'Hiking', bike: 'Mountain biking',
};
// Camera for each view. az: compass bearing the camera stands at, el: height angle, both in degrees. dist in km.
const QUARTERS = [{ id: 'view-oldtown', label: 'Old town' }, { id: 'view-schei', label: 'Șchei' }, { id: 'view-racadau', label: 'Răcădău' }, { id: 'view-home', label: 'Home' }];
// The guided flight, a closed loop: [lat, lon, km above the ground (exaggerated), km per second].
const TOUR = [
  [45.6335, 25.6190, 0.50, 0.14], [45.6360, 25.6110, 0.62, 0.11], [45.6362, 25.6030, 0.52, 0.12], [45.6375, 25.5945, 0.34, 0.12], [45.6420, 25.5915, 0.42, 0.10],
  [45.6450, 25.5870, 0.42, 0.10], [45.6425, 25.5835, 0.34, 0.10], [45.6385, 25.5842, 0.36, 0.10], [45.6345, 25.5790, 0.36, 0.11], [45.6270, 25.5715, 0.42, 0.15],
  [45.6150, 25.5620, 0.45, 0.22], [45.6020, 25.5590, 0.45, 0.20], [45.5940, 25.5540, 0.55, 0.17], [45.5890, 25.5660, 0.60, 0.22], [45.5990, 25.5880, 0.50, 0.28],
  [45.6130, 25.6050, 0.50, 0.26], [45.6240, 25.6170, 0.50, 0.18],
];
const VIEWS = {
  'view-oldtown': { at: [45.6415, 25.5893], az: 322, el: 34, dist: 1.7 },
  'view-oldtownPhone': { at: [45.6413, 25.5890], az: 322, el: 42, dist: 1.6 },
  'view-schei': { at: [45.6345, 25.5802], az: 28, el: 33, dist: 1.75 },
  'view-scheiPhone': { at: [45.6345, 25.5802], az: 28, el: 40, dist: 1.6 },
  'view-racadau': { at: [45.6345, 25.6085], az: 62, el: 30, dist: 2.2 },
  'view-racadauPhone': { at: [45.6350, 25.6085], az: 62, el: 38, dist: 1.9 },
  // Carpenului 11 as a guest comes to it: from the boulevard, looking over Strada Carpenului at the block.
  'view-home': { at: [homeBlock.lat, homeBlock.lon], az: 22, el: 30, dist: 0.24 },
  'view-crosses': { at: [45.6352, 25.5795], az: 20, el: 38, dist: 2.5 },
  // From the north, so that the block, La Iepure and the promenade are in one picture.
  neighbourhood: { at: [45.6352, 25.6050], az: 14, el: 45, dist: 3.05 },
  neighbourhoodPhone: { at: [45.6345, 25.6035], az: 14, el: 50, dist: 2.5 },
  'sf-constantin-elena': { az: 235, el: 24, dist: 0.2 },
  'sf-toma': { az: 200, el: 30, dist: 0.2 },
  near: { az: 330, el: 34, dist: 0.7 },
  'st-nicholas': { az: 305, el: 24, dist: 0.6 },
  'piata-unirii': { az: 235, el: 34, dist: 0.8 },
  'first-school': { az: 215, el: 34, dist: 0.5 },
  'white-tower': { az: 95, el: 24, dist: 0.7 },
  'black-tower': { az: 95, el: 24, dist: 0.7 },
  'black-church': { az: 350, el: 28, dist: 0.7 },
  'council-square': { az: 345, el: 30, dist: 0.75 },
  'christmas-market': { az: 345, el: 34, dist: 0.8 },
  'cable-car': { az: 320, el: 22, dist: 1.2 },
  'racadau-forest': { az: 60, el: 30, dist: 1.6 },
  'valea-cetatii': { az: 70, el: 36, dist: 1.5 },
  start: { at: [45.6150, 25.5830], az: 24, el: 15.5, dist: 13.2 },
  startPhone: { at: [45.6100, 25.5890], az: 24, el: 17, dist: 10.6 },
  'old-town': { at: [45.6395, 25.5880], az: 345, el: 36, dist: 3 },
  mountains: { at: [45.565, 25.500], az: 22, el: 28, dist: 56 },
  mountainsPhone: { at: [45.565, 25.500], az: 58, el: 27, dist: 52 },
  'day-tripsPhone': { at: [45.490, 25.455], az: 34, el: 46, dist: 72 },
  ski: { at: [45.5845, 25.5560], az: -14, el: 27, dist: 9 },
  cabins: { at: [45.540, 25.470], az: 30, el: 36, dist: 54 },
  cabinsPhone: { at: [45.525, 25.470], az: 42, el: 42, dist: 60 },
  hiking: { at: [45.6000, 25.5950], az: 30, el: 38, dist: 21 },
  biking: { at: [45.6060, 25.5900], az: 28, el: 38, dist: 18 },
  'day-trips': { at: [45.520, 25.455], az: 24, el: 40, dist: 64 },
  arrive: { at: [45.6590, 25.5800], az: 20, el: 50, dist: 17.5 },
  arrivePhone: { at: [45.6470, 25.5700], az: 20, el: 56, dist: 26 },
  region: { at: [45.545, 25.470], az: 20, el: 48, dist: 66 },
  regionPhone: { at: [45.545, 25.450], az: 20, el: 52, dist: 80 },
  'cabin-postavaru': { az: -8, el: 30, dist: 8 },
  'cabin-piatra-mare': { az: 320, el: 34, dist: 9 },
  'cabin-bunloc': { az: 325, el: 32, dist: 7 },
  'cabin-curmatura': { az: 105, el: 36, dist: 11 },
  'cabin-malaiesti': { az: 25, el: 36, dist: 12 },
  'cabin-diham': { az: 30, el: 34, dist: 11 },
  'cabin-omu': { az: 30, el: 32, dist: 15 },
  home: { az: 22, el: 30, dist: 0.24 },
  pietonala: { az: 80, el: 36, dist: 1.1 },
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
  oldtown: { az: 5, el: 36, dist: 2.2 },
  'walk-iepure': { az: 105, el: 44 },
  'walk-promenade': { az: 12, el: 46 },
  fallback: { az: 20, el: 34, dist: 8 },
};
// Which labels win when they would overlap.
const PRIORITY = ['home', 'walk-iepure', 'walk-promenade', 'poiana', 'tampa', 'council-square', 'bran', 'postavaru', 'peles', 'pietonala', 'piatra-craiului', 'rasnov',
  'black-church', 'piatra-mare', 'airport-brasov', 'christmas-market', 'solomon', 'schei', 'airport-otopeni', 'st-nicholas', 'white-tower', 'weavers-bastion', 'ecaterina-gate', 'cable-car', 'livada-postei', 'black-tower', 'piata-unirii', 'first-school', 'seven-ladders',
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
// Fascia colours of the larger shops. No logos.
const FASCIA = { 'magnolia': [.46, .13, .27], 'carrefour-zorilor': [.08, .20, .46], 'lidl-carpatilor': [.06, .16, .46], 'penny-carpatilor': [.60, .07, .07] };
const kindOf = (p) => (p.short ? 'Short walk on your own' : KIND_LABEL[p.kind]);
const factText = (f) => (f.approx && !/about|some |;/.test(f.value) ? `about ${f.value}` : f.value);

/** Places carry their facts; cabins and routes have fields of their own. */
function factsOf(p) {
  if (p.facts) return p.facts;
  const f = (label, value, approx = false) => (value == null ? null : { label, value, approx });
  if (p.kind === 'cabin') {
    return [f('Altitude', metres(p.altitude), true), f('Mountains', p.massif), f('Meals', p.meals ?? 'not confirmed'), f('Overnight', p.overnight), f('Open?', p.status)].filter(Boolean);
  }
  return [f('From', p.start), f('To', p.end), f('Length', p.lengthKm && `${p.lengthKm} km`, p.lengthApprox), f('Climb', p.ascentM && metres(p.ascentM), true),
    f('Descent', p.descentM > 60 ? metres(p.descentM) : null, true), f('Time', p.time), f('Difficulty', p.difficulty), f('Trail mark', p.marking), f('Underfoot', p.surface), f('There', p.there),
    p.kind === 'bike' ? f('Lift', p.liftServed ? 'yes, in the bike season' : 'no') : null, f('Season', p.season)].filter(Boolean);
}
const line = (cls, strong, text) => h('p', { class: `world__notice ${cls}` }, h('strong', {}, `${strong} `), text);

/** How to reach the block, in words that the street map supports. Block level only: never the staircase, floor or flat. */
function doorNotes(heading) {
  return h('section', { class: 'world__door' }, h(heading === 'h3' ? 'h4' : 'h5', { class: 'world__doortitle' }, 'How to find the block'),
    h('ol', {}, ...[
      'Start on Bulevardul Valea Cetății, at the stop Liceul Hans Mattis Teutsch, outside the arts high school.',
      'Strada Carpenului leaves the boulevard about 30 m further along. Follow it for about 60 m, to the bend.',
      'At the bend a service lane turns right. The block stands beside it: L-shaped, marked A17 on postal addresses.',
      'The entrance is on the side facing the pedestrian street and Parcul Ursu.',
    ].map((t) => h('li', {}, t))),
    h('p', { class: 'world__small' }, 'This is a personal pilot project. Nothing more exact than the block is published.'));
}
/** The short card of an everyday place. */
function nearDetails(p, heading) {
  return [
    h('p', { class: 'world__kind' }, KIND_LABEL[p.kind]), h(heading, { class: 'world__name', tabindex: '-1' }, p.name), h('p', { class: 'world__blurb' }, p.line),
    p.coordsApprox ? h('p', { class: 'world__small' }, 'The position on the map is approximate.') : null,
    p.verified ? null : h('p', { class: 'world__small' }, 'Known from map and directory data only; not confirmed by a current source.'),
    p.kind === 'cross' || p.kind === 'park' || p.kind === 'play' ? null : h('p', { class: 'world__small' }, 'Checked on 29 December 2026. Confirm before you go.'),
    h('p', { class: 'world__small world__source' }, `Source: ${[p.source, ...(p.sources || [])].map((u) => new URL(u).hostname.replace('www.', '')).filter((u, i, a) => a.indexOf(u) === i).join(', ')}`),
  ].filter(Boolean);
}

/** The card of a road or a bus line. */
function roadDetails(p, heading) {
  const facts = h('dl', { class: 'world__facts' }), row = (k, v) => facts.append(h('div', {}, h('dt', {}, k), h('dd', {}, v)));
  row('From', p.from); row('To', p.to); row('Length', `about ${p.km} km`);
  if (p.minutes) row('By car', `about ${p.minutes} min, without traffic`);
  if (p.asOf) row('As of', p.asOf);
  return [
    h('p', { class: 'world__kind' }, KIND_LABEL[p.kind]), h(heading, { class: 'world__name', tabindex: '-1' }, p.name), h('p', { class: 'world__blurb' }, p.blurb),
    p.check ? line('', 'Before you go.', p.check) : null,
    facts,
    ...p.notes.map((t) => h('p', { class: 'world__small' }, t)),
    p.serves ? h('div', { class: 'world__serves' }, h('p', { class: 'world__label' }, 'Cabins by this road'), h('ul', {}, ...p.serves.map((q) => h('li', {}, q.text)))) : null,
    h('p', { class: 'world__small' }, `${p.minutesNote ? p.minutesNote + ' ' : ''}The line is simplified from the street map and the length is measured along it. Follow the road signs, not this map.`),
    p.kind === 'arrival' && p.minutes ? h('button', { class: 'btn btn--solid world__ask', type: 'button', onclick: () => ask({ interest: 'Airport transfer' }) }, 'Ask for a transfer') : null,
    h('p', { class: 'world__small world__source' }, `Source: ${[p.source, ...p.sources].map((u) => new URL(u).hostname.replace('www.', '')).filter((u, i, a) => a.indexOf(u) === i).join(', ')}`),
  ].filter(Boolean);
}
/** Four ways to arrive, one line each. With a map each line shows its route. */
function arrivingBlock(heading, show) {
  return h('section', { class: 'world__arriving' }, h(heading === 'h3' ? 'h4' : 'h5', { class: 'world__doortitle' }, 'Arriving'),
    h('ul', {}, ...arriving.map((a) => h('li', {}, show ? h('button', { type: 'button', class: 'world__way', 'data-road': a.id, onclick: () => show(access.find((p) => p.id === a.id)) }, h('b', {}, a.label), h('span', {}, a.text)) : h('p', { class: 'world__way' }, h('b', {}, a.label), h('span', {}, a.text))))),
    h('p', { class: 'world__small' }, 'Approximate, by car without traffic. Check bus times with RATBV.'));
}

function details(p, { heading = 'h3', show = null } = {}) {
  if (isRoad(p)) return roadDetails(p, heading);
  if (isNearby(p)) return nearDetails(p, heading);
  const facts = h('dl', { class: 'world__facts' });
  const row = (k, v) => facts.append(h('div', {}, h('dt', {}, k), h('dd', {}, v)));
  factsOf(p).forEach((f) => row(f.label, factText(f)));
  const travel = [];
  if (p.walkMinutes) travel.push(`about ${minutes(p.walkMinutes)} on foot`);
  if (p.driveMinutes) travel.push(`about ${minutes(p.driveMinutes)} by car`);
  return [
    h('p', { class: 'world__kind' }, p.quarter || kindOf(p)),
    h(heading, { class: 'world__name', tabindex: '-1' }, p.name),
    h('p', { class: 'world__blurb' }, p.blurb),
    p.kind === 'home' ? arrivingBlock(heading, show) : null,
    p.kind === 'home' ? doorNotes(heading) : null,
    p.kind === 'bike' ? line('world__inwinter', 'Summer only.', 'In winter these trails lie under snow. Plan them for a summer stay.') : null,
    p.winter ? line('world__inwinter', p.winter.advised === false ? 'Not advised in snow.' : 'In winter.', p.winter.text || p.winter) : null,
    p.notice ? line('', 'Good to know.', p.notice) : null,
    travel.length ? h('div', { class: 'world__travel' },
      h('p', { class: 'world__label' }, 'Getting there'),
      h('p', { class: 'world__time' }, travel.join(', ')),
      h('p', { class: 'world__small' }, `${p.distanceFromHomeKm} km from the apartment in a straight line. ${p.travelNote || ''}`)) : null,
    facts.children.length ? facts : null,
    isRoute(p) ? h('p', { class: 'world__small' }, NOT_FOR_NAV) : null,
    h('button', { class: 'btn btn--solid world__ask', type: 'button', onclick: () => ask(p) }, p.kind === 'home' ? 'Send a request' : 'Add to my request'),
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
      g.id === 'neighbourhood' ? h('p', { class: 'world__small world__groupnote' }, CHECKED) : null,
      h('div', { class: 'world__articles' }, ...[...(g.id === 'arrive' ? access : []), ...places, ...neighbourhood].filter((p) => inGroup(g, p)).map((p) => h('article', {}, ...details(p, { heading: 'h4' }))))));
  }
  return { dispose() { root.remove(); } };
}

function mountMap(root) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const phone = () => root.clientWidth < 760;
  let season = 'winter', evening = 1, group = GROUPS[0], sub = SUBS[0], engaged = false, selected = null, engine = null, dead = false;

  // --- interface ------------------------------------------------------------
  const canvas = h('canvas', { class: 'world__canvas', tabindex: '0', role: 'img',
    'aria-label': 'Relief model of Brașov and the mountains around it. Arrow keys or W, A, S, D move over it, Q and E turn it, plus and minus zoom. Every place is also in the list.' });
  const pins = h('div', { class: 'world__pins' });
  const hint = h('p', { class: 'world__hint', 'aria-hidden': 'true' });
  const loading = h('p', { class: 'world__loading', role: 'status' }, 'Shaping the mountains');
  const needle = h('span', { class: 'world__needle', 'aria-hidden': 'true' }, 'N');
  const compass = h('button', { type: 'button', class: 'world__compass', 'aria-label': 'Turn the map to north', title: 'North up', onclick: () => engine?.north() }, needle);
  const zoomer = h('div', { class: 'world__zoom', role: 'group', 'aria-label': 'Zoom' }, h('button', { type: 'button', 'aria-label': 'Zoom in', onclick: () => { engage(true); engine?.zoom(0.6); } }, '+'), h('button', { type: 'button', 'aria-label': 'Zoom out', onclick: () => { engage(true); engine?.zoom(1.67); } }, '−'));
  const card = h('section', { class: 'world__card', 'aria-label': 'Place details', hidden: true });
  const chips = h('div', { class: 'world__chips', role: 'group', 'aria-label': 'Show on the map' },
    ...GROUPS.map((g) => h('button', { type: 'button', class: 'world__chip', 'data-group': g.id, 'aria-pressed': String(g === group), onclick: () => setGroup(g) }, g.label)));
  const seasonBtns = ['winter', 'summer'].map((s) => h('button', { type: 'button', class: 'world__chip', 'data-season': s, 'aria-pressed': String(s === season), onclick: () => setSeason(s) }, s === 'winter' ? 'Winter' : 'Summer'));
  const list = h('ul', { class: 'world__list', 'aria-label': 'Places' });
  const items = new Map([...access, ...places, ...neighbourhood].map((p) => {
    const time = isRoad(p) ? `about ${Math.round(p.km)} km` : isNearby(p) ? KIND_LABEL[p.kind].replace(/ \(.*| and trolleybus/, '') : p.kind === 'cabin' ? metres(p.altitude) : isRoute(p) ? (p.liftServed ? 'by lift' : `${p.lengthApprox ? 'about ' : ''}${p.lengthKm} km`) : p.kind === 'home' ? 'Home' : !p.driveMinutes && p.quarter ? p.quarter : p.walkMinutes && p.walkMinutes <= 40 ? `${p.walkMinutes} min walk` : `${minutes(p.driveMinutes)} by car`;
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
  const marks = neighbourhood.map((p) => {
    const b = h('button', { type: 'button', class: `world__mark world__mark--${p.kind} is-off`, tabindex: '-1', 'data-id': p.id, 'aria-label': p.name, onclick: () => select(p, canvas) }, glyph(p.kind), h('span', {}, p.name));
    pins.append(b); return { p, el: b };
  });
  const subs = h('div', { class: 'world__subs', role: 'group', 'aria-label': 'Kinds of places', hidden: true },
    ...SUBS.map((q) => h('button', { type: 'button', class: 'world__sub', 'data-sub': q.id, 'aria-pressed': String(q === sub), onclick: () => setSub(q) }, q.label)));
  // --- the buttons over the model, and what shows in flight
  const tool = (cls, label, onclick, extra = {}) => h('button', { type: 'button', class: `world__tool ${cls}`, onclick, ...extra }, ...[label].flat());
  const jumps = h('div', { class: 'world__jumps', role: 'group', 'aria-label': 'Go to a neighbourhood' }, ...QUARTERS.map((q) => tool('', q.label, () => { if (q.id === 'view-home') { select(places.find((p) => p.kind === 'home'), canvas); return; } close(false); endFlight(false); engine?.show(q.id); }, { 'data-view': q.id })));
  const exploreBtn = tool('world__explore', ['Explore', h('span', {}, ' the map')], () => { const on = !engaged; engage(on); if (on) canvas.focus({ preventScroll: true }); }, { 'aria-pressed': 'false', 'aria-label': 'Explore the map' });
  const flyBtn = tool('world__flybtn', 'Glide', () => startFlight(false), { title: 'Fly over the city like a glider' });
  const fullBtn = document.fullscreenEnabled && root.requestFullscreen ? tool('world__full', 'Full screen', toggleFull) : null;
  const tools = h('div', { class: 'world__tools' }, exploreBtn, flyBtn, fullBtn);
  const speedOut = h('output', {}, '0'), highOut = h('output', {}, '0'), aboveOut = h('output', {}, '0');
  const throttle = h('input', { type: 'range', min: '0', max: '100', value: '30', class: 'world__throttle', 'aria-label': 'Speed', oninput: (e) => engine?.throttle(e.target.value / 100) });
  const tourBtn = still.matches ? null : tool('world__tour', 'Take me on a tour', () => { if (tourBtn.getAttribute('aria-pressed') === 'true') { engine?.fly(false); onFlight({ auto: false }); } else startFlight(true); }, { 'aria-pressed': 'false' });
  const exitBtn = tool('world__exit', 'Stop gliding', () => endFlight(true));
  const help = h('p', { class: 'world__help' }, touch ? 'Drag to steer. Pinch or use the slider for speed. The page scrolls again after Stop gliding.'
    : 'W and S change speed, A and D turn, Q and E climb and sink. Drag to steer, Escape to leave.');
  const hud = h('div', { class: 'world__hud', role: 'group', 'aria-label': 'Flight controls', hidden: true },
    h('div', { class: 'world__hudtop' }, exitBtn, tourBtn, help),
    h('div', { class: 'world__dials' },
      h('p', {}, h('span', {}, 'Speed'), h('b', {}, speedOut, ' km/h')),
      h('p', {}, h('span', {}, 'Altitude, approx.'), h('b', {}, highOut, ' m')),
      h('p', { class: 'world__above' }, h('span', {}, 'Above ground'), h('b', {}, aboveOut, ' m')),
      h('label', { class: 'world__gas' }, h('span', {}, 'Throttle'), throttle),
      h('p', { class: 'world__twice' }, 'Heights are drawn twice as tall as they are.')));
  let flying = false;
  function onFlight(v) {
    if (v.auto === false && tourBtn) { tourBtn.setAttribute('aria-pressed', 'false'); tourBtn.textContent = 'Take me on a tour'; }
    if (v.speed == null) return;
    speedOut.textContent = String(Math.round(v.speed / 10) * 10);
    highOut.textContent = (Math.round(v.metres / 10) * 10).toLocaleString('en-GB'); aboveOut.textContent = String(Math.round(v.above / 5) * 5);
    if (document.activeElement !== throttle || tourBtn?.getAttribute('aria-pressed') === 'true') throttle.value = String(Math.round(v.throttle * 100));
  }
  function startFlight(auto) {
    if (!engine) return;
    close(false);
    if (!flying) {
      flying = true; root.classList.add('world--flying'); hud.hidden = false; help.classList.remove('is-gone');
      clearTimeout(helpTimer); helpTimer = setTimeout(() => help.classList.add('is-gone'), 9000);
      const r = stage.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
    }
    const on = engine.fly(auto);
    if (tourBtn) { tourBtn.setAttribute('aria-pressed', String(on)); tourBtn.textContent = on ? 'Stop the tour' : 'Take me on a tour'; }
    canvas.focus({ preventScroll: true });
  }
  /** Back to the ordinary map; the page scrolls again. */
  function endFlight(focus) {
    if (!flying) return;
    flying = false; clearTimeout(helpTimer); root.classList.remove('world--flying'); hud.hidden = true; onFlight({ auto: false });
    engine?.land();
    if (focus) flyBtn.focus({ preventScroll: true });
  }
  let helpTimer;
  /** Take hold of the map, or let the page scroll again. */
  function engage(on) {
    if (on === engaged) return;
    engaged = on; root.classList.toggle('world--engaged', on);
    exploreBtn.setAttribute('aria-pressed', String(on)); exploreBtn.replaceChildren(on ? 'Release' : 'Explore', h('span', {}, ' the map')); exploreBtn.setAttribute('aria-label', on ? 'Release the map' : 'Explore the map');
    engine?.engage(on);
    if (on) showHint(touch ? 'One finger moves the map. Two fingers zoom, turn and tilt.' : 'Drag to move, scroll to zoom. Right-drag to turn and tilt. Escape releases the map.', 4200);
  }
  async function toggleFull() {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await root.requestFullscreen(); } catch { showHint('Full screen is not available here'); }
  }
  const onFull = () => { if (fullBtn) fullBtn.textContent = document.fullscreenElement === root ? 'Leave full screen' : 'Full screen'; };
  document.addEventListener('fullscreenchange', onFull);

  const note = h('p', { class: 'world__note', role: 'status', hidden: true });
  const stage = h('div', { class: 'world__stage' }, canvas, pins, loading, hint, compass, zoomer, note, subs, jumps, tools, hud, card);
  root.append(
    h('div', { class: 'world__bar' }, chips, h('div', { class: 'world__chips world__seasons', role: 'group', 'aria-label': 'Season' }, ...seasonBtns)),
    stage, list,
    h('ul', { class: 'world__legend', 'aria-label': 'Legend' }, ...[['hike', 'Hiking'], ['bike', 'Mountain biking'], ['ski', 'Ski slopes'], ['cabin', 'Cabin'], ['city', 'City'], ['arrival', 'Way to the apartment'], ['bus', 'Bus and trolleybus'], ['regional', 'Road to the region']].map(([k, t]) => h('li', { class: `world__key world__key--${k}` }, t)),
      ...Object.entries(KINDS).map(([k, t]) => h('li', { class: `world__key world__key--glyph world__mark--${k}` }, glyph(k), t))),
    h('p', { class: 'world__caption' }, 'Illustrative relief, hills drawn twice as tall. Building heights are estimated where the map gives no floors; facades, roofs, trees, cars and landmark shapes are illustrative. Travel times are approximate. ' + NOT_FOR_NAV + ' ',
      h('span', {}, 'Streets and buildings: ', h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap contributors'), ', via Overture Maps Foundation. Some places and block numbers: Overture Maps Foundation, with data from Meta, Microsoft and Foursquare. '),
      h('span', { class: 'world__checked' }, CHECKED + ' '),
      h('span', {}, 'Elevation: EU-DEM, produced using Copernicus data and information funded by the European Union; SRTM courtesy of the U.S. Geological Survey.')),
  );

  // Under Getting here: the city, or the whole region.
  const reach = h('div', { class: 'world__subs world__reach', role: 'group', 'aria-label': 'How far to look', hidden: true }, ...[['arrive', 'Into the city'], ['region', 'Whole region']].map(([view, t], i) =>
    h('button', { type: 'button', class: 'world__sub', 'data-view': view, 'aria-pressed': String(!i), onclick: () => { close(false); endFlight(false); setReach(view); engine?.show(view); } }, t)));
  const setReach = (view) => reach.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  stage.append(reach);
  const visible = (p) => p.kind === 'home' || (isRoad(p) ? group.id === 'arrive' : isNearby(p) ? group.id === 'neighbourhood' && sub.kinds.includes(p.kind) : inGroup(group, p) && !(p.short && group.id === 'neighbourhood' && !sub.kinds.includes('trail')));
  /** Everyday places show under their own chip, and quietly near the ground when everything is on. */
  const isNear = (p) => (selected?.stops ? selected.stops.includes(p.id) : group.kinds ? visible(p) : true);
  // With everything on, routes are quiet lines without pins of their own.
  const pinned = (p) => visible(p) && !(isRoute(p) && !group.kinds && !p.short);
  /** 0 hidden, 1 quiet, 2 plain. The chosen route is drawn strongly by the engine. */
  function routeState(r) {
    if (selected?.routes) return selected.routes.includes(r.id) ? 2 : group.id === 'cabins' || !group.kinds ? 1 : 0;
    if (group.id === 'hiking' || group.id === 'biking') return visible(r) ? (selected && isRoute(selected) ? 1 : 2) : 0;
    if (selected && isRoute(selected)) return 0;
    if (r.short && !selected) return !group.kinds || (group.id === 'neighbourhood' && visible(r)) ? 2 : 0;
    return group.id === 'cabins' ? (r.kind === 'hike' ? 1 : 0) : group.kinds ? 0 : 1;
  }
  /** The same for the roads in and out: a light base with everything on, plain under their own chip. */
  function roadState(r) {
    if (selected?.kind === 'cabin') return r.serves?.some((q) => q.cabin === selected.id) || (selected.id === 'cabin-curmatura' && r.id === 'reg-bran') || (['cabin-diham', 'cabin-omu'].includes(selected.id) && r.id === 'reg-sinaia') ? 2 : 0;
    if (group.id === 'arrive') return selected && isRoad(selected) ? (r.kind === 'bus' ? 0 : 1) : r.kind === 'bus' && selected ? 0 : 2;
    if (group.id === 'cabins') return r.kind === 'regional' ? 1 : 0;
    if (group.id === 'day-trips') return r.kind === 'regional' ? 1 : 0;
    return !group.kinds && !(selected && isRoute(selected)) && r.kind !== 'bus' ? 1 : 0;
  }
  function tellRoutes() {
    const bikes = group.id === 'biking' || selected?.kind === 'bike', on = bikes || group.id === 'hiking' || (selected && isRoute(selected));
    note.hidden = !on;
    if (on) note.replaceChildren(...[bikes && season === 'winter' ? h('strong', {}, 'Bike trails are for summer. ') : null, NOT_FOR_NAV].filter(Boolean));
  }
  /** What the small label says when a marker is pointed at. */
  const tip = (p, street) => isRoad(p) ? [street || p.name, street && street !== p.name ? p.name : KIND_LABEL[p.kind]] : [p.name, isNearby(p) ? KIND_LABEL[p.kind].replace(/ and trolleybus/, '') : isRoute(p) ? `${p.short ? 'Short walk' : KIND_LABEL[p.kind]}, ${p.liftServed || !p.lengthKm ? 'by lift' : `${p.lengthApprox ? 'about ' : ''}${p.lengthKm} km`}` : p.quarter || KIND_LABEL[p.kind]];
  // Pointing at an entry of the list, or reaching it with the keyboard, points at its marker.
  const listed = (e) => byId.get(e.target.closest?.('.world__item')?.dataset.id);
  list.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') engine?.point(listed(e)); });
  list.addEventListener('pointerleave', () => engine?.point(null));
  list.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) engine?.point(listed(e)); });
  list.addEventListener('focusout', () => engine?.point(null));
  // The markers are one stop for the Tab key; the arrow keys go from one to the next.
  const standing = () => [...pins.querySelectorAll('.world__pin:not(.is-off), .world__mark:not(.is-off)')].map((b) => ({ b, x: b.getBoundingClientRect().left })).sort((a, b) => a.x - b.x).map((q) => q.b);
  pins.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) engine?.point(byId.get(e.target.dataset.id)); });
  pins.addEventListener('focusout', () => engine?.point(null));
  pins.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || flying) return;
    e.preventDefault(); e.stopPropagation();
    const all = standing(), next = all[(all.indexOf(e.target) + step + all.length) % all.length];
    if (next) { pins.querySelectorAll('[tabindex="0"]').forEach((b) => { b.tabIndex = -1; }); next.tabIndex = 0; next.focus({ preventScroll: true }); }
  });
  const listUp = () => items.forEach((it, id) => { it.li.hidden = !visible(byId.get(id)); });
  const byId = new Map([...access, ...places, ...neighbourhood].map((p) => [p.id, p]));
  function setSub(q) {
    sub = q; subs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sub === q.id)));
    listUp(); list.scrollTo({ left: 0, top: 0 }); endFlight(false); close(false); engine?.show(q.view || 'neighbourhood');
  }
  function setGroup(g) {
    group = g; subs.hidden = g.id !== 'neighbourhood'; reach.hidden = g.id !== 'arrive'; setReach('arrive');
    if (!subs.hidden && sub !== SUBS[0]) { sub = SUBS[0]; subs.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === 0))); }
    chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.group === g.id)));
    listUp();
    const chip = chips.querySelector('[aria-pressed="true"]');
    chips.scrollTo({ left: chip.offsetLeft - chips.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2 });
    list.scrollTo({ left: 0, top: 0 });
    endFlight(false); close(false);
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
  listUp();
  let opener = null;
  function select(p, from) {
    endFlight(false);
    selected = p; opener = from;
    if (!visible(p) && !(isNearby(p) && !group.kinds)) setGroup(isRoad(p) ? GROUPS.find((g) => g.id === 'arrive') : isNearby(p) ? GROUPS.find((g) => g.id === 'neighbourhood') : GROUPS[0]), (selected = p);
    items.forEach((it, id) => { if (id === p.id) it.b.setAttribute('aria-current', 'true'); else it.b.removeAttribute('aria-current'); });
    card.replaceChildren(h('button', { type: 'button', class: 'world__close', 'aria-label': 'Close', onclick: () => close(true) }), h('div', { class: 'world__cardbody' }, ...details(p, { show: (r) => select(r, opener) })));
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
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && flying) { e.stopPropagation(); endFlight(true); } else if (e.key === 'Escape' && selected) { e.stopPropagation(); close(true); } else if (e.key === 'Escape' && engaged) { e.stopPropagation(); engage(false); exploreBtn.focus({ preventScroll: true }); } });

  let hintTimer;
  const showHint = (t, ms = 1800) => { hint.textContent = t; hint.classList.add('is-on'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.remove('is-on'), ms); };

  const onTime = (e) => { evening = Math.min(1, Math.max(0, Number(e.detail?.value) || 0)); engine?.setEvening(evening); };
  window.addEventListener('c11:time-of-day', onTime);

  // The boxes of the buttons over the model, so that no label hides behind them. Measured now and then.
  let boxes = [], boxesAt = -1e9;
  const panels = () => {
    if (performance.now() - boxesAt > 700) {
      boxesAt = performance.now(); const o = stage.getBoundingClientRect();
      boxes = [jumps, tools, compass, zoomer, subs, reach, note, phone() ? root.querySelector('.world__seasons') : null, ...hud.querySelectorAll('.world__exit, .world__tour, .world__help:not(.is-gone), .world__dials')]
        .filter((n) => n && n.offsetWidth).map((n) => { const r = n.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]; });
    }
    return boxes;
  };

  // --- start the 3D part only when it is close to view -----------------------
  const near = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { near.disconnect(); start(); } }, { rootMargin: '500px' });
  near.observe(stage);
  async function start() {
    try {
      const { createEngine } = await import('./engine.js');
      if (dead) return;
      await new Promise((r) => setTimeout(r, 30)); // let the loading line paint
      engine = createEngine({
        canvas, stage, labels, places, nearby: marks, homeBlock, isNear, nearWide: () => group.id === 'neighbourhood' || !!selected?.stops, access, roadState, onEngage: engage, onLoading: (on) => stage.classList.toggle('is-fetching', on),
        fascias: neighbourhood.filter((p) => FASCIA[p.id]).map((p) => ({ lat: p.lat, lon: p.lon, colour: FASCIA[p.id] })), views: VIEWS, priority: PRIORITY, pinAt: PIN_AT, touch, still, phone, needle, showHint, tip, grouped: () => !!group.kinds,
        isPinned: pinned, wide: () => group.id === 'old-town', tour: TOUR, onFlight, panels, routeState, onPick: (p) => select(p, canvas), onLost: fallback,
        season, evening,
        listBox: () => (list.offsetHeight && !flying && !engaged ? [0, list.offsetTop - stage.offsetTop, list.offsetLeft + list.offsetWidth + 4, stage.offsetHeight] : null),
      });
      loading.remove(); root.engine = engine; if (engaged) engine.engage(true);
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
    near.disconnect(); clearTimeout(hintTimer); clearTimeout(helpTimer);
    document.removeEventListener('fullscreenchange', onFull);
    window.removeEventListener('c11:time-of-day', onTime);
    engine?.dispose(); engine = null;
  }
  return { dispose() { dead = true; root.engine = null; teardown(); root.remove(); } };
}
