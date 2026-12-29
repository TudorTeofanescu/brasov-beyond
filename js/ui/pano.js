// The "Look around in 360°" controls. A control wakes up when
// media/panos/<room>.jpg is listed in media/manifest.json; until then it says
// so. The viewer itself (and three.js) loads on the first click.
import { panoRooms } from '../../data/content.js';
import { el } from './dom.js';
import { manifest } from './manifest.js';

const READY = 'Look around in 360°';
const TO_COME = '360° view to come';

/** A control in its placeholder state. */
export function panoButton(id, title) {
  const b = el('button', { className: 'btn btn--pano', type: 'button', disabled: true, textContent: TO_COME });
  b.setAttribute('aria-label', `${TO_COME}: ${title}`);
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
      b.dataset.label = `${r.title} in 360°`;
      return b;
    })));
  }
  if (waiting.length) box.append(el('p', { textContent: `360° views to come: ${waiting.map((r) => r.title).join(', ')}` }));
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
    const label = b.dataset.label || READY;
    b.disabled = false;
    b.textContent = label;
    b.setAttribute('aria-label', b.dataset.label || `${label}: ${b.dataset.title}`);
  });
}
