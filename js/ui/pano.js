// The "Look around in 360°" controls. A control wakes up when
// media/panos/<room>.jpg is listed in media/manifest.json; until then it says
// so. The viewer itself (and three.js) loads on the first click.
import { panoRooms } from '../../data/content.js';
import { el } from './dom.js';
import { manifest } from './manifest.js';
import { S } from './strings.js';

/** A control in its placeholder state. */
export function panoButton(id, title) {
  const b = el('button', { className: 'btn btn--pano', type: 'button', disabled: true, textContent: S.panoToCome });
  b.setAttribute('aria-label', S.panoToComeNamed(title));
  b.dataset.pano = id;
  b.dataset.title = title;
  return b;
}

// Rooms without a chapter of their own: one line under the chapters.
function strip(files) {
  const box = document.getElementById('rooms-more');
  const has = (r) => files.has(`panos/${r.id}.jpg`);
  const ready = panoRooms.filter(has);
  const waiting = panoRooms.filter((r) => !has(r));
  box.replaceChildren();
  if (ready.length) {
    box.append(el('div', { className: 'rooms__ready' }, ...ready.map((r) => {
      const b = panoButton(r.id, r.title);
      b.dataset.label = S.panoShort(r.title);
      return b;
    })));
  }
  if (waiting.length) box.append(el('p', { textContent: S.panoWaiting(waiting.map((r) => r.title).join(', ')) }));
}

export async function initPanos() {
  const section = document.getElementById('rooms');
  strip(new Set());
  section.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pano]');
    if (!b || b.disabled) return;
    try {
      const { openPano } = await import('./pano-view.js');
      openPano({ id: b.dataset.pano, title: b.dataset.title, opener: b });
    } catch (err) {
      console.warn('[carpenului] the 360° view did not load.', err?.message || err);
    }
  });
  const files = await manifest();
  strip(files);
  section.querySelectorAll('[data-pano]').forEach((b) => {
    if (!files.has(`panos/${b.dataset.pano}.jpg`)) return;
    b.disabled = false;
    b.textContent = b.dataset.label || S.panoReady;
    b.setAttribute('aria-label', b.dataset.label || S.panoReadyNamed(b.dataset.title));
  });
}
