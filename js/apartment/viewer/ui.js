// The interface laid over the canvas. Real buttons, real text; it only calls
// the actions it is given and is told what to show.

import { NOTE, ROOM_LINES, formatArea, formatLength } from './copy.js';
import { createPlan } from './plan-svg.js';

const ICONS = {
  above: '<path d="M3 8.5 12 4l9 4.5-9 4.5z"/><path d="M3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5"/>',
  walk: '<circle cx="12.5" cy="4.5" r="1.8"/><path d="m9 21 2.5-6.5L9 12l1.5-5 3 .5L15 10l3 1.5M11.5 14.5 14.5 17 15.5 21M10.5 7 7 9v3"/>',
  tour: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  measure: '<path d="m3 16 13-13 5 5L8 21z"/><path d="m7 12 2 2M10 9l3 3M13 6l2 2"/>',
  help: '<path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4"/><path d="M12 17.5v.5"/><circle cx="12" cy="12" r="9"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  exitFull: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  rooms: '<path d="M4 4h16v16H4zM4 13h8M12 4v16M12 9h8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
};

export const icon = (name) => `<svg class="v-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

export function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'html') n.innerHTML = v; // only ever our own icon strings
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((k) => k != null));
  return n;
}

const button = (label, ic, onclick, extra = {}) => {
  const b = h('button', { type: 'button', ...extra, class: `v-btn ${extra.class || ''}`.trim(), onclick });
  if (ic) b.insertAdjacentHTML('beforeend', icon(ic));
  b.append(h('span', { class: 'v-btn-label' }, label));
  return b;
};
const setButton = (b, label, ic) => {
  b.querySelector('.v-icon').outerHTML = icon(ic);
  b.querySelector('.v-btn-label').textContent = label;
};

function roomList(rooms, onPick, onHover) {
  const items = new Map();
  const ul = h('ul', { class: 'v-rooms-list' });
  for (const r of rooms) {
    const b = h('button', {
      type: 'button', class: 'v-room',
      onclick: () => onPick(r.id),
      onpointerenter: (e) => e.pointerType === 'mouse' && onHover?.(r.id),
      onpointerleave: () => onHover?.(null),
      onfocus: () => onHover?.(r.id),
      onblur: () => onHover?.(null),
    }, h('span', { class: 'v-room-name' }, r.name), h('span', { class: 'v-room-area' }, formatArea(r.area)));
    items.set(r.id, b);
    ul.append(h('li', {}, b));
  }
  return { ul, items };
}

// ---- Poster: what is there before, and while, the 3D loads -------------------
export function createPoster({ onEnter, onAbove }) {
  const bar = h('span', { class: 'v-load-bar' });
  const status = h('p', { class: 'v-load-text' }, 'Preparing the rooms');
  const names = h('p', { class: 'v-poster-names', 'aria-hidden': 'true' });
  for (const n of ['Living room', 'Kitchen', 'Bedroom one', 'Bedroom two', 'Balcony']) names.append(h('span', {}, n));
  const enter = h('button', { type: 'button', class: 'v-cta v-cta--solid', onclick: onEnter }, 'Step inside');
  const above = h('button', { type: 'button', class: 'v-cta', onclick: onAbove }, 'See it from above');
  const el = h('div', { class: 'v-poster' },
    names,
    h('div', { class: 'v-poster-actions' }, enter, above),
    h('div', { class: 'v-load' }, h('span', { class: 'v-load-track' }, bar), status),
    h('p', { class: 'v-note' }, NOTE));
  return {
    el,
    progress(p) { bar.style.transform = `scaleX(${Math.max(0.02, Math.min(1, p))})`; },
    waiting() { status.textContent = 'Opening the door'; },
    ready() { el.classList.add('is-ready'); status.textContent = ''; },
    hide() { el.classList.add('is-gone'); el.inert = true; },
  };
}

// ---- Static fallback ---------------------------------------------------------
export function createFallback({ rooms, doors, message, onStay, onRetry }) {
  const line = h('p', { class: 'v-fallback-line' }, message);
  const plan = createPlan({ rooms, doors, labels: true, onPick: select });
  const list = roomList(rooms, select, (id) => plan.setRoom(id));
  function select(id) {
    plan.setRoom(id);
    list.items.forEach((b, k) => b.setAttribute('aria-current', String(k === id)));
    line.textContent = ROOM_LINES[id] || rooms.find((r) => r.id === id)?.name || message;
  }
  const el = h('div', { class: 'v-fallback' },
    h('div', { class: 'v-fallback-plan' }, plan.svg),
    h('div', { class: 'v-fallback-side' }, line, list.ul,
      h('div', { class: 'v-poster-actions' },
        h('button', { type: 'button', class: 'v-cta v-cta--solid', onclick: onStay }, 'Request your stay'),
        onRetry ? h('button', { type: 'button', class: 'v-cta', onclick: onRetry }, 'Try again') : null)));
  return { el, select };
}

// ---- The interface -----------------------------------------------------------
export function createUI({ model, touch, actions }) {
  const { rooms, doors, hotspots } = model;
  const nameOf = (id) => rooms.find((r) => r.id === id)?.name || '';
  const live = h('p', { class: 'v-sr', 'aria-live': 'polite' });

  // Top left: rooms
  const list = roomList(rooms, (id) => { setRail(false); actions.room(id); }, actions.hoverRoom);
  const railButton = button('Rooms', 'rooms', () => setRail(!rail.classList.contains('is-open')), { class: 'v-rail-toggle', 'aria-expanded': 'false' });
  const rail = h('nav', { class: 'v-rail', 'aria-label': 'Rooms' }, railButton, h('div', { class: 'v-rail-panel' }, list.ul));
  function setRail(open) {
    rail.classList.toggle('is-open', open);
    railButton.setAttribute('aria-expanded', String(open));
  }

  // Top right: tools
  const day = button('Day', 'sun', () => actions.time(0), { 'aria-pressed': 'false' });
  const evening = button('Evening', 'moon', () => actions.time(1), { 'aria-pressed': 'true' });
  const measure = button('Measure', 'measure', () => actions.measure(), { 'aria-pressed': 'false', title: 'Measure' });
  const help = button('Help', 'help', () => setHelp(true), { title: 'Help', class: 'v-btn--icon' });
  const full = button('Fullscreen', 'full', () => actions.fullscreen(), { title: 'Fullscreen', class: 'v-btn--icon' });
  const zoomIn = button('Zoom in', 'plus', () => actions.zoom(0.8), { title: 'Zoom in', class: 'v-btn--icon' });
  const zoomOut = button('Zoom out', 'minus', () => actions.zoom(1.25), { title: 'Zoom out', class: 'v-btn--icon' });
  const zoom = h('div', { class: 'v-group v-zoom', role: 'group', 'aria-label': 'Zoom' }, zoomIn, zoomOut);
  const tools = h('div', { class: 'v-tools' },
    h('div', { class: 'v-group v-time', role: 'group', 'aria-label': 'Time of day' }, day, evening),
    h('div', { class: 'v-group' }, measure, help, full),
    zoom);

  // Bottom left: ways to look, and the note
  const modes = {
    dollhouse: button('From above', 'above', () => actions.mode('dollhouse'), { 'aria-pressed': 'true' }),
    walk: button('Walk', 'walk', () => actions.mode('walk'), { 'aria-pressed': 'false' }),
    tour: button('Guided tour', 'tour', () => actions.mode('tour'), { 'aria-pressed': 'false' }),
  };
  if (!model.tour?.length) modes.tour.hidden = true;
  const base = h('div', { class: 'v-base' },
    h('div', { class: 'v-group v-modes', role: 'group', 'aria-label': 'Ways to look around' }, ...Object.values(modes)),
    h('p', { class: 'v-note' }, NOTE));

  // Bottom right: map and the one call to action
  const plan = createPlan({ rooms, doors, onPick: (id) => actions.room(id) });
  const mapToggle = button('Plan', 'rooms', () => setMap(map.classList.contains('is-closed')), { class: 'v-map-toggle', 'aria-expanded': 'true' });
  const map = h('div', { class: 'v-map' }, mapToggle, h('div', { class: 'v-map-plan' }, plan.svg));
  function setMap(open) {
    map.classList.toggle('is-closed', !open);
    mapToggle.setAttribute('aria-expanded', String(open));
  }
  const stay = h('button', { type: 'button', class: 'v-cta v-cta--solid v-stay', onclick: () => actions.stay() }, 'Request your stay');
  const corner = h('div', { class: 'v-corner' }, map, stay);

  // Bottom centre: tour caption, measuring, first hint
  const tourName = h('p', { class: 'v-tour-name' });
  const tourLine = h('p', { class: 'v-tour-line' });
  const tourPlay = button('Pause', 'pause', () => actions.tourToggle(), { class: 'v-btn--icon', title: 'Pause or play' });
  const track = h('div', { class: 'v-tour-track', 'aria-hidden': 'true' });
  const segments = (model.tour || []).map(() => { const i = h('i'); track.append(h('span', {}, i)); return i; });
  const tourPrev = button('Previous stop', 'prev', () => actions.tourStep(-1), { class: 'v-btn--icon', title: 'Previous' });
  const tourNext = button('Next stop', 'next', () => actions.tourStep(1), { class: 'v-btn--icon', title: 'Next' });
  const tourBox = h('section', { class: 'v-tour', 'aria-label': 'Guided tour', hidden: true },
    h('div', { class: 'v-tour-text' }, tourName, tourLine),
    h('div', { class: 'v-tour-controls' }, tourPrev, tourPlay, tourNext,
      button('Leave the tour', 'close', () => actions.tourLeave(), { class: 'v-btn--icon', title: 'Leave the tour' })),
    track);
  const measureText = h('p', { class: 'v-measure-text' });
  const measureClear = h('button', { type: 'button', class: 'v-link', onclick: () => actions.measureClear() }, 'Clear');
  const measureBox = h('div', { class: 'v-measure', hidden: true }, measureText, measureClear,
    h('button', { type: 'button', class: 'v-link', onclick: () => actions.measure(false) }, 'Done'));
  const hint = h('p', { class: 'v-hint' });
  const centre = h('div', { class: 'v-centre' }, hint, measureBox, tourBox);

  // Hotspots and labels on the picture
  const marks = h('div', { class: 'v-marks' });
  const spots = (hotspots || []).map((s) => {
    const el = h('button', { type: 'button', class: 'v-spot', 'aria-label': `${s.title}, ${nameOf(s.room)}`, hidden: true, onclick: () => openCard(s, el) }, h('span'));
    marks.append(el);
    return { data: s, el, shown: false, clear: true };
  });
  const labels = rooms.map((r) => {
    const el = h('span', { class: 'v-label', 'aria-hidden': 'true', hidden: true }, r.name);
    marks.append(el);
    return { data: r, el };
  });
  const measureLabel = h('span', { class: 'v-measure-label', hidden: true });
  marks.append(measureLabel);

  // Hotspot card
  const cardTitle = h('h3', { class: 'v-card-title', tabindex: '-1' });
  const cardBody = h('p', { class: 'v-card-body' });
  const cardRoom = h('p', { class: 'v-card-room' });
  const card = h('section', { class: 'v-card', 'aria-label': 'Detail', hidden: true },
    button('Close', 'close', () => closeCard(true), { class: 'v-btn--icon v-card-close', title: 'Close' }), cardRoom, cardTitle, cardBody);
  let cardFrom = null;
  function openCard(s, from) {
    cardFrom?.classList.remove('is-open');
    cardRoom.textContent = nameOf(s.room);
    cardTitle.textContent = s.title;
    cardBody.textContent = s.body;
    card.hidden = false;
    cardFrom = from;
    from.classList.add('is-open');
    cardTitle.focus({ preventScroll: true });
    actions.cardOpened?.();
  }
  function closeCard(refocus) {
    if (card.hidden) return false;
    card.hidden = true;
    cardFrom?.classList.remove('is-open');
    if (refocus && cardFrom && !cardFrom.hidden) cardFrom.focus({ preventScroll: true });
    else if (refocus) actions.focusCanvas();
    cardFrom = null;
    return true;
  }

  // Help
  const rows = touch
    ? [['Swipe sideways', 'Turn the model, or look around a room'], ['Pinch', 'Zoom, from above'], ['Tap a room', 'Go inside'], ['Tap the floor', 'Walk there'], ['Brass dots', 'Read about a detail']]
    : [['Drag', 'Turn the model, or look around a room'], ['Click a room', 'Go inside'], ['Click the floor', 'Walk there'], ['W A S D', 'Walk; hold Shift to hurry'], ['Arrow keys', 'Walk and turn'], ['Ctrl or ⌘ + scroll', 'Zoom, from above'], ['Esc', 'Back to the view from above'], ['Brass dots', 'Read about a detail']];
  const dl = h('dl', { class: 'v-help-list' });
  rows.forEach(([k, v]) => dl.append(h('div', {}, h('dt', {}, k), h('dd', {}, v))));
  const helpClose = button('Close help', 'close', () => setHelp(false), { class: 'v-btn--icon v-card-close', title: 'Close' });
  const helpBox = h('div', { class: 'v-help', role: 'dialog', 'aria-label': 'How to look around', hidden: true },
    h('div', { class: 'v-help-panel' }, helpClose, h('h3', { class: 'v-card-title' }, 'How to look around'), dl));
  helpBox.addEventListener('click', (e) => { if (e.target === helpBox) setHelp(false); });
  helpBox.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); helpClose.focus(); } });
  function setHelp(open) {
    if (helpBox.hidden === !open) return false;
    helpBox.hidden = !open;
    (open ? helpClose : help).focus({ preventScroll: true });
    return true;
  }

  const veil = h('div', { class: 'v-veil', 'aria-hidden': 'true' });
  const chrome = h('div', { class: 'v-chrome' }, rail, tools, base, corner, centre, card, helpBox);

  // ---- Updates ---------------------------------------------------------------
  let mode = 'dollhouse';
  let hintTimer = 0;
  function showHint(text, ms = 6000) {
    clearTimeout(hintTimer);
    hint.textContent = text;
    hint.classList.add('is-on');
    hintTimer = setTimeout(hideHint, ms);
  }
  function hideHint() { clearTimeout(hintTimer); hint.classList.remove('is-on'); }

  let announced = '';
  return {
    marks, chrome, veil, live, spots, labels, measureLabel, rail, base, tools, plan,
    showHint, hideHint, setRail, setHelp, closeCard, setMap,
    railOpen: () => rail.classList.contains('is-open'),
    setMode(m) {
      mode = m;
      chrome.dataset.mode = m;
      marks.dataset.mode = m;
      for (const k in modes) modes[k].setAttribute('aria-pressed', String(k === m));
      tourBox.hidden = m !== 'tour';
      zoom.hidden = m !== 'dollhouse';
      map.hidden = m === 'dollhouse';
      measure.disabled = m === 'tour';
      closeCard(false);
      if (m === 'tour') hideHint();
    },
    setRoom(id) {
      plan.setRoom(id);
      list.items.forEach((b, k) => b.setAttribute('aria-current', String(k === id)));
      const name = nameOf(id);
      railButton.querySelector('.v-btn-label').textContent = name || 'Rooms';
      if (name && name !== announced) { live.textContent = name; announced = name; }
      if (!card.hidden && mode === 'walk') closeCard(false);
    },
    setTime(v) {
      day.setAttribute('aria-pressed', String(v < 0.5));
      evening.setAttribute('aria-pressed', String(v >= 0.5));
    },
    setTour(state, stop) {
      const name = nameOf(stop.room);
      tourName.textContent = name;
      tourLine.textContent = stop.caption || stop.line || ROOM_LINES[stop.room] || '';
      setButton(tourPlay, state.playing ? 'Pause' : 'Play', state.playing ? 'pause' : 'play');
      tourPrev.disabled = state.index === 0;
      tourNext.disabled = state.index === state.count - 1;
    },
    tickTour(state) {
      segments.forEach((s, i) => {
        const v = i < state.index ? 1 : i === state.index ? state.progress : 0;
        if (s.dataset.v !== v.toFixed(3)) { s.dataset.v = v.toFixed(3); s.style.transform = `scaleX(${v.toFixed(3)})`; }
      });
    },
    setMeasuring(v) {
      measure.setAttribute('aria-pressed', String(v));
      measureBox.hidden = !v;
      if (v) { hideHint(); measureText.textContent = touch ? 'Tap two points to measure between them.' : 'Click two points to measure between them.'; }
    },
    setMeasure({ points, distance, missed }) {
      if (missed) { measureText.textContent = 'Nothing to measure there. Pick a wall, the floor or a piece of furniture.'; return; }
      measureClear.disabled = !points;
      if (points === 2) {
        const l = formatLength(distance);
        measureText.textContent = `${l.metric}  (${l.imperial})`;
        measureLabel.textContent = l.metric;
      } else measureText.textContent = points ? 'Now the second point.' : touch ? 'Tap two points to measure between them.' : 'Click two points to measure between them.';
    },
    setFullscreen(on) { setButton(full, on ? 'Leave fullscreen' : 'Fullscreen', on ? 'exitFull' : 'full'); full.title = on ? 'Leave fullscreen' : 'Fullscreen'; },
    hideFullscreen() { full.hidden = true; },
    dispose() { clearTimeout(hintTimer); },
  };
}
